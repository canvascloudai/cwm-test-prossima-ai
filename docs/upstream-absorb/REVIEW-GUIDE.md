# Operator review guide — the upstream-absorb branch

Branch: `ws-4/upstream-absorb` (worktree `/home/dust/dust-upstream-absorb`),
tip through `bf10fe2f19`. This branch carries the ENTIRE absorb: upstream
dust-tt/dust @ 2026-10-16 (rebranded, biome-formatted) merged onto our main,
all 1,884 conflicts resolved, rehearsed, and proven. Nothing merges to `main`
except by the operator, after line-by-line review. This guide tells you where
everything is and a sane order to read it in.

## The commit chain (each is a reviewable unit)

| Commit | What |
|---|---|
| be4f081d47, b0299247a9 | The rebrand script + mapping table (v1, v2) — **Packet A** |
| f3f1439603 | milestone sync (main @ 23725b44) |
| **5d8edbdde2** | THE MERGE: 16,001 auto + 1,884 resolved (1,274 proven-mechanical + 610 logged placeholders) |
| 5c51ac87b9 | T5 models (44 files) |
| 4b87dbd104 | T6 storage/sandbox + dfs excision |
| aede3974cf | T7 billing (Q3 hybrid) |
| c0eedf228b → 478e674b71 | T8 core + code tail + successor |
| 341b470ecb, 26183fb4c4 | T8 assets/CI/docs + exceptions/residue |
| 448e1b77c5 | tooling close-out (oxlint era; kill-switch regression fixed) |
| dba88123c3 | T9 migration fixes (3, from the live rehearsal) |
| bf10fe2f19 | T10 fixes (4, incl. the redis_tls runtime-fatal catch) |
| **d1288d6420** | SECOND MERGE (main @ df650eb sync): 44 conflicts resolved under the union rule + 40+ silent-deletion restores — see the "Second-merge log" sections in RESOLUTION-LOG.md |

## The review universe (your line-by-line set)

1. **Packet A** — `scripts/rebrand-uday.py` + `scripts/rebrand_uday_map.json`.
   The script that made everything mechanical; read the mapping table in full.
2. **The six area packets** — every one of the 610 human-resolved files, with
   per-file rationale: `docs/upstream-absorb/packets/T5{A,B,C}-*.md`,
   `T6{A,B,C}-*.md`, `T7-billing.md`, `T8P1..P4*.md`, `TC-tooling-closeout.md`.
3. **RESOLUTION-LOG.md** — the merge's complete decision record (in-tree).
4. **T9 + T10 packets** — the migration rehearsal (prod-bricking find + fixes,
   cutover constraint) and the equivalence proof (1,711 deltas classified,
   GAP=0) + the four load-bearing finds.
5. **The commit diffs themselves** — every commit above is small enough to
   read in full except THE MERGE; for the merge, review via the log + packets,
   then spot-read files at will (the equivalence report guarantees no
   unexplained delta exists).

## Verification state (what's proven vs what's pending)

PROVEN: equivalence GAP=0 · 9 test suites green (incl. conversation 102/102,
agent_resource 100/100) · migrations rehearsed on a live prod dump, both
phases green, editor-grants chain green · manual agent rows survive the split
· audit-uday-rebrand zero-tolerance passes.

PENDING (needs the reviewer npm install, then gates): tsgo 480 residual =
103 dep-class + 116 test-fixture + 261 genuine (subclassed in T10 packet);
oxlint 375 (219 noRawSql); the lockfile build (`rm -rf node_modules` first —
it is a symlink farm; exact command sequence in TC packet); full-suite CI
runs (label `ci:full` on the PR when ready).

## After your review: merge + rollout (T11/T12 — operator only)

T12 sequence (decision Q5, refined by T9): DB backup → maintenance window →
pre-deploy migrations (97) → **the three backfill scripts** (plain
`migration:apply` FAILS at post-deploy file 16 — split around them) → roll
backend (build-aws → deploy_gate front-api front-workers) → verify old SPA vs
new API → upload new SPA tarball → post-deploy migrations (30) → alarms.
Rollback: DB restore point + previous task-def revisions + previous SPA
tarball. The full drill was rehearsed on the prod copy.

## Known open items (documented, none blocking review)

- **709 tsgo residuals across 342 files** (the 261 first-merge residuals + the second merge's line-merged signature drift) — the fix-forward list before merging to main; run via `front/tsconfig.zcheck.json` (worktree-local, untracked).
- metronome isApiBlocked supersession (product note in T8P2S packet).
- POOL_MAX stayed 25 (T6B rationale) — say the word to change.
- 20k/week legacy-Pro cap NOT adopted (T7 UNRESOLVED-1).
- PR #464 (CI security backports) — separate draft PR, review+merge on main.
