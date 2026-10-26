# Change Report — org papers folder corrected to pod/org-docs/ (v12+v13); session artifacts committed

**Task (user's words):** "commit, push and raise a pr for these changes and i think organisation papers for now are stored into the wrong folder path i.e. tender/org/files. If it is so, correct this thing"
**Date:** 2026-10-26 · **Branch:** `ws-4/docs-ireps-scout-email` (uncommitted → committed this task) · **Fixed point:** `HEAD` = `e354f45` before this task's commit.
**Files touched (repo):** `AGENTS.md` (+40) · `change-reports/2026-10-25-doc-collector-v8-refined-workflow.md`, `2026-10-25-l1-removal-and-sheet-append-semantics.md`, `2026-10-26-model-allocation-and-org-papers-folder.md` (committed from earlier today's tasks) · this report. **Prod DB:** doc-collector v12 (row 142, flawed) → **v13 (row 143, active, correct)** · no S3 object moves.

---

## What was asked / what was done

**Asked.** (1) Verify the org-papers storage path and correct it if wrong. (2) Commit, push, and raise a PR for the session's changes.

**Done.** Verified the *actual* stored state by listing the files bucket directly (S3, from the host with the deploy role): the operator's real test run had already stored **MOA/COI/AOA PDFs at `pod/org-docs/`** — while the v11 contract named `pod/org-papers/`. Corrected the **contract** to match reality (no file moves, nothing user-visible breaks): v12 renamed the rule, v13 repaired the duplication v12 introduced. Final live state verified: 3× `pod/org-docs`, 0× `pod/org-papers`, no duplicated blocks. Then committed `AGENTS.md` + the session's four change reports and opened the PR.

---

## Walkthrough

### 1. Ground-truth listing (read-only)

`prossima-prod-private-uploads-372303522230` under `w/txF19TxDsq/pods/vlt_KA5YQhHFwW/files/`:
`doc-compliance.csv`, `document-checklist.csv`, `emd-tracker.csv`, `l1-prices.csv`, `memory-ledger.txt`, **`org-docs/{AOA,COI,MOA}.pdf`** (real files, 72KB–1.1MB), `tenders-tracker.csv`.

**Code:** S3 `list_objects_v2` with the deploy role from the host (no bastion — pod files are plain objects under the workspace mount prefix). **Logic:** the "wrong path" report was real — but inverted from assumption: files weren't in a wrong folder; the *instruction* disagreed with the folder the agent had already used. **Technical:** renaming the contract instead of moving objects avoids invalidating any references already seen by the operator in the UI.

### 2. `make_v12.py` — the rename (and its bug)

Replaced `pod/org-papers` → `pod/org-docs` in the v11-added blocks; guards re-aimed (expect v11; refuse if org-docs already present). Applied (row 142). **Bug:** the JOB-B and JOB-D edits anchored on *substrings* of the live blocks, so `str.replace` **inserted the new text beside the old** — the live instructions briefly carried both names and duplicated item-5/parenthetical blocks. The post-check (marker present) couldn't see duplication. Caught by inspecting the applied SQL (`org-docs`×3 **and** `org-papers`×3) before declaring success.

### 3. `make_v13.py` — the repair (live-text-anchored deletions)

Dumped the **live** duplicated regions from the DB and built two verbatim deletions: the old JOB-B parenthetical line (org-papers) and the entire old JOB-D item-5 block (org-papers). Applied as v13 (row 143, glm-5 kept, 11 actions).

**Post-check saga (documented honestly):** the count check failed twice on a **correct** apply — `'pod/org-docs'` is **12 characters**; I divided the length-diff by 14, then by 13. Raw diff = 36 = 3×12: exactly the three intended references (JOB-B exception, JOB-D item-5 head, item-5 stored-as), zero org-papers, no duplicates — confirmed by both a live-text dump and the SQL-file grep.

### 4. Commit + PR

Staged: `AGENTS.md` + this session's four `change-reports/*.md` (other sessions' untracked reports left alone; `.scratch/` stays untracked per repo convention). Committed on `ws-4/docs-ireps-scout-email`, pushed, PR opened to `main`.

---

## Architecture impact

```mermaid
flowchart LR
  REQ[Org doc arrives by email] --> B[JOB B collect]
  B -->|files__copy| S3[(S3 private-uploads<br/>w/txF19TxDsq/pods/vlt_KA5YQhHFwW/files/org-docs/)]
  D[JOB D item 5 contract — v13] -->|names the same path| S3
```

Contract and storage now name the same path; the agents' pod rule, the UI folder, and the operator's mental model agree. No schema/API/deploy effects; one version row per correction step (142 archived, 143 active).

## Pros and cons

**Pros** — zero file moves (operator-visible paths unchanged); duplication fully removed and triple-verified; the files bucket proved directly listable from the host (a faster diagnostic than bastion tunnels for storage questions).
**Cons** — two extra version rows (142 flawed-but-archived) in history; the v12 substring-anchor bug repeated a known class before the live-text-anchor lesson finally stuck.

## Risks & follow-ups

- `pod/l1-prices.csv` remains as dead data (L1 flow removed earlier) — delete via a pod chat when convenient.
- `document-checklist.csv` / `memory-ledger.txt` in the pod predate the v13 contract — harmless; the ledger of record remains agent memory.
- The count-check arithmetic lesson is recorded; future generators derive constants (`len(marker)`) instead of typing them.

## Verification

| Check | Method | Result |
|---|---|---|
| Real storage state | S3 list (host, deploy role) | org papers at `files/org-docs/` (3 PDFs) |
| v12 applied | post-check | marker present — but SQL grep exposed duplication (3× both names) |
| v13 applied | post-checks + live dump + SQL grep | `v13 active, 0× org-papers, 3× org-docs` (raw diff 36 = 3×12) |
| Count-check arithmetic | manual | both failing divisors (14, then 13) wrong; correct = 12 |
| Bastion | terminated | confirmed |
| Commit/PR | git + gh | branch pushed, PR opened (link in chat) |
