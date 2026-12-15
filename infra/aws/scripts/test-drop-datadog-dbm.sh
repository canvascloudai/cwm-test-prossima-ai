#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Datadog DBM footprint removal (#390) - functional tests for
# drop-datadog-dbm.sql + check-datadog-dbm.sql.
#
# Recreates the monitoring footprint with the ORIGINAL bootstrap script (read
# from git history - init-datadog-dbm.sql was deleted by the same change that
# added the drop), then proves: the check fails while the footprint exists; the
# drop removes schema + privileges and keeps the role until `drop_role=1`; the
# check passes once clean; re-running is a no-op; a database that never had
# the bootstrap passes; and the guard aborts BEFORE any change when an object
# outside the schema depends on a helper.
#
# Needs a local PostgreSQL the current user can reach as a superuser. Defaults
# match this repo's test cluster (user test / password test on 5433):
#   sudo pg_ctlcluster 18 main start -- -p 5433
# Override with DD_TEST_PG* env vars. Nothing touches AWS.
#
# Run: bash infra/aws/scripts/test-drop-datadog-dbm.sh
# ---------------------------------------------------------------------------
set -u

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
SCRIPTS="$REPO/infra/aws/scripts"
export PGPASSWORD="${DD_TEST_PGPASSWORD:-test}" PGHOST="${DD_TEST_PGHOST:-localhost}" \
       PGPORT="${DD_TEST_PGPORT:-5433}" PGUSER="${DD_TEST_PGUSER:-test}"
P=(psql -X -v ON_ERROR_STOP=1 -q)
SCRATCH=dd390_drop_scratch
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

pass=0; fail=0
ok()  { pass=$((pass + 1)); echo "  PASS $1"; }
bad() { fail=$((fail + 1)); echo "  FAIL $1"; }
chk() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1 (got '$2', want '$3')"; fi; }
err() { grep -o 'ERROR:.*' "$1" | head -1 | cut -c1-140; }
ddpass=deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef

# The bootstrap as it last existed: the parent of the commit that deleted it.
# (The pg_stat_statements line is dropped: it needs the library preloaded.)
DEL="$(git -C "$REPO" log --diff-filter=D --format=%H -1 -- infra/aws/scripts/init-datadog-dbm.sql)"
[ -n "$DEL" ] || { echo "cannot find the commit that deleted init-datadog-dbm.sql"; exit 2; }
git -C "$REPO" show "${DEL}^:infra/aws/scripts/init-datadog-dbm.sql" | grep -v pg_stat_statements >"$TMP/init.sql"

echo "== drop-datadog-dbm.sql + check-datadog-dbm.sql tests =="

echo "-- T1: the original bootstrap recreates the footprint"
"${P[@]}" -d postgres -c "drop database if exists $SCRATCH" -c "create database $SCRATCH" >/dev/null 2>&1
"${P[@]}" -d "$SCRATCH" -v ddpass="$ddpass" -f "$TMP/init.sql" >/dev/null 2>&1 && ok "footprint created" || { bad "bootstrap"; exit 1; }

echo "-- T2: the check fails while the footprint exists"
"${P[@]}" -d "$SCRATCH" -f "$SCRIPTS/check-datadog-dbm.sql" >/dev/null 2>"$TMP/c1"; rc=$?
[ "$rc" != "0" ] && ok "check exits non-zero" || bad "check passed on a dirty database"
echo "       $(err "$TMP/c1")"

echo "-- T3: drop without drop_role removes schema + privileges, keeps the role"
"${P[@]}" -d "$SCRATCH" -f "$SCRIPTS/drop-datadog-dbm.sql" >/dev/null 2>"$TMP/d1"; chk "drop exits 0" "$?" "0"; err "$TMP/d1"
left="$("${P[@]}" -d "$SCRATCH" -At -c "select (select count(*) from pg_namespace where nspname = 'datadog') || ',' || (select count(*) from pg_namespace where nspacl::text like '%datadog%') || ',' || (select count(*) from pg_roles where rolname = 'datadog')")"
chk "schema,privileges gone and role kept (0,0,1)" "$left" "0,0,1"

echo "-- T4: the check still fails while the role exists, and says so"
"${P[@]}" -d "$SCRATCH" -f "$SCRIPTS/check-datadog-dbm.sql" >/dev/null 2>"$TMP/c2"; rc=$?
[ "$rc" != "0" ] && ok "check exits non-zero" || bad "check passed with the role present"
grep -q "role datadog still exists" "$TMP/c2" && ok "message names the role" || bad "message: $(err "$TMP/c2")"

echo "-- T5: drop with drop_role=1 removes the role"
"${P[@]}" -d "$SCRATCH" -v drop_role=1 -f "$SCRIPTS/drop-datadog-dbm.sql" >/dev/null 2>"$TMP/d2"; chk "drop exits 0" "$?" "0"; err "$TMP/d2"
left="$("${P[@]}" -d "$SCRATCH" -At -c "select count(*) from pg_roles where rolname = 'datadog'")"
chk "role gone (0)" "$left" "0"

echo "-- T6: the check passes on the clean database"
"${P[@]}" -d "$SCRATCH" -f "$SCRIPTS/check-datadog-dbm.sql" >"$TMP/c3" 2>&1; rc=$?
chk "check exits 0" "$rc" "0"
grep -q "no monitoring schema, role, privilege, owner or session" "$TMP/c3" && ok "prints the clean line" || bad "output: $(cat "$TMP/c3")"

echo "-- T7: re-running both drop modes on the clean database is a no-op"
"${P[@]}" -d "$SCRATCH" -f "$SCRIPTS/drop-datadog-dbm.sql" >/dev/null 2>&1; a=$?
"${P[@]}" -d "$SCRATCH" -v drop_role=1 -f "$SCRIPTS/drop-datadog-dbm.sql" >/dev/null 2>&1; b=$?
chk "both re-runs exit 0" "$a$b" "00"

echo "-- T8: a database that never had the bootstrap: drop + check both pass"
"${P[@]}" -d postgres -f "$SCRIPTS/drop-datadog-dbm.sql" >/dev/null 2>&1; a=$?
"${P[@]}" -d postgres -v drop_role=1 -f "$SCRIPTS/drop-datadog-dbm.sql" >/dev/null 2>&1; b=$?
"${P[@]}" -d postgres -f "$SCRIPTS/check-datadog-dbm.sql" >/dev/null 2>&1; c=$?
chk "drop, drop(role), check exit 0" "$a$b$c" "000"

echo "-- T9: the guard aborts BEFORE any change when an object outside the schema depends on a helper"
"${P[@]}" -d "$SCRATCH" -v ddpass="$ddpass" -f "$TMP/init.sql" >/dev/null 2>&1
"${P[@]}" -d "$SCRATCH" -c "create view public.depends_on_helper as select explain from datadog.explain_statement('select 1')" >/dev/null 2>&1 && ok "dependent view created" || bad "could not create the dependent view"
"${P[@]}" -d "$SCRATCH" -f "$SCRIPTS/drop-datadog-dbm.sql" >/dev/null 2>"$TMP/d3"; rc=$?
[ "$rc" != "0" ] && ok "drop exits non-zero" || bad "drop succeeded despite a dependent"
grep -q "object(s) outside the datadog schema depend on it" "$TMP/d3" && ok "message names the reason" || bad "message: $(err "$TMP/d3")"
left="$("${P[@]}" -d "$SCRATCH" -At -c "select (select count(*) from pg_namespace where nspname = 'datadog') || ',' || (select count(*) from pg_class where relname = 'depends_on_helper')")"
chk "schema and view both still there (1,1)" "$left" "1,1"
"${P[@]}" -d "$SCRATCH" -c "drop view public.depends_on_helper" >/dev/null 2>&1
"${P[@]}" -d "$SCRATCH" -v drop_role=1 -f "$SCRIPTS/drop-datadog-dbm.sql" >/dev/null 2>&1 && ok "after removing the dependent, the drop succeeds" || bad "drop after cleanup"

"${P[@]}" -d postgres -c "drop database if exists $SCRATCH" >/dev/null 2>&1
echo
echo "== result: $pass passed, $fail failed =="
[ "$fail" = "0" ]
