#!/usr/bin/env bash
# One-time / idempotent DB bootstrap: migrations only.
# Dev-user seed runs from apps.sh where runtime secrets (DEV_WORKOS_*) are set.
set -euo pipefail

UDAY_DEV_SCRIPT_NAME=setup-dev-db
# shellcheck source=dev/scripts/common.sh
source "$(dirname "$0")/common.sh"
# shellcheck source=dev/scripts/env.sh
source "$(dirname "$0")/env.sh"
ensure_client_built

core_schema_ready=$(
  PGPASSWORD=dev psql "$CORE_DATABASE_URI" -tAc \
    "SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='sqlite_workers' LIMIT 1" \
    2>/dev/null | tr -d '[:space:]'
)

if [ "$core_schema_ready" != "1" ]; then
  log "Initializing core + oauth databases (cargo run --bin init_db)..."
  (
    cd "${UDAY_REPO_ROOT}/core"
    cargo run --bin init_db
  ) >"${UDAY_INFRA_LOG_DIR}/core-init-db.log" 2>&1 || {
    log "Core init_db failed; see ${UDAY_INFRA_LOG_DIR}/core-init-db.log"
    tail -30 "${UDAY_INFRA_LOG_DIR}/core-init-db.log"
    exit 1
  }
else
  log "Core schema already present; skipping init_db"
fi

schema_ready=$(
  PGPASSWORD=dev psql "$FRONT_DATABASE_URI" -tAc \
    "SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='users' LIMIT 1" \
    2>/dev/null | tr -d '[:space:]'
)

if [ "$schema_ready" = "1" ]; then
  log "Front schema already present; skipping migrations"
else
  log "Applying front migrations..."
  (
    cd "${UDAY_REPO_ROOT}/front"
    npm run migration:apply
  ) >"${UDAY_INFRA_LOG_DIR}/front-migration.log" 2>&1 || {
    log "Front migration failed; see ${UDAY_INFRA_LOG_DIR}/front-migration.log"
    tail -30 "${UDAY_INFRA_LOG_DIR}/front-migration.log"
    exit 1
  }

  log "Applying connectors migrations..."
  (
    cd "${UDAY_REPO_ROOT}/connectors"
    npm run migration:apply
  ) >"${UDAY_INFRA_LOG_DIR}/connectors-migration.log" 2>&1 || {
    log "Connectors migration failed; see ${UDAY_INFRA_LOG_DIR}/connectors-migration.log"
    tail -30 "${UDAY_INFRA_LOG_DIR}/connectors-migration.log"
    exit 1
  }
fi

log "Database setup complete"
