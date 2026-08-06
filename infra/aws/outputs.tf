# Outputs consumed by later phases (C2 ElastiCache, C4 Qdrant, D1 ALB, D2 ECS,
# D5 Cloud Map, F1 WAF all reference these). Kept explicit so a downstream
# `terraform_remote_state` read is unambiguous.

output "vpc_id" {
  description = "ID of the foundation VPC."
  value       = aws_vpc.main.id
}

output "vpc_cidr" {
  description = "CIDR block of the foundation VPC."
  value       = aws_vpc.main.cidr_block
}

output "public_subnet_ids" {
  description = "Public subnet IDs (ALB lives here in Phase D1)."
  value       = aws_subnet.public[*].id
}

output "private_subnet_ids" {
  description = "Private subnet IDs (ECS tasks, RDS, Qdrant live here)."
  value       = aws_subnet.private[*].id
}

output "az_names" {
  description = "Concrete AZ names in use (capped at az_count)."
  value       = local.az_names
}

output "foundation_kms_key_arn" {
  description = "ARN of the foundation CMK — reused by RDS/ElastiCache/ECR/S3 in later phases."
  value       = aws_kms_key.foundation.arn
}

output "foundation_kms_key_id" {
  description = "ID of the foundation CMK."
  value       = aws_kms_key.foundation.id
}

output "cloudtrail_bucket" {
  description = "CloudTrail S3 bucket name."
  value       = aws_s3_bucket.cloudtrail.id
}

output "vpc_endpoints_security_group_id" {
  description = "SG ID attached to interface VPC endpoints (reusable by app SGs that must reach endpoints)."
  value       = aws_security_group.vpc_endpoints.id
}

# ---- ECR (B3) -------------------------------------------------------------
output "ecr_repository_arns" {
  description = "Map of ECR repo name → ARN. ECS task roles (D2) are scoped to these."
  value       = { for name, repo in aws_ecr_repository.main : name => repo.arn }
}

output "ecr_repository_urls" {
  description = "Map of ECR repo name → URL. Used by build-aws.yml (B4) push tags + ECS task image URIs."
  value       = { for name, repo in aws_ecr_repository.main : name => repo.repository_url }
}

output "gha_build_role_arns" {
  description = "Map of workflow filename → IAM role ARN the GitHub Action assumes (B4 configure-aws-credentials role-to-assume)."
  value       = { for wf, role in aws_iam_role.gha_build : wf => role.arn }
}

output "ecr_registry_id" {
  description = "Account ID that owns the ECR registry (the AWS account)."
  value       = data.aws_caller_identity.current.account_id
}

