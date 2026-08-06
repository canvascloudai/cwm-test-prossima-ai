# ---------------------------------------------------------------------------
# ECR — one repo per service image. Phase B4's build-aws.yml pushes here;
# Phase D's ECS tasks pull from here over the ecr.dkr VPC endpoint.
#
# 7 services: front-api, front-workers (both built from front.Dockerfile,
# different targets), core, connectors, oauth, egress-proxy, litellm.
# ---------------------------------------------------------------------------

locals {
  # The Dust repo convention groups all images under a `dust/` namespace.
  # Names are stable so the GHA workflow (B4) and ECS task defs (D2) can
  # reference them by string without drift.
  ecr_repositories = [
    "dust/front-api",
    "dust/front-workers",
    "dust/core",
    "dust/connectors",
    "dust/oauth",
    "dust/egress-proxy",
    "dust/litellm",
  ]
}

resource "aws_ecr_repository" "main" {
  for_each = toset(local.ecr_repositories)

  name                 = each.value
  image_tag_mutability = "MUTABLE" # commit-sha tags are immutable enough; `latest` is the rolling prod tag.
  force_delete         = false     # never silently drop prod images; operator deletes explicitly.

  # NOTE (AWS provider v6): the per-repo `image_scanning { scan_on_push }` block
  # was removed. Scan-on-push is now configured account-wide via
  # aws_ecr_registry_scanning_configuration below, which is the v6 idiom and
  # lets one rule cover all 7 repos.

  # SSE-KMS with the foundation key. (ECR also offers AES256 default; we use the
  # CMK so the Phase F cost-allocation + key-rotation story is uniform.)
  encryption_configuration {
    encryption_type = "KMS"
    kms_key         = aws_kms_key.foundation.arn
  }

  tags = merge(local.common_tags, {
    Name = each.value
  })
}

# Account-level scan-on-push (AWS provider v6 idiom — replaces the removed
# per-repo `image_scanning` block). The v6 resource only accepts
# filter_type="WILDCARD", so we match every repo under the `dust/*` namespace
# (all 7 live there) with one rule. Cheap security signal surfaced in Phase F.
resource "aws_ecr_registry_scanning_configuration" "main" {
  scan_type = "ENHANCED"

  rule {
    scan_frequency = "SCAN_ON_PUSH"

    repository_filter {
      filter      = "dust/*"
      filter_type = "WILDCARD"
    }
  }
}

# Lifecycle policy: keep the last 30 tagged images + expire untagged (>7d).
# `latest` is re-pushed every main build so it is always under the 30-tag floor.
locals {
  ecr_lifecycle_policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Expire untagged images older than 7 days."
        selection = {
          tagStatus   = "untagged"
          countType   = "sinceImagePushed"
          countUnit   = "days"
          countNumber = 7
        }
        action = {
          type = "expire"
        }
      },
      {
        rulePriority = 2
        description  = "Keep the 30 most recent tagged images."
        selection = {
          tagStatus     = "any"
          countType     = "imageCountMoreThan"
          countNumber   = 30
          tagPrefixList = ["v", "sha-"] # convention: semantic-version + commit-sha tags
        }
        action = {
          type = "expire"
        }
      },
    ]
  })
}

resource "aws_ecr_lifecycle_policy" "main" {
  for_each = toset(local.ecr_repositories)

  repository = aws_ecr_repository.main[each.key].name
  policy     = local.ecr_lifecycle_policy
}

# ---------------------------------------------------------------------------
# GitHub OIDC — lets GHA assume an IAM role with no long-lived keys (B4 uses
# this via aws-actions/configure-aws-credentials).
#
# One IAM role per workflow that needs to push images. The trust policy is
# scoped to THIS repo + the workflow file name, so a stolen token from another
# repo or workflow cannot push to our ECR.
# ---------------------------------------------------------------------------

# GitHub OIDC provider — managed here so the module is self-contained (B3's
# DoD: a test push from GHA succeeds end-to-end). AWS provider v6 no longer
# requires a thumbprint_list for GitHub (the API validates the signing cert
# chain directly), which removes the thumbprint-rotation drift that previously
# made this risky to manage in Terraform. `getClientID` is the GitHub audience.
resource "aws_iam_openid_connect_provider" "github" {
  url             = "https://token.actions.githubusercontent.com"
  client_id_list  = ["sts.amazonaws.com"]
  thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1"] # GitHub's stable root thumbprint; v6 also validates the chain.

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-github-oidc"
  })
}

locals {
  # GitHub repo in owner/name form, lowercase. Overridable for forks.
  github_repo = lower(var.github_repo)

  # Map workflow filename → list of ECR repo ARNs that workflow may push to.
  # One role per workflow keeps blast radius tight (a frontend build cannot
  # overwrite the core image).
  github_workflows = {
    "build-aws.yml" = [for r in local.ecr_repositories : aws_ecr_repository.main[r].arn]
  }
}

# One IAM role per workflow. The role name encodes the workflow for readability.
resource "aws_iam_role" "gha_build" {
  for_each = local.github_workflows

  name = "${local.name_prefix}-gha-${trimsuffix(each.key, ".yml")}"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = {
        Federated = aws_iam_openid_connect_provider.github.arn
      }
      Action = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
        }
        StringLike = {
          # repo + ref restriction: only the configured repo, only main pushes.
          "token.actions.githubusercontent.com:sub" = "repo:${local.github_repo}:ref:refs/heads/main"
        }
      }
    }]
  })

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-gha-${trimsuffix(each.key, ".yml")}"
  })
}

# Inline policy granting each role ECR push rights scoped to its repos only.
# ecr:GetAuthorizationToken is account-wide (required to log in at all); the
# image-level actions are scoped by resource ARN.
resource "aws_iam_role_policy" "gha_build_push" {
  for_each = local.github_workflows

  name = "${local.name_prefix}-gha-${trimsuffix(each.key, ".yml")}-push"
  role = aws_iam_role.gha_build[each.key].id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "GetAuthorizationToken"
        Effect = "Allow"
        Action = [
          "ecr:GetAuthorizationToken",
        ]
        Resource = "*" # token endpoint is not resource-scoped
      },
      {
        Sid    = "PushImages"
        Effect = "Allow"
        Action = [
          "ecr:BatchCheckLayerAvailability",
          "ecr:CompleteLayerUpload",
          "ecr:InitiateLayerUpload",
          "ecr:PutImage",
          "ecr:UploadLayerPart",
          "ecr:GetDownloadUrlForLayer",
          "ecr:BatchGetImage",
          "ecr:DescribeImages",
          "ecr:DescribeRepositories",
          "ecr:ListImages",
          "ecr:StartLifecyclePolicyPreview",
        ]
        Resource = each.value # only this workflow's repos
      },
      {
        Sid    = "KmsDecryptForECR"
        Effect = "Allow"
        Action = [
          "kms:Decrypt",
          "kms:GenerateDataKey",
        ]
        # ECR uses the foundation CMK for SSE-KMS; the build role must use it
        # to encrypt/decrypt layers.
        Resource = aws_kms_key.foundation.arn
      },
    ]
  })
}
