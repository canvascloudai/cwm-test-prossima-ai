#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# C4 - offline failure-mode tests for scripts/qdrant-smoke.sh.
#
# Runs the smoke against a FAKE curl (canned /readyz, /cluster and plaintext
# responses) and a FAKE cargo (the gRPC leg) - no network, no AWS, no build.
# The HEADLINE property: the smoke passes on the SINGLE-NODE cluster prod has
# run since 2026-12-01 (cost-400) with only QDRANT_PRIMARY_REST set, and still
# passes a two-node topology when a secondary URL and QDRANT_EXPECTED_PEERS=2
# are given - while a peer count that does not match, or a missing pinned
# peer IP, FAILS.
#
# Run: bash infra/aws/scripts/test_qdrant_smoke.sh
# ---------------------------------------------------------------------------
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SMOKE="$SCRIPT_DIR/qdrant-smoke.sh"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FAKE_BIN="$TMP/bin"
mkdir -p "$FAKE_BIN"

export SMOKE_KEY="test-api-key"
# A /cluster body for N peers: SMOKE_PEER_COUNT x pinned gossip URIs.
export SMOKE_PEER_COUNT=1

# --- fake curl: route on the URL path + the api-key header -----------------
cat >"$FAKE_BIN/curl" <<'FAKE'
#!/usr/bin/env bash
# Test double for curl - canned answers, never touches the network.
url=""; hdr=""; with_code=0
while [ $# -gt 0 ]; do
  case "$1" in
    -w) with_code=1; shift 2 ;;
    -H) hdr="$2"; shift 2 ;;
    -o|--max-time|--cacert) shift 2 ;;
    -s) shift ;;
    *) url="$1"; shift ;;
  esac
done
emit() { if [ "$with_code" = 1 ]; then printf '%s' "$1"; else printf '%s' "$2"; fi; }
peers='{"2069794958875963":{"uri":"https://10.42.32.100:6335"}}'
if [ "${SMOKE_PEER_COUNT:-1}" = "2" ]; then
  peers='{"2069794958875963":{"uri":"https://10.42.32.100:6335"},"4396690829888137":{"uri":"https://10.42.96.100:6335"}}'
fi
case "$url" in
  http://*) emit 000 ""; exit 7 ;;
  */readyz) emit 200 "all shards are ready" ;;
  */cluster)
    if [ "$hdr" = "api-key: $SMOKE_KEY" ]; then
      emit 200 "{\"result\":{\"peers\":$peers,\"raft_info\":{\"role\":\"Leader\",\"term\":5,\"pending_operations\":0}}}"
    else
      emit 401 '{"status":{"error":"Forbidden"}}'
    fi ;;
  *) emit 404 '{}' ;;
esac
FAKE

# --- fake cargo: the gRPC leg reports the success line the smoke greps ------
cat >"$FAKE_BIN/cargo" <<'FAKE'
#!/usr/bin/env bash
# Test double for cargo run --bin qdrant_list_collections.
if [ -z "${QDRANT_CLUSTER_0_API_KEY:-}" ]; then echo "no api key in env" >&2; exit 2; fi
echo "qdrant cluster-0 reachable over authenticated gRPC (ListCollections ok)"
FAKE
chmod +x "$FAKE_BIN/curl" "$FAKE_BIN/cargo"
export PATH="$FAKE_BIN:$PATH"

failures=0
# run_case <name> <expected-exit> <must-match> [smoke env...]
# The match is a FIXED string (needles contain "[SECONDARY]" and brackets).
run_case() {
  local name="$1" want="$2" needle="$3"; shift 3
  local out rc
  rc=0
  out="$(env "$@" bash "$SMOKE" 2>&1)" || rc=$?
  if [ "$rc" = "$want" ] && grep -qF -- "$needle" <<<"$out"; then
    echo "  ok: $name (exit $rc)"
  else
    echo "  FAIL: $name - expected exit $want matching '$needle', got exit $rc" >&2
    sed 's/^/       | /' <<<"$out" >&2
    failures=$((failures + 1))
  fi
}

# run_case_absent <name> <must-NOT-match> [smoke env...] - the smoke must
# exit 0 and never print the given fixed string.
run_case_absent() {
  local name="$1" needle="$2"; shift 2
  local out rc
  rc=0
  out="$(env "$@" bash "$SMOKE" 2>&1)" || rc=$?
  if [ "$rc" = "0" ] && ! grep -qF -- "$needle" <<<"$out"; then
    echo "  ok: $name (exit 0, '$needle' absent)"
  else
    echo "  FAIL: $name - expected exit 0 without '$needle', got exit $rc" >&2
    sed 's/^/       | /' <<<"$out" >&2
    failures=$((failures + 1))
  fi
}

echo "[single node: primary only, default expected peers = 1]"
SMOKE_PEER_COUNT=1 run_case "passes with no QDRANT_SECONDARY_REST" 0 "QDRANT SMOKE: PASS" \
  QDRANT_PRIMARY_REST=https://10.42.32.100:6333 \
  QDRANT_CLUSTER_0_API_KEY="$SMOKE_KEY" \
  QDRANT_GRPC_URL=https://10.42.32.100:6334 \
  QDRANT_EXPECTED_PEER_IPS=10.42.32.100

# Guards the node loop itself: a smoke that still probed the (empty) secondary
# URL would pass every other single-node case.
SMOKE_PEER_COUNT=1 run_case_absent "single node: the secondary is never probed" "[SECONDARY]" \
  QDRANT_PRIMARY_REST=https://10.42.32.100:6333 \
  QDRANT_CLUSTER_0_API_KEY="$SMOKE_KEY" \
  QDRANT_GRPC_URL=https://10.42.32.100:6334

SMOKE_PEER_COUNT=1 run_case "reports 1 peer in the ok line" 0 "/cluster (1 peer(s)" \
  QDRANT_PRIMARY_REST=https://10.42.32.100:6333 \
  QDRANT_CLUSTER_0_API_KEY="$SMOKE_KEY" \
  QDRANT_GRPC_URL=https://10.42.32.100:6334

echo "[peer-count mismatch must FAIL]"
SMOKE_PEER_COUNT=2 run_case "/cluster shows 2 peers where 1 is expected" 1 "expected exactly 1 peer(s), got 2" \
  QDRANT_PRIMARY_REST=https://10.42.32.100:6333 \
  QDRANT_CLUSTER_0_API_KEY="$SMOKE_KEY" \
  QDRANT_GRPC_URL=https://10.42.32.100:6334

SMOKE_PEER_COUNT=1 run_case "a pinned peer IP that is not in /cluster" 1 "no peer URI contains 10.42.96.100" \
  QDRANT_PRIMARY_REST=https://10.42.32.100:6333 \
  QDRANT_CLUSTER_0_API_KEY="$SMOKE_KEY" \
  QDRANT_GRPC_URL=https://10.42.32.100:6334 \
  QDRANT_EXPECTED_PEER_IPS=10.42.32.100,10.42.96.100

echo "[two nodes: secondary URL + expected peers = 2]"
SMOKE_PEER_COUNT=2 run_case "passes with a secondary and QDRANT_EXPECTED_PEERS=2" 0 "QDRANT SMOKE: PASS" \
  QDRANT_PRIMARY_REST=https://10.42.32.100:6333 \
  QDRANT_SECONDARY_REST=https://10.42.96.100:6333 \
  QDRANT_CLUSTER_0_API_KEY="$SMOKE_KEY" \
  QDRANT_GRPC_URL=https://10.42.32.100:6334 \
  QDRANT_EXPECTED_PEERS=2 \
  QDRANT_EXPECTED_PEER_IPS=10.42.32.100,10.42.96.100

SMOKE_PEER_COUNT=2 run_case "checks BOTH nodes (the secondary label appears)" 0 "[SECONDARY] https://10.42.96.100:6333" \
  QDRANT_PRIMARY_REST=https://10.42.32.100:6333 \
  QDRANT_SECONDARY_REST=https://10.42.96.100:6333 \
  QDRANT_CLUSTER_0_API_KEY="$SMOKE_KEY" \
  QDRANT_GRPC_URL=https://10.42.32.100:6334 \
  QDRANT_EXPECTED_PEERS=2

echo "[auth and TLS checks still enforced]"
export SMOKE_KEY=""
SMOKE_PEER_COUNT=1 run_case "401 on /cluster with the configured key" 1 "/cluster with correct key: expected 200, got code=401" \
  QDRANT_PRIMARY_REST=https://10.42.32.100:6333 \
  QDRANT_CLUSTER_0_API_KEY="some-other-key" \
  QDRANT_GRPC_URL=https://10.42.32.100:6334
export SMOKE_KEY="test-api-key"

echo "-----------------------------------------------------------------"
if [ "$failures" -gt 0 ]; then
  echo "QDRANT SMOKE TESTS: FAIL ($failures failed)"
  exit 1
fi
echo "QDRANT SMOKE TESTS: PASS (0 failed)"
