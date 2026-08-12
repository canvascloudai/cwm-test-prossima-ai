-- Phase C1 operator step — clean carried-over test data from a RESTORED db.
--
-- WHEN TO RUN: once per database, on the NEW (restored) endpoint, AFTER the
-- `terraform apply` that snapshot-restored the primary, and BEFORE pointing
-- `.env` at it / accepting traffic. DESTRUCTIVE — never run this on a database
-- that already holds real (production) data.
--
-- WHAT IT DOES: TRUNCATEs every base table in the connected database EXCEPT
-- `schema_migrations`, CASCADE-ing through foreign keys. The schema + the
-- migration ledger are left intact, so `migration:status` stays green and no
-- re-migration is needed — only the row data is wiped (the throwaway's test
-- data). Run as the app role (reminder_agent) or master.
--
-- HOW (repeat for each of the 5 DBs):
--   psql -h <rds_primary_endpoint> -U reminder_agent -d dust_front        -f infra/aws/scripts/clean-app-data.sql
--   psql -h <rds_primary_endpoint> -U reminder_agent -d dust_connectors   -f infra/aws/scripts/clean-app-data.sql
--   psql -h <rds_primary_endpoint> -U reminder_agent -d dust_api          -f infra/aws/scripts/clean-app-data.sql
--   psql -h <rds_primary_endpoint> -U reminder_agent -d dust_oauth        -f infra/aws/scripts/clean-app-data.sql
--   psql -h <rds_primary_endpoint> -U reminder_agent -d dust_databases_store -f infra/aws/scripts/clean-app-data.sql
--
-- (dust_databases_store is migration-only / GCS-backed at runtime; truncating
-- it is harmless and keeps parity.)

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT table_schema, table_name
    FROM information_schema.tables
    WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
      AND table_type = 'BASE TABLE'
      AND table_name <> 'schema_migrations'
  LOOP
    EXECUTE format('TRUNCATE TABLE %I.%I CASCADE', r.table_schema, r.table_name);
  END LOOP;
END $$;

-- Sanity check: list remaining row counts (schema_migrations should be the
-- only non-empty table after this runs).
SELECT n.nspname AS schema, c.relname AS table, c.reltuples::bigint AS approx_rows
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind = 'r'
  AND n.nspname NOT IN ('pg_catalog', 'information_schema')
ORDER BY n.nspname, c.relname;
