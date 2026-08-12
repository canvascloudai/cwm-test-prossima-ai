# ---------------------------------------------------------------------------
# Phase C1 — Production RDS (PostgreSQL) via snapshot-restore (Path B).
#
# Strategy (decided 2026-08-12): the existing throwaway instance
# `reminder-agent-prod` (default VPC, PubliclyAccessible=true) already carries
# the 5 app databases + schema + the migration ledger we want to reuse. RDS
# cannot change VPCs in-place, so we (1) take a manual snapshot of the throwaway
# and (2) restore a NEW instance into the B1 foundation subnets from that
# snapshot. The restored instance inherits all 5 DBs (dust_front,
# dust_connectors, dust_api, dust_oauth, dust_databases_store) + schema + the
# schema_migrations ledger — no DB-creation step, no migration re-run. The
# operator then cleans the carried test data (scripts/clean-app-data.sql),
# rotates the inherited master credentials, swaps .env to the new endpoint, and
# retires the throwaway.
#
# Engine version, allocated storage, and storage type are INHERITED from the
# snapshot on restore (specifying them here would error on mismatch with the
# source). The parameter group (force_ssl), Multi-AZ, KMS re-encryption, SG,
# and subnet group ARE applied at restore time.
#
# PRE-APPLY VERIFICATION (operator — apply is gated on the B2 verdict, #3):
#   - Confirm the throwaway is Postgres 16.x (the PG family below is postgres16).
#   - Confirm the throwaway is storage-encrypted. Restoring an *unencrypted*
#     snapshot as encrypted is rejected by RDS; if it is unencrypted, add an
#     `aws_db_snapshot_copy` (with kms_key_id) before aws_db_instance.primary.
#   - Allocated storage is inherited from the snapshot; resize post-restore if
#     a larger volume is wanted (modify, not recreate).
# ---------------------------------------------------------------------------

# (1) Manual snapshot of the throwaway — the restore source. Terraform owns the
# snapshot; the throwaway instance itself stays OUTSIDE Terraform (retired
# manually after cutover). The snapshot is created once; taint/replace to
# re-capture a later point-in-time.
resource "aws_db_snapshot" "app_from_throwaway" {
  db_instance_identifier = var.source_db_instance_identifier
  db_snapshot_identifier = "${local.name_prefix}-from-${var.source_db_instance_identifier}"

  tags = merge(local.common_tags, {
    Name  = "${local.name_prefix}-app-from-throwaway"
    Phase = "C"
  })
}

# (2) Private subnet group for the restored instance (+ replica). Uses the B1
# private subnets across AZs; RDS requires a subnet group spanning >=2 AZs for
# Multi-AZ (az_count is validated 2–4 in variables.tf).
resource "aws_db_subnet_group" "app" {
  name        = "${local.name_prefix}-db-subnet-group"
  description = "Private subnets for the ${local.name_prefix} RDS instances (Phase C1)."
  subnet_ids  = aws_subnet.private[*].id

  tags = merge(local.common_tags, {
    Name  = "${local.name_prefix}-db-subnet-group"
    Phase = "C"
  })
}

# (3) Parameter group — force SSL server-side (DoD: SHOW ssl = on). The app
# negotiates TLS in-process (DB_SSL / CORE_DB_TLS, default require) and the
# DSNs carry no ?sslmode=, so server-side rds.force_ssl is what guarantees the
# wire is encrypted. rds.force_ssl is static → apply_method = pending-reboot;
# on a fresh restore the instance boots with this PG so it applies immediately.
resource "aws_db_parameter_group" "app" {
  name        = "${local.name_prefix}-postgres16"
  description = "PostgreSQL 16 params for ${local.name_prefix} — force_ssl."
  family      = "postgres16"

  parameter {
    name         = "rds.force_ssl"
    value        = "1"
    apply_method = "pending-reboot"
  }

  # create_before_destroy so a param change that requires a new PG does not
  # delete the in-use PG before its replacement exists.
  lifecycle {
    create_before_destroy = true
  }

  tags = merge(local.common_tags, {
    Name  = "${local.name_prefix}-postgres16-pg"
    Phase = "C"
  })
}

# (4) SG — Postgres 5432 from inside the foundation VPC. IAM/SG-convergence:
# the source is `var.vpc_cidr` now (no ECS task SG exists yet); Phase D2
# tightens it to the ECS task security group. Egress is left open (the DB does
# not initiate, but Enhanced Monitoring / log export may, post-D7).
resource "aws_security_group" "rds" {
  name        = "${local.name_prefix}-rds"
  description = "Inbound Postgres (5432) from the VPC for the ${local.name_prefix} RDS instances."
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "Postgres from VPC (tighten to the ECS task SG in Phase D2)"
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = [var.vpc_cidr]
  }

  egress {
    description = "All egress (DB does not initiate; retained for monitoring/log export)"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(local.common_tags, {
    Name  = "${local.name_prefix}-rds-sg"
    Phase = "C"
  })
}

# (5) Primary — restored from the throwaway snapshot into the foundation VPC.
# Multi-AZ gives a synchronous standby in a second AZ (HA); storage is
# re-encrypted to the foundation CMK on restore (source must be encrypted —
# see the file-header pre-apply verification). Master credentials are INHERITED
# from the snapshot (throwaway's) and rotated by the operator post-restore,
# hence master_user_password is ignored here so TF never fights RDS over it.
resource "aws_db_instance" "primary" {
  identifier = "${local.name_prefix}-db-primary"

  snapshot_identifier = aws_db_snapshot.app_from_throwaway.id

  instance_class = var.db_instance_class
  multi_az       = var.db_multi_az
  # Primary lands in AZ[0]; the Multi-AZ standby is placed by RDS in another AZ.
  availability_zone = local.az_names[0]

  storage_encrypted = true
  kms_key_id        = aws_kms_key.foundation.arn

  publicly_accessible    = false
  db_subnet_group_name   = aws_db_subnet_group.app.name
  parameter_group_name   = aws_db_parameter_group.app.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  backup_retention_period = var.db_backup_retention_period
  copy_tags_to_snapshot   = true

  deletion_protection       = var.db_deletion_protection
  skip_final_snapshot       = var.db_skip_final_snapshot
  final_snapshot_identifier = var.db_skip_final_snapshot ? null : "${local.name_prefix}-db-primary-final"

  # Performance Insights off at the small class; flip on when bumping class.
  performance_insights_enabled = false

  tags = merge(local.common_tags, {
    Name  = "${local.name_prefix}-db-primary"
    Phase = "C"
  })

  # No lifecycle.ignore_changes for credentials: the master password is
  # inherited from the snapshot and rotated out-of-band (the operator enables
  # managed rotation post-restore). It is not declared in this block, so
  # Terraform never tries to manage or reset it — there is no drift to ignore.
}

# (6) Read replica — async replica of the primary in a different AZ. Feeds the
# 4 *_READ_REPLICA_URI env vars (front runtime + production_checks + core
# backfill tools). Single-AZ to keep cost down; inherits engine/version/storage
# + encryption from the primary. backup_retention_period > 0 so the replica is
# promotable. Toggle off with var.db_create_read_replica=false for a cheaper
# first apply (the replica env vars then alias the primary until re-enabled).
resource "aws_db_instance" "replica" {
  count = var.db_create_read_replica ? 1 : 0

  identifier = "${local.name_prefix}-db-replica"

  replicate_source_db = aws_db_instance.primary.id
  instance_class      = var.db_instance_class
  availability_zone   = local.az_names[1]

  publicly_accessible    = false
  db_subnet_group_name   = aws_db_subnet_group.app.name
  parameter_group_name   = aws_db_parameter_group.app.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  backup_retention_period = var.db_backup_retention_period
  copy_tags_to_snapshot   = true

  deletion_protection = var.db_deletion_protection
  skip_final_snapshot = var.db_skip_final_snapshot

  tags = merge(local.common_tags, {
    Name  = "${local.name_prefix}-db-replica"
    Phase = "C"
  })
}
