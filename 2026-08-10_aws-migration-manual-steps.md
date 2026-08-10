# AWS Migration — Manual Steps (single-account deploy, Path B)

> **Audience:** the human operator (you). This is the action list for deploying
> the AWS infrastructure (`infra/aws/`) into the **single deploy account
> `266735844563`** with a **single-account CloudTrail** (Path B), and for
> **migrating it later to the org-wide trail** in the management account
> `372303522230` (Path A) when cross-account access is available.
>
> **Why Path B first:** you have verified `AdministratorAccess` in
> `266735844563` today; you do **not** yet have credentials for the management
> account `372303522230`. Path B unblocks the `build-aws.yml` pipeline now; the
> migration to Path A is a documented, ~1-hour procedure (Phase M below) and
> nothing about Path B locks you out of it.
>
> **What is already done (code, on the working branch):** the `cloudtrail.tf`
> edit for single-account (`is_organization_trail = false`, account-scoped
> bucket policy) and `variables.tf` (the two org vars are now optional /
> `default = null`). `terraform fmt` + `terraform validate` pass.

---

## Decision context — the two paths

| | Path B (this doc, now) | Path A (future, Phase M) |
|---|---|---|
| Deploy account | `266735844563` (member; you're admin) | `372303522230` (org management) |
| CloudTrail | single-account (`is_organization_trail = false`) | org-wide (`is_organization_trail = true`) |
| Creds needed | your current login ✅ | cross-account role in `372303522230` ⏳ |
| Code change | `cloudtrail.tf` + `variables.tf` (done) | revert those (git history) |
| Audit scope | this account only | every member account |
| What `build-aws.yml` needs | ✅ ECR repos + OIDC role | ✅ same |

Both paths deploy **all** infrastructure (VPC, KMS, 7 ECR repos, OIDC role,
Config). The **only** difference is CloudTrail's audit scope + which account you
deploy into. Path B does not burden or harm `372303522230` in any way.

---

## Phase B — Deploy in `266735844563` (single-account trail)

Work top-to-bottom. Each step states **why**, **do** (exact commands), and
**expected**. `GATE` marks a blocker for later steps.

### Pre — set your shell region (GATE for all AWS commands)

```bash
export AWS_REGION=ap-southeast-2
```

Confirm you're in the right account:
```bash
aws sts get-caller-identity --query 'Account' --output text
#   → must print: 266735844563
```

### B1. Bootstrap the Terraform state backend  (GATE for `terraform init`)

The S3 bucket `prossima-aws-tfstate` + DynamoDB lock table don't exist yet —
Terraform can't manage its own state backend, so create them out-of-band. These
live in `266735844563`.

```bash
aws s3api create-bucket \
  --bucket prossima-aws-tfstate \
  --region ap-southeast-2 \
  --create-bucket-configuration LocationConstraint=ap-southeast-2

aws s3api put-bucket-versioning --bucket prossima-aws-tfstate \
  --versioning-configuration Status=Enabled

aws s3api put-bucket-encryption --bucket prossima-aws-tfstate \
  --server-side-encryption-configuration \
    '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'

aws dynamodb create-table \
  --table-name prossima-aws-tfstate-lock \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region ap-southeast-2
```

**Verify:**
```bash
aws s3api head-bucket --bucket prossima-aws-tfstate && echo "bucket OK"
aws dynamodb describe-table --table-name prossima-aws-tfstate-lock --query 'Table.TableStatus' --output text   # → ACTIVE
```

> Note: the `backend.tf` block is already declared inside `versions.tf`
> (S3 backend → `prossima-aws-tfstate` + `prossima-aws-tfstate-lock`). No
> separate `backend.tf` file to create.

### B2. Create `terraform.tfvars`  (GATE for `plan`/`apply`)

Only the two GitHub IDs are required (the org vars are now optional and unused
in Path B). The values below are confirmed for this repo.

```bash
cd infra/aws
cat > terraform.tfvars <<'EOF'
# Required (no defaults). Numeric, immutable GitHub IDs.
github_owner_id = "218339806"
github_repo_id  = "1318210564"

# Optional for Path B (single-account trail) — leave unset / null.
# They become required again only if you migrate to Path A (Phase M).
# organization_id                 = "o-tq9ny6o1b8"
# organization_management_account_id = "372303522230"
EOF
```

**Cost control (optional):** the default VPC creates 3 NAT Gateways (~$32/mo
ongoing, the biggest line item). To defer that cost until you need private-subnet
egress, add this line to tfvars and flip it back on later:
```hcl
enable_nat_gateway = false
```

`terraform.tfvars` is gitignored — do not commit it.

### B3. init + plan + apply

```bash
cd infra/aws
terraform init        # connects to the S3 backend from B1
terraform plan        # REVIEW: ~43 resources to create; check the plan is clean
terraform apply       # type 'yes' when prompted
```

**Expected:** apply completes; `terraform output` lists `vpc_id`,
`private_subnet_ids`, `foundation_kms_key_arn`, `cloudtrail_bucket`.

**What gets created (all in `266735844563`):**
- VPC + 3-AZ public/private subnets + IGW + (optional) 3 NAT gateways
- KMS foundation CMK + alias
- CloudTrail (single-account, multi-region) + log bucket (versioned, SSE-KMS)
- AWS Config rules + recorder + delivery channel + IAM role
- 7 ECR repos: `dust/front-api`, `dust/front-workers`, `dust/core`,
  `dust/connectors`, `dust/oauth`, `dust/egress-proxy`, `dust/litellm`
  (IMMUTABLE_WITH_EXCLUSION — only `latest` is overwritable)
- GitHub OIDC provider + `prossima-prod-gha-build-aws` role (the one
  `build-aws.yml` assumes)

### B4. Capture the build role ARN into the GitHub secret  (GATE for build-aws.yml)

```bash
aws iam get-role --role-name prossima-prod-gha-build-aws --query 'Role.Arn' --output text
#   → arn:aws:iam::266735844563:role/prossima-prod-gha-build-aws

gh secret set AWS_GHA_BUILD_ROLE_ARN --repo prossima-ai/Beta-App-ProssimaAI \
  --body "<paste the ARN above>"
```

### B5. Set the `MODEL_CONFIG_BUCKET` variable + grant the role read access

`build-aws.yml` fetches `front/custom-models.json` from S3 for front builds
(Fail-closed). The test bucket already has the object seeded
(`s3://dust-test-storage-266735844563-ap-southeast-2/model-configs/custom.json`,
created during earlier verification).

```bash
# 5a. Point the workflow at the bucket (a repo VARIABLE, not a secret):
gh variable set MODEL_CONFIG_BUCKET --repo prossima-ai/Beta-App-ProssimaAI \
  --body "dust-test-storage-266735844563-ap-southeast-2"
```

```hcl
# 5b. Grant the gha_build role read access — add this statement to the
# gha_build_push policy in infra/aws/ecr.tf, then `terraform apply` again:
{
  Sid    = "ReadModelConfig"
  Effect = "Allow"
  Action = ["s3:GetObject"]
  Resource = "arn:aws:s3:::dust-test-storage-266735844563-ap-southeast-2/model-configs/custom.json"
}
```

### B6. Create the remaining GitHub secrets  (for image builds to succeed)

Depot is required for any build; Datadog/Virtuoso are optional (the workflow
guards them — build passes without, just no sourcemaps/RUM/license).

```bash
# Required (Depot — the build engine):
gh secret set DEPOT_PROJECT_ID    --repo prossima-ai/Beta-App-ProssimaAI --body "<depot project id>"
gh secret set DEPOT_PROJECT_TOKEN --repo prossima-ai/Beta-App-ProssimaAI --body "<depot token>"

# Optional telemetry/license parity (set when available):
gh secret set DD_API_KEY           --repo prossima-ai/Beta-App-ProssimaAI --body "<datadog EU api key>"
gh secret set DD_CLIENT_TOKEN      --repo prossima-ai/Beta-App-ProssimaAI --body "<datadog RUM client token>"
gh secret set VIRTUOSO_LICENSE_KEY --repo prossima-ai/Beta-App-ProssimaAI --body "<virtuoso license key>"
```

Sources for the values:
- **Depot** — sign up at `depot.dev` (7-day free trial, no credit card; then
  $20/mo Developer). Project Settings → Project ID; API Tokens → token.
- **Datadog** — `app.datadoghq.eu` (EU site — the Dockerfiles hardcode
  `DATADOG_SITE=datadoghq.eu`). Org Settings → API Keys; RUM → Client Token.
- **Virtuoso** — `virtuoso.dev/pricing` ($14/mo after 30-day dev trial; the
  build passes without it in trial/watermarked mode).

### B7. Smoke-test the workflow  (GATE — end-to-end proof)

```bash
gh workflow run build-aws.yml --repo prossima-ai/Beta-App-ProssimaAI -f component=core
```

Watch the run:
```bash
gh run watch --repo prossima-ai/Beta-App-ProssimaAI
```

**Expected:** the `core` image lands in `dust/core` with both the short-SHA and
long-SHA tags:
```bash
aws ecr describe-images --repository-name dust/core --query 'imageDetails[].imageTags' --output table
```

---

## Phase M — Migrate to org-wide trail (Path A, future)

**When to do this:** when (a) you have cross-account access to the management
account `372303522230`, AND (b) you want org-wide CloudTrail coverage (only
matters if there are *other* member accounts to audit).

**Effort:** ~1 hour. Nothing about Path B locks you out. The migration is
reversible.

### M1. Obtain a cross-account role in `372303522230`

Ask the owner of `372303522230` (`codex.agent@prossimatech.com`) for an IAM role:
- **Name:** `TerraformDeploy` (or any)
- **Trust:** allow `arn:aws:iam::266735844563:user/avanish-upadhyay` to
  `sts:AssumeRole`
- **Permissions:** `AdministratorAccess`

### M2. Configure a `mgmt` AWS profile + verify

```bash
aws configure set role_arn arn:aws:iam::372303522230:role/TerraformDeploy --profile mgmt
aws configure set source_profile default --profile mgmt
aws configure set region ap-southeast-2 --profile mgmt

aws sts get-caller-identity --profile mgmt
#   → must print Account: 372303522230
```

All subsequent commands use `--profile mgmt`.

### M3. Decide: re-deploy fresh vs. import existing resources

You have two options for where the infrastructure ends up living:

| | Option M3-a (re-deploy fresh) | Option M3-b (import existing) |
|---|---|---|
| Result | Infra moves into `372303522230`; `266735844563` resources destroyed | Infra stays in `266735844563`; only CloudTrail reconfigured |
| Complexity | Simplest — clean apply in new account | `terraform import` per resource, fiddly |
| Data loss | ECR repos are new/empty → none | Preserves existing resource IDs |
| Recommended | ✅ for a clean org-wide setup | only if resource IDs must be preserved |

**Most teams pick M3-a** (the ECR repos are new/empty, so destroying +
recreating loses nothing). The rest of Phase M assumes M3-a.

### M4. Re-deploy in `372303522230`

```bash
# Bootstrap the state backend in the management account too (or share the
# existing one via bucket policy — sharing is cleaner):
export AWS_PROFILE=mgmt
aws s3api create-bucket --bucket prossima-aws-tfstate \
  --region ap-southeast-2 --create-bucket-configuration LocationConstraint=ap-southeast-2
aws s3api put-bucket-versioning --bucket prossima-aws-tfstate --versioning-configuration Status=Enabled
aws dynamodb create-table --table-name prossima-aws-tfstate-lock \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH --billing-mode PAY_PER_REQUEST --region ap-southeast-2
```

### M5. Flip the code back to org-wide trail

Revert the Path B edits (git history has them):
```bash
git revert <commit-of-path-b-edit>   # or manually:
# in cloudtrail.tf: is_organization_trail = false → true
# in cloudtrail.tf bucket policy: account-id → org-id scope, restore aws:SourceOrgID
# in variables.tf: keep org vars optional (no need to re-require them)
```

### M6. Set the org tfvars + apply in the management account

```bash
cd infra/aws
cat > terraform.tfvars <<'EOF'
github_owner_id                 = "218339806"
github_repo_id                  = "1318210564"
organization_id                 = "o-tq9ny6o1b8"
organization_management_account_id = "372303522230"
EOF

terraform init
terraform plan        # review
terraform apply
```

### M7. Update the GitHub secret + clean up the old account

```bash
# New role ARN in the management account:
aws iam get-role --role-name prossima-prod-gha-build-aws --query 'Role.Arn' --output text --profile mgmt
gh secret set AWS_GHA_BUILD_ROLE_ARN --repo prossima-ai/Beta-App-ProssimaAI --body "<new ARN>"

# Then tear down Path B's resources in 266735844563 (export AWS_PROFILE=default):
cd infra/aws && terraform destroy    # against the old state, in 266735844563
```

Update the OIDC trust in `ecr.tf` if the GitHub repo's OIDC subject format
differs (it shouldn't — same repo). Re-run `gh workflow run build-aws.yml ...`
to confirm the new role is assumable.

---

## Verification cheat-sheet (after the Path B apply)

```bash
# Infra created:
aws ecr describe-repositories --query 'repositories[].repositoryName' --output table
#   → 7 repos under dust/*
aws iam get-role --role-name prossima-prod-gha-build-aws --query 'Role.Arn' --output text

# Workflow end-to-end:
gh workflow run build-aws.yml --repo prossima-ai/Beta-App-ProssimaAI -f component=core
gh run watch --repo prossima-ai/Beta-App-ProssimaAI
aws ecr describe-images --repository-name dust/core --query 'imageDetails[].imageTags' --output table
```

## Rollback (Path B → undo the deploy)

```bash
cd infra/aws
terraform destroy      # destroys all resources created in B3
# Then delete the state backend:
aws s3 rb s3://prossima-aws-tfstate --force
aws dynamodb delete-table --table-name prossima-aws-tfstate-lock
gh secret delete AWS_GHA_BUILD_ROLE_ARN --repo prossima-ai/Beta-App-ProssimaAI
gh variable delete MODEL_CONFIG_BUCKET --repo prossima-ai/Beta-App-ProssimaAI
```
