#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import json,pathlib
root=pathlib.Path('results/grants')
assert json.loads((root/'verification.json').read_text())['passed']
assert json.loads((root/'source-check.json').read_text())['passed']
PY
test -s cloud/grants-client-evidence.tar.gz
test -s cloud/grants-server-evidence.tar.gz
gcloud filestore instances delete dfs-grants-jd-20260930-nfs --project=uday-dev --zone=us-central1-a --quiet --async
gcloud compute instances delete dfs-grants-jd-20260930-server dfs-grants-jd-20260930-client --project=uday-dev --zone=us-central1-a --quiet
gcloud compute disks delete dfs-grants-jd-20260930-server-data dfs-grants-jd-20260930-client-data --project=uday-dev --zone=us-central1-a --quiet
gcloud compute firewall-rules delete dfs-grants-jd-20260930-rpc --project=uday-dev --quiet
gcloud compute images delete dfs-grants-jd-20260930 --project=uday-dev --quiet
gcloud storage buckets update gs://uday-dev-dfs-grants-jd-20260930 --clear-soft-delete --project=uday-dev
gcloud storage rm --recursive gs://uday-dev-dfs-grants-jd-20260930 --project=uday-dev
