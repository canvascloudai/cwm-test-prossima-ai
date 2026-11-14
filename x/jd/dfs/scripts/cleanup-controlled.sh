#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -s results/optimization/summary.json
test -f results/optimization/directory-cache-correctness/completed.txt
test -s cloud/optimization-client-export.tar.gz
test -s cloud/optimization-server-export.tar.gz
gcloud compute instances delete dfs-opt-jd-20260930 dfs-opt-client-jd-20260930 --project=uday-dev --zone=us-central1-a --quiet
gcloud compute disks delete dfs-opt-jd-20260930-data --project=uday-dev --zone=us-central1-a --quiet
gcloud filestore instances delete dfs-opt-zonal-jd-20260930 --project=uday-dev --zone=us-central1-a --quiet
gcloud compute firewall-rules delete dfs-opt-jd-allow-client dfs-opt-jd-deny-other --project=uday-dev --quiet
gcloud compute images delete dfs-opt-ubuntu-20260926 --project=uday-dev --quiet
gcloud storage buckets update gs://uday-dev-dfs-opt-corpus-jd-20260930 gs://uday-dev-dfs-opt-image-jd-20260930 --clear-soft-delete --project=uday-dev
gcloud storage rm --recursive gs://uday-dev-dfs-opt-corpus-jd-20260930 gs://uday-dev-dfs-opt-image-jd-20260930 --project=uday-dev
gcloud iam service-accounts delete dfs-opt-jd-20260930@uday-dev.iam.gserviceaccount.com --project=uday-dev --quiet
