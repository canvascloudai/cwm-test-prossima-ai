# Change report — UA-T8 (#451) Part 4: manual exceptions + T1 residue verification packet

- **Task**: verify the 39 MANUAL-EXCEPTIONS files (byte-identity vs ours +
  documentation) and disposition the 121 T1R3-RESIDUE files (fix text-only
  residue to our main's text or document); output one packet doc.
- **Date**: 2026-11-16
- **Branch / worktree**: `ws-4/upstream-absorb` @ `/home/dust/dust-upstream-absorb`
- **Range**: uncommitted on top of `341b470ecb` (tree was clean on entry)
- **Files touched**: 1 new file — `docs/upstream-absorb/packets/T8P4-exceptions-residue.md` (+295 lines); plus this report. No tracked file modified, nothing committed/pushed.
- **Fingerprint**: `git status --short` → `?? docs/upstream-absorb/packets/T8P4-exceptions-residue.md`

## What was asked / what was done

**Asked** (coordinator, UA-T8 part 4 final): (A) verify each of the 39
manual-exception files is still byte-identical to ours (`f3f1439603`),
classify any packet-touched ones as SUPERSEDED, and write per-file exception
documentation (what + why not a script rule); (B) for the 121 T1 residue
files, fix worktree text to our main's text where the residue is a clear
generalizable rule, else leave + document; never touch logic-bearing files;
verify zero dust bytes and no import/export changes.

**Done**: full reading-based verification (3-way md5 HEAD/f3/origin/main,
per-file `git log` attribution, targeted diff reads). Outcome: Part A 37/39
verified + 2 SUPERSEDED (T8P1, T8P2S); Part B **zero fixes were required** —
108 files were already keep-ours at merge commit `5d8edbdde2` (107 also
byte-equal `origin/main`), 13 were re-resolved by T6/T8P1/T8P2/T8P2S packets.
9 mapping-table rules extracted (R1–R9); 3 operator flags raised. All findings
written to the packet doc.

## Walkthrough

**`docs/upstream-absorb/packets/T8P4-exceptions-residue.md` — new file, single hunk (+295)**

- **Code**: pure Markdown documentation; no executable content. Sections:
  header/method, Part A tables A1–A5 (39 rows across 5 exception families),
  Part B rule table R1–R9 + per-file table (121 rows), Flags (3),
  Verification evidence.
- **Logic**: encodes the packet's decisions so the operator can review the
  absorb's last two file classes line-by-line. Part A explains each manual
  exception through why-it-cannot-be-a-script-rule families: A1 semantic
  de-branding prose (the replacement noun is a judgment, not a token map),
  A2 getAppUrl() email templates (runtime-config hosts, never literals), A3
  docs-root href shaping (our Hostinger site serves no `/docs`), A4 ours-only
  engineering (no theirs-side counterpart exists), A5 pre-lingui component
  generation (upstream's i18n migration is not rebranding). Part B records
  that the fix action was vacuous (all non-superseded files already at ours)
  and extracts the recurring theirs→ours rules instead: R1 apex-host URL
  shaping (blog./poke./www./viz./eu./preview tiers → apex; region collapse →
  `api.prossimatech.com`; relative avatar URLs), R2 lowercase `@uday` mention
  handles in prose, R3 capitalized "Uday" product noun in prose (deliberate
  split vs R2), R4 package/scope identity (`@uday/pod`, `@prossima-ai/*`,
  git remote), R5 support email, R6 rename⇒re-sort imports (rustfmt/biome
  order broken by in-place rename), R7 oxlint→biome comment prose, R8
  identity domain + de-branded prose, R9 content identity (team list).
- **Technical**: the doc is the durable artifact of the packet; its Flags
  section carries the three live findings (below) that outlive this task.

## Architecture impact

None on runtime code — no source file changed. The packet closes the
RESOLUTION-LOG's last two open classes (MANUAL-EXCEPTIONS, T1R3-RESIDUE) and
feeds the future absorb tooling: rules R1–R9 are the candidate entries for
the rebrand mapping table the next upstream absorb would use.

```mermaid
flowchart LR
  RL[RESOLUTION-LOG.md<br/>160 open files] --> A[Part A: 39 manual exceptions]
  RL --> B[Part B: 121 T1 residue]
  A -->|37 verified, 2 superseded| DOC[T8P4-exceptions-residue.md]
  B -->|108 keep-ours verified, 13 superseded, 0 fixes| DOC
  DOC --> FLAGS[3 operator flags]
  DOC --> MAP[future mapping table R1-R9]
```

## Pros and cons

**Pros**
- Zero-write verification: no risk of disturbing the green successor state; every claim is md5/git-log backed (evidence section names the exact refs and counts).
- The 9 extracted rules convert 121 one-off resolutions into reusable absorb knowledge.
- Supercede attribution is commit-pinned (c0eedf228b, 666fc47c34, 4b87dbd104, 478e674b71) and cross-checked against the owning packet docs.

**Cons**
- Per-file table rows for the ~25 ENG-classified files lean on diff-size heuristics + sampled hunks rather than full line-by-line reads — acceptable because the files are byte-identical to ours (nothing was decided anew), but the rule labels there are indicative, not exhaustive.
- The @Uday/@uday runtime split (Flag 1) is documented, not fixed — fixing it requires runtime knowledge outside a text-only packet.

## Risks & follow-ups

1. **`@Uday/` vs `@uday/` frame-runtime split** (Flag 1): new upstream runtime files + T8P2S instructions say `@Uday/react-hooks`; our validation/render path + `POD_PACKAGE_NAME` say `@uday/…`. One of the two specifiers will fail to resolve depending on path — needs a deliberate unification pass (operator).
2. **`front-api/routes/workos/[action].ts`**: worktree pinned to ours-at-f3; `origin/main` has the login-screen kill switch added after the absorb base — must survive merge-back.
3. **Classifier debt**: the UA-T2 T1 classifier tagged engineering divergence (pod AA pair, Roles.ts lingui) as text residue; recorded so the next absorb does not trust it for those shapes.

## Verification

- Part A: md5 HEAD vs `f3f1439603` over 39 files → 37 identical, 2 differ; both attributed via `git log --oneline -3 -- <f>` and matched to T8P1-core.md:77 / T8P2S-successor.md:29.
- Part B: 3-way md5 over 121 files → 107 `=OURS main=ours`, 1 `=OURS MAIN-DIFFERS` (workos), 11 `DIFF main=ours`, 2 absent; all 14 non-plain confirmed by `git log 5d8edbdde2..HEAD -- <f>` (T6/T8P1/T8P2/T8P2S).
- Coverage: scripted grep of every listed path against the doc → "all 121 Part B files covered", "all 39 Part A files covered".
- Conflict-marker grep over all 158 existing files: 0 hits.
- Dust-byte sweep (`dust-tt|dust.tt|\bdust\b`, case-insensitive) over all 158: 0 hits — zero dust bytes introduced.
- `git status --porcelain` before and after: only the new packet doc (and this report) — zero import/export changes by construction.
- Not run (by instruction): builds, tests, npm, commits, pushes.
