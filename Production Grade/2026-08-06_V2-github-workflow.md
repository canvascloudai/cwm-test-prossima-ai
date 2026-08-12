# AWS Cutover — GitHub Workflow

This is the operating manual for working the AWS cutover one issue at a time.
It defines the branch convention, the issue → PR → close loop, and how the two
**premise gates** (B2, E0) are handled. Read this before starting any ticket.

> **Source of truth:** `Production Grade/2026-08-06_V2b-aws-deployment-plan-grilled.md` (the
> plan) and `Production Grade/2026-08-06_V2-aws-tickets.md` (per-ticket detail). This doc only
> covers *how to work* an issue; the *what and why* live in those two files.

---

## 1. The unit of work = one GitHub issue

Every ticket in `Production Grade/2026-08-06_V2-aws-tickets.md` maps 1:1 to a GitHub issue. There is one root
**epic** issue ([#1](https://github.com/prossima-ai/Beta-App-ProssimaAI/issues/1)) that lists them all in dependency order. Each issue carries:

- A **label** per phase (`phase-A` … `phase-F`) and per type (`code` / `iac` /
  `ops` / `premise-gate` / `epic` / `blocked` / `documentation`).
- A **milestone** = the phase it belongs to.
- A body with: **Why**, **Scope** (files / commands), **DoD** (definition of
  done), **Dependencies** (other issue numbers), and **Risk callouts**.

You work issues in dependency order (see the epic's dependency graph). Do not
start an issue whose dependencies are not closed.

---

## 2. Branch naming convention

```
ws-<workstream-number>/<ticket-id>-<short-kebab-description>
```

(`ws-<N>` is the **workstream** number — WS-0…WS-7 — not a phase number; one
workstream may span several phases.)

| Phase | Prefix | Example branch |
|---|---|---|
| Phase A (WS-3) | `ws-3/` | `ws-3/phase-a-storage-abstraction` |
| Phase B (WS-0/1) | `ws-1/` | `ws-1/b2-bedrock-model-availability` |
| Phase C (WS-2) | `ws-2/` | `ws-2/c5-temporal-address-override` |
| Phase D (WS-4) | `ws-4/` | `ws-4/d4-migration-pre-deploy-gate` |
| Phase E (WS-5) | `ws-5/` | `ws-5/e0-mountpoint-betapause-gate` |
| Phase F (WS-6/7) | `ws-6/` | `ws-6/f5-dns-cutover` |

Rules:

- **Branch off the active cutover base** (one issue = one branch = one PR).
  Today that is **`feat/bedrock-litellm-and-deepseek-providers`**, not `main` —
  `main` holds only the initial commit and would not compile. Switch the base
  back to `main` once the feat branch merges (see the temporary-base note just
  below and the parameterized commands in §3).
- Lowercase, kebab-case, no issue title in the branch — just the ticket id and
  a 2–4 word slug.

> **⚠ Temporary exception (until the feat branch merges to main):**
> As of V2 (2026-08-06), `origin/main` holds only the initial commit. All real
> work (Bedrock/DeepSeek providers, RDS cutover, V1 plan, Phase A) lives on
> `feat/bedrock-litellm-and-deepseek-providers` and has not been merged to main.
> **Branch new work off `feat/bedrock-litellm-and-deepseek-providers` until that
> branch is merged to main** — branching off bare main would not compile (the
> code depends on feat-branch changes). Once the feat branch merges to main,
> delete this exception and return to the "off main" rule above.
- If an issue needs multiple PRs (rare), suffix: `…-part2`.

---

## 3. The issue → branch → PR → close loop

```
1. Pick an issue whose deps are all closed.
2. Assign it to yourself; move the issue to "In Progress".
3. Set the active cutover base and branch off it:
      CUTOVER_BASE=feat/bedrock-litellm-and-deepseek-providers   # -> main once the feat branch merges
      git fetch origin "$CUTOVER_BASE"
      git switch -c "ws-<workstream-n>/<ticket-id>-<slug>" "origin/$CUTOVER_BASE"
4. Implement. Commit with messages like:
      feat(ws-4): add TEMPORAL_ADDRESS override (refs #<issue>)
   or fix(ws-2): … / chore(ws-1): … — start with the conventional-commit type,
   scope = ws-<workstream-n>, and reference the issue.
5. Push: git push -u origin ws-<workstream-n>/<ticket-id>-<slug>
6. Open a PR targeting "$CUTOVER_BASE". PR body references the issue and lists
   the DoD checkboxes. Link verification output (tsgo/cargo, smoke results).
```

**Closing the issue — read carefully.** GitHub's closing keywords (`closes` /
`fixes` / `resolves`) only auto-close the issue when the PR **merges into the
default branch**. While cutover PRs target `feat/…` (not `main`), `closes #N`
will **not** fire — so:
- Pure `code` issues: use `closes #<issue>` (it closes when the feat branch
  eventually merges to `main`, or close manually on PR merge).
- Mixed `iac`/`ops` issues (B1, B2, B3, C*, …): use **`refs #<issue>`**, keep
  the issue open after the PR merges, attach plan/apply/smoke evidence, and
  close **manually** only once every DoD checkbox (including live-AWS
  acceptance) passes. A merged implementation PR is not operational acceptance.

One issue per PR keeps the history reviewable and rollback-safe.

---

## 4. Verification per PR — the typecheck gate

Every `code` issue must include this verification in its PR before merging:

```bash
# Front / front-api / connectors (TypeScript) — run from the repo root
(cd front       && npx tsgo --noEmit)   # exit 0
(cd front-api   && npx tsgo --noEmit)   # exit 0
(cd connectors  && npx tsgo --noEmit)   # exit 0
# Core (Rust)
(cd core && cargo check && cargo check --bins)   # both exit 0
```

At minimum, a `code` PR must paste the exit code for **every workspace its
changes touch**; touching shared code (e.g. under `front/`) means all three
TypeScript workspaces. When in doubt, run all four.

Paste the exit codes into the PR. A `code` PR with a non-zero typecheck does
not merge.

`iac` issues verify with `terraform plan` (clean, no unexpected diff). `ops`
issues verify with the command's documented output (e.g. `aws bedrock
list-foundation-models` diff, smoke HTTP 200, etc.).

---

## 5. Premise gates — B2 and E0

Two issues are labeled `premise-gate` because their result can **reopen a
decision**, not just unblock downstream work:

- **B2 — Bedrock model availability in ap-southeast-2.** If a required model
  (Claude/Mistral/DeepSeek family) is not available even cross-region, the
  **region decision reopens**. Run B2 *first*, same-day.
- **E0 — Mountpoint-for-S3 survives E2B `betaPause`.** The entire Phase E
  sandbox design rests on this; zero repo evidence exists either way (the only
  empirical signal is for *gcsfuse*, the current GCP setup). If Mountpoint
  fails, the FUSE choice (goofys) or the durability model changes.

**How to handle a premise gate:**

1. Run the gate. Paste the raw output into the issue as a comment.
2. Add a verdict comment: `VERDICT: PASS` or `VERDICT: FAIL — <what changes>`.
3. On PASS: close the issue, unblock dependents (remove the `blocked` label
   from every issue that depends on it).
4. On FAIL: keep the issue open, label it `blocked`, and write a follow-up
   comment describing the design change. The epic and the affected downstream
   issues must be updated before proceeding.

Do **not** start any issue that depends on an open premise gate.

---

## 6. Dependencies at a glance

```
Phase A (DONE) ────────────────────────────────► Phase E (needs WS-3)
                                                      │
Phase B ──► Phase C ──► Phase D ──────────► Phase F (cutover)
   │           │           │
   │           └─ C5 needs C1+C3
   └─ B2 (premise gate) runs first
```

**Critical path:** B2 → C1 → C5 → D2 → D4 → (D milestone) → E0 → E1 → E4 → E5
→ F5.

The epic issue has the full numbered dependency list. When in doubt, check the
epic.

---

## 7. Where things live

| Artifact | Location |
|---|---|
| The plan (what/why) | `Production Grade/2026-08-06_V2b-aws-deployment-plan-grilled.md` |
| Per-ticket detail | `Production Grade/2026-08-06_V2-aws-tickets.md` |
| This workflow (how) | `Production Grade/2026-08-06_V2-github-workflow.md` |
| Work history (what's been done) | `AGENTS.md` (top section, newest first) |
| Root tracking issue | the `epic`-labeled issue (see AGENTS.md for its number) |

When you finish an issue, add a short entry to the `AGENTS.md` work history so
the next session knows what landed.
