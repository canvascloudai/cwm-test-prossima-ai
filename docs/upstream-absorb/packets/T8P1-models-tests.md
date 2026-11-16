# UA-T8 follow-up — models.test.ts driven 17/27 → 27/27 (#451)

Worktree `dust-upstream-absorb`, branch `ws-4/upstream-absorb`, on top of
17c99f84f3. Command (the only suite run, per the host-OOM constraint):

```
NODE_ENV=test FRONT_DATABASE_URI=postgresql://test:test@localhost:5433/front_test_shard_0 \
  npx vitest run --root front front/lib/api/assistant/models.test.ts
```

**Result: 27 passed / 27 (was 17 passed / 10 failed).** Our
`SERVABLE_PROVIDERS` regression (fast/small picks) still passes. Not
committed/pushed.

The suite = upstream's `getWhitelistedProviders` + `resolveModel` +
`pickPreferredLargeModel` describes (absorbed intact at T5) + our servable
regression. Upstream's suite assumes upstream's catalog (GPT-5.5/5.6-Luna
fixtures, luna-first `auto` ladder); this deployment's catalog is
servable-only (T5A: SUPPORTED_MODEL_CONFIGS = 51 servable entries, upstream's
OpenAI/Google/xAI/direct-Mistral configs dropped from the catalog). Each of
the 10 failures below is resolved as either a SOURCE bug (the code was wrong
for a servable-only deployment) or a fixture adaptation (the upstream
expectation is impossible without a credential this deployment does not
stage), per the T8 rules — no assertion was weakened to a tautology.

## The two source bugs (found by the suite, fixed in code)

### S1. `getWhitelistedProviders`: the zai maker never surfaced (failure 1)

- **Failure**: `BYOK + no keys: platform-managed makers stay visible when
  their serving key is staged` — `expected [ 'noop', 'deepseek', 'amazon',
  …(7) ] to include 'zai'`.
- **Root cause**: with `UDAY_MANAGED_LITELLM_API_KEY` staged, `bedrock` is a
  platform-managed provider and `getMakersForProviders` (models.ts) maps it to
  the makers of the models it serves in SUPPORTED_MODEL_CONFIGS via
  `getModelMaker(config) = config.modelMaker ?? config.providerId`. The three
  GLM bedrock configs (GLM47, GLM47FLASH, GLM5) carried **no `modelMaker`** —
  so their maker resolved to `bedrock`, which is deliberately excluded from
  `WhitelistableModelMakerIdType` ("host-only, mirrors the fireworks
  rationale — every bedrock config sets an explicit modelMaker", T5A). The
  GLM trio was the exception that broke that invariant: the Z.ai maker was
  unreachable through the whitelist for BYOK workspaces even though GLM is
  served on the staged key.
- **Fix** (`front/types/assistant/models/bedrock.ts`): `modelMaker: "zai"` on
  GLM47/GLM47FLASH/GLM5 (the lab, not the host — same convention as Nova →
  amazon, gpt-oss → openai).
- **Test-side correction** (same test): the upstream-era
  `expect(providers).not.toContain("mistral")` contradicts our catalog — the
  Bedrock lab catalog hosts Mistral models (Mistral 7B Instruct, Magistral,
  Ministral, Mistral Large 2402) on the same LiteLLM rail, so the `mistral`
  maker legitimately rides the staged bedrock key. Replaced with
  `not.toContain("thinking_machines")` — a whitelistable maker with zero
  configs and no staged path, so the assertion keeps its strength. Comment
  updated to explain why mistral is present.

### S2. The stream ladders could never resolve from their pools (failures 6-10)

- **Failure**: every auto-stream test returned `modelResolutionMethod` =
  `agent`/`user` (i.e. `fromPool: false`) and fell back to a generic preferred
  large model; e.g. `routes the auto stream around a degradation lease` got
  `claude-sonnet-5-5` instead of a pool candidate.
- **Root cause**: `resolveStreamModel` (enabled_models.ts) walks
  `MODEL_STREAMS[streamId]` against `getEnabledModelsForAuth(auth)`, which is
  built from **`USED_MODEL_CONFIGS`** — upstream's picker catalog, absorbed
  wholesale (T5A completed that union only with six legacy display models).
  None of T5A's servable ladder candidates (Sonnet 5/4.6, Opus 5, Fable 5,
  deepseek-chat, glm-5p3, GLM-5, GLM-4.7-Flash, Nova Lite) were in it. Every
  pool walk found zero matches and degraded to the
  preferred-large fallback — the 2026-10-13 outage class inverted: this time
  the SERVABLE models were invisible to the router (and, incidentally, the
  picker: in the ap-southeast-2 prod region every USED entry but the auto
  meta-configs is region-false, so the models API would have served an empty
  catalog).
- **Fix** (`front/types/assistant/models/used_model_configs.ts`): added the
  nine servable ladder candidates to USED_MODEL_CONFIGS (Opus 5, Fable 5,
  Sonnet 5, Sonnet 4.6, deepseek-chat, zai glm-5p3, GLM-5, GLM-4.7-Flash,
  Nova Lite), with a comment tying the list to the auto.ts ladders. This
  completes T5A's union intent ("upstream's used list + our fork's models
  that fell out of the new catalog") — our servable models had fallen out of
  the picker entirely.

### S3. The simulated-failure ladder seam was missing (failure 7)

- **Failure**: `prefers the synthetic fallback model only for allowlisted
  workspaces` — with the flag on, `auto` resolved a pool candidate
  (claude-sonnet-5-5 fallback), never `simulated-failure-model`.
- **Root cause**: upstream's ladder carries an UNgated
  `simulated-failure-model @ high` candidate (the model CONFIG is gated by
  `availableIfOneOf.featureFlag = simulated_failure_model_feature`, so only
  flagged workspaces can resolve it — that is how upstream's suite exercises
  the degradation/breaker machinery deterministically). T5A's ladder rewrite
  dropped the candidate, so the flag-on path had nothing to hit.
- **Fix** (`front/types/assistant/models/auto.ts`): restored the seam —
  `simulated-failure-model @ high` is the FIRST candidate of the Standard
  ladder, ungated in the ladder (mirroring upstream; the model-level flag
  gates it). Unflagged workspaces skip it because the model is unavailable;
  flagged+degraded workspaces skip it via the degraded-lease check, landing
  on Sonnet 5 @ medium. This is what lets failures 7 AND 8 both pass
  honestly.

## Fixture adaptations (upstream expectation impossible under servable-only)

All in `front/lib/api/assistant/models.test.ts`; each keeps the original
assertion shape (method, resolved triple, tier) with the servable equivalent
of the fixture. The gating fact for the openai fixtures: GPT-5.5, GPT-5 and
GPT-5.6-Luna are NOT in SUPPORTED_MODEL_CONFIGS (no OpenAI credential here),
so `resolveModel`'s `SUPPORTED_MODEL_CONFIGS.find` returns null for them and
the resolution correctly falls through — upstream's expectations
(`resolvedModel == gpt-5.5` etc.) are unreachable without OpenAI credentials.

| # | Test | Upstream fixture → servable adaptation | Why |
| --- | --- | --- | --- |
| 2 | uses the user's enabled selection | selection GPT-5.5 → **Sonnet 5**; agent stays Sonnet 4.6 | user pick must actually resolve; Sonnet 5 is LiteLLM-served, default `high` |
| 3 | honors a supported agent effort | agent GPT-5.6-Luna `high` → **Sonnet 5 `high`** | Luna unservable; Sonnet 5 supports `high` |
| 4 | unsupported agent effort → model default | agent GPT-5 `none` → **Sonnet 5 `minimal`** (unsupported) → default `high` | same fallback semantics on a servable model |
| 5 | selection pins unsupported effort | selection GPT-5 `none` → **Sonnet 5 `minimal`**; agent Sonnet 4.6 | same, via the selection path |
| 6 | resolves an auto agent configuration | expected Luna `high` → **Sonnet 5 `medium`** (our ladder's first servable candidate; sim-failure unavailable without the flag) | ladder is T5A's servable-only curation |
| 7 | prefers the synthetic fallback | unchanged expectations (sim-failure `high`) — now passes via S3 | — |
| 8 | routes around a degradation lease | expected Luna → **Sonnet 5 `medium`** (next candidate after the degraded sim-failure) | our ladder order |
| 9 | sidekick above the member's tier cap | sidekick expected Luna `high` → **Sonnet 5 `medium`** (balanced — within the sidekick's balanced override); the capped regular agent still resolves deepseek-chat `none` = cost_efficient tier (asserted unchanged) | our ladder + our tier table |
| 10 | resolves an auto user selection | expected Luna `high` → **Sonnet 5 `medium`** | same |

Also adapted (was passing VACUOUSLY, same class — flagged for honesty, not
among the 10):

- `falls back to the highest allowed effort when the model default is above
  the member's tiers`: upstream pins GPT-5.5 under a balanced cap. Under OUR
  tier table GPT-5.5 `medium` is balanced (the test's "premium" comment is
  upstream's table), and GPT-5.5 is unservable anyway — the old run passed
  only because resolution fell through to deepseek-chat whose default
  `none` coincidentally matched the expectation. Now: Sonnet 5 (default
  `high` = premium) under a balanced cap → expects `medium`, the highest
  balanced effort. The tier-cap semantics are finally exercised for real.

Left untouched (passing honestly): the pure `pickPreferredLargeModel` tests
(GPT-5.5 fixture is a pure-function input, no resolution), `uses the agent
model when no selection` (Sonnet 4.6 is servable), `honors a supported
reasoning effort from the selection` (the Sonnet 4.6 selection carries the
effort; the GPT-5.5 agent fixture is inert on the selection path), and the
whole `getWhitelistedProviders` BYOK block minus the corrected staged-key
assertions.

## Verification evidence

- Suite: `1 passed (1) / 27 passed (27)` (output above; 37.9s run).
- Our regression intact: `resolves the fast pick to a servable provider` and
  `resolves the small pick to a servable provider` both pass — the servable
  leads (GLM-4.7-Flash / Nova Lite) resolve through the same
  `isModelEnabled` seam as before; S2 adds models to USED, which those
  lists do not consume.
- Rebrand: `git diff | grep -i dust` → no hits (all four files clean).
- No migrations touched; no brand text changed; nothing committed.

## Residue / follow-ups for the packet owner

1. **`lib/model_tiers/enabled_models.test.ts` is the next red suite of this
   class** (not run here, per the single-file constraint): it still asserts
   upstream's ladder (`auto` → GPT-5.6-Luna `high`, `auto_fast` → Luna `low`,
   `auto_complex` → Opus 5.5 `medium`, degradation → Sonnet 5.5, the
   `standard_stream_gpt_6_luna_high` flag candidate). S2 makes its pools
   non-empty, but its luna/5.5-generation expectations need the same
   servable adaptation as models.test.ts (Sonnet 5 `medium` / GLM-4.7-Flash
   `none` / Opus 5 `medium` / Sonnet 5 next-after-degraded). The
   `standard_stream_gpt_6_luna_high` flag test has NO servable equivalent —
   our ladder deliberately has no flag-gated candidate (the only flag seam
   is the model-level sim-failure gate); that test should be adapted or
   dropped with a note, mirroring S3's reasoning.
2. **Picker breadth**: S2 adds exactly the ladder candidates to USED. The
   full servable picker union (the remaining Bedrock lab catalog entries —
   Nova Pro/Micro, Gemma, Kimi, Nemotron, Qwen, gpt-oss, GLM-4.7, MiniMax,
   ... — plus fireworks glm-5p2 and mistral-large-latest) is still absent
   from USED. Pre-absorb, our picker offered them
   (components/providers/model_configs.ts, now deleted); the absorb picker
   currently shows upstream's models only. Whether to complete that union is
   a picker-owner decision (T5A open item 4 territory), not a routing
   correctness need.
3. `SIMULATED_FAILURE_MODEL_CONFIG` spreads GPT-5.4 Mini (provider `openai`)
   — fine as a flag-gated test rail, but its healthy endpoint delegates to
   an unservable model here; anyone exercising it live beyond the degradation
   unit path should stage the flag workspaces accordingly.
