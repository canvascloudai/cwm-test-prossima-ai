#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -s results/network-final/power-verification.json
test -s results/resource-followup-server/analysis.json
gcloud compute instances delete dfs-poc-jd-20260930 dfs-poc-client-jd-20260930 --project=uday-dev --zone=us-central1-a --quiet
gcloud compute disks delete dfs-poc-jd-20260930-data --project=uday-dev --zone=us-central1-a --quiet
gcloud compute firewall-rules delete dfs-poc-jd-allow-client dfs-poc-jd-deny-other --project=uday-dev --quiet
gcloud compute images delete dfs-poc-ubuntu-20260926 --project=uday-dev --quiet
gcloud storage rm gs://uday-dev-dfs-poc-jd-20260930/gce-image.tar.gz --project=uday-dev
gcloud storage buckets delete gs://uday-dev-dfs-poc-jd-20260930 --project=uday-dev --quiet
