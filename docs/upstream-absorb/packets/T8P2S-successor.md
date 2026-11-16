# UA-T8 (#451) SUCCESSOR PASS (T8P2S) — branches removal, servable remaps, the six test files, remaining tsgo classes

Branch `ws-4/upstream-absorb`, worktree `dust-upstream-absorb`, on top of T8P2
(666fc47c34, uncommitted working tree). Ours = `f3f1439603`, theirs =
`a23e5bef54`, base = `64ceec08`. Nothing committed/pushed. Verification = the
permitted single-file vitest runs only (`npx vitest run --root front <file>`,
NODE_ENV=test, FRONT_DATABASE_URI=…front_test_shard_0) — no tsgo, no installs.
Oracle = T8P2's `/tmp/tsgo-t8p2b.log` (backed up at `.scratch/tsgo-t8p2b.log`);
it is STALE in places (some errors were already fixed by T8P2's final commit).

## 1. Branches-feature removal (oracle: 26+32+15 errors)

Upstream (a23e5bef54) deleted `conversation/branches.ts` + `branches.test.ts`
and rewrote `conversation.test.ts` post-branches (forks replace branches;
`ConversationForkResource` was already in the merged tree). Ours' three
referencing files resolved:

- **branches.ts / branches.test.ts: DELETED** (upstream's own shape; ours ==
  base + brand-only for both). Zero `conversation_branch`/`ConversationBranchResource`
  references remain anywhere in front/ (grep-verified).
- **conversation.test.ts: THEIRS wholesale** (5,293 lines). Ours' delta vs base
  was brand-only (`@dust`→`@Uday` mention fixtures) and theirs already carries
  the rebrand. The remaining `branchedAt` refs in theirs are live conversation
  metadata (fork "Branched from …" titles), not the branches feature.

Driving theirs' suite green surfaced two REAL source gaps (this is the cascade
97 failed → 5 passed → 102 passed chain):

1. **`front/types/assistant/agent.ts` was still OURS** (brand-only delta vs
   base) while its theirs-shaped consumers (agent_resource.ts/.test.ts, ≥9
   component files per the oracle) need theirs' evolution: `isAgentStatus`,
   `AgentConfigurationBaseType`, `AGENT_NAME_MAX_LENGTH`, the widened
   `AgentStatus` union (disabled_by_admin/free_workspace/missing_datasource),
   `agentModelId`/`codeDefinedSkillIds`. **→ theirs wholesale** (0 dust bytes;
   7 dropped exports have zero consumers — `AGENT_CONFIGURATION_STATUSES`
   survives as an internal const feeding `isAgentStatus`). This also clears the
   oracle's `AGENT_NAME_MAX_LENGTH` component class.
2. **`AgentConfigurationFactory` defaulted agents to openai/gpt-5-mini** —
   unservable here; `postUserMessage`'s model validation (theirs) rejected it
   (`model_not_supported`), poisoning every suite that creates agents.
   **→ servable default deepseek/deepseek-chat** (both the `basic()` default
   and the snapshot literal), documented in-file. models.test.ts re-run after:
   still 27/27 (its fixtures pin models explicitly).

**conversation.test.ts: 102 passed / 102.**

## 2. enabled_models.test.ts — the 9 catalog-assumption failures → 21/21

Per the T8P1-models-tests pattern (fixture remap to servable pool heads, no
assertion weakened). Our ladders: auto = [sim-failure(gated), **sonnet-5@medium**,
deepseek-chat, glm-5, glm-5p3, sonnet-4-6@low]; auto_fast = [**glm-4-7-flash@none**,
nova-lite, deepseek-chat]; auto_complex = [**opus-5@medium**, fable-5, glm-5p3,
deepseek-chat@none (cost_efficient floor)].

| Test | Remap |
|---|---|
| Auto first candidate | luna@high → **sonnet-5@medium** (sim-fail skipped unflagged) |
| Basic first candidate | luna@low → **glm-4-7-flash@none** |
| Premium first candidate | opus-5-5@medium → **opus-5@medium** |
| cost_efficient floor in Premium | sonnet-5-5@low → **deepseek-chat@none** (our floor) |
| flag-gated first candidate | `standard_stream_gpt_6_luna_high` + luna → **`simulated_failure_model_feature` + FeatureFlagFactory.basic on the workspace** (our ladder's only flag seam; the resolver's `featureFlags` arg alone doesn't ungate the model — availability comes from the workspace flag) |
| skip degraded | degrade sonnet-5 → **deepseek-chat@none** next |
| fallback report | degrade sonnet-5 → fallback **deepseek-chat**, didFallback true |
| every degraded stream | degrade sonnet-5 **and glm-4-7-flash** → `["auto","auto_fast"]` (keeps upstream's two-stream strength; no servable model leads two streams) |
| no fallback, unchanged resolution | degrade pool-non-leader **sonnet-4-6** → still sonnet-5, didFallback false |

Two upstream tests that PASSED VACUOUSLY (their luna fixtures aren't in our
catalog at all) were remapped to stay honest: "replacement is another stream"
and "degraded out of last-resort fallback" now use sonnet-5 (our real leader).
Tier-cap tests keep their pure-function fixtures (incl. CLAUDE_OPUS_4_8) —
servability is irrelevant there. **21 passed / 21.**

## 3. Webhook.ts (oracle: 15) — OURS' impl at THEIRS' path, ecosystem is THEIRS'

Diagnosis: HEAD carried OURS' 829-line webhook implementation placed at theirs'
path `lib/api/triggers/webhook.ts` (an earlier wave's seam port) while the whole
surrounding ecosystem on disk is THEIRS (rate_limits, webhook_signature,
webhook_presets, user_block, webhooks types, all resource modules) — ours' impl
imported three ours-only paths that don't exist (`lib/triggers/rate_limits`,
`lib/webhook_source_server`, metronome `isApiBlocked`) plus theirs'-renamed
params (`webhookSourceId`→`webhookSourceModelId`).

**Resolution: THEIRS' webhook.ts wholesale − 6 `statsDMetrics.increment` call
sites + the statsd import** (our dd-391 purge convention). All other imports
resolve against the merged tree (verified per-module). The whole `api/triggers/`
directory is now consistently theirs. **webhook.test.ts: 4 passed / 4.**

**Deliberate supersession (flagged for the packet owner):** ours' metronome
`isApiBlocked(owner.sId)` pre-gate is NOT ported — the absorbed credit stack
replaced ours' metronome user_block architecture wholesale (theirs' user_block
routes access control through `lib/api/credits/access_control.ts` and the
Redis rate-limiter verdicts); theirs' webhook flow enforces caps via
`checkProgrammaticUsageLimits` + `checkWebhookRequestForRateLimit` +
`notifyAdminsTriggerBlockedByProgrammaticCap`, and the merged
programmatic_usage/tracking keeps ours' credit-low-balance alert. If product
wants the old metronome semantics back, that is a feature decision, not an
absorb gap.

## 4. The 6 "unmerged" test files — all resolved

First corrected a T8P2 ledger assumption: all six DO diverge ours-vs-theirs
(the earlier "ours==theirs" quick check in T8P2's process was wrong for these).

| File | Resolution | Result |
|---|---|---|
| `lib/api/provider_credentials.test.ts` | **KEEP OURS** — the merged source implements ours' #399 BYOK overlay (platform key floor, stored-key override); theirs' suite asserts the pre-overlay semantics (BYOK = only stored keys) and would fail. Ours' staged-env tests cover the floor/override matrix. | 12/12 |
| `lib/connectors.test.ts` | **THEIRS** (source is theirs) + 1 env-adapted fixture: their "subdomain" test used the app host itself, which here == `getAppUrl()` → matched; switched to a real subdomain (`team.uday…`), preserving the startsWith intent. | 56/56 |
| `lib/api/assistant/email/email_trigger.test.ts` | **KEEP OURS** — the merged source is OURS' regions-based email_trigger.ts (`regionsConfig.getCurrentRegion()`); theirs' suite mocks cells (`getCurrentCell`) the source never reads. Revisit if the trigger is ever ported to cells. | 11/11 |
| `lib/api/assistant/generation.test.ts` | **THEIRS** (extension-guidance test, mark-read tool, skills-guidance deltas, FILES/ATTACHMENTS sections, Computer-always-active test) + re-added OURS' E4/#22 honest-wake assertion ("re-open files rather than reusing handles opened before the pause") into both Computer-available tests — the merged source emits it. | 23/23 |
| `lib/assistant.test.ts` | **THEIRS' 36 + ours' re-adds = 38.** Ours' #399 overlay test REPLACES theirs' "streams available but not non-BYOK providers" (the merged assistant.ts implements overlay semantics — comment + assertion inverted, title updated). Ours' two models_picker tests re-added (see below). Fixtures: `createMockModel` base = theirs' ungated GPT_5_6_LUNA spread kept; `createFireworksGlmModel` → our served Fireworks entry **glm-5p2** (the 5p3 id rides the z_ai rail — the host-gate map lookup must hit a real catalog key); "all providers when null" test uses that fixture. | 38/38 |
| `pod_manager/helpers.test.ts` | **THEIRS** (data-source-root widening test + imports) + OURS' three #415 self-heal tests re-added verbatim. | 11/11 |

**Source fix that the helpers merge forced:** the merged `helpers.ts` had lost
ours' #415 teaching-hint on the two not-found paths — restored
`Pod not found: ${podId}. ${POD_URI_HINT}` (both the fetch-miss and the
can't-read branches), matching ours' locked test.

**Source fix the assistant merge forced:** the merged `lib/assistant.ts` had
dropped OURS' models_picker grant while the (shared) suite tests it — restored
`includeAdvancedModelInPicker` in `checkModelSpecificAccessRules` (bypasses the
downgraded-plan check AND ORs into passesAdvancedModelCondition), scoped to
`availableIfOneOf?.plansWithAdvancedModels === true` (= ours' `isAdvancedModel`),
kept alongside theirs' new `creditPricedPlan` gate.

## 5. Remaining tsgo classes

- **outlook/rendering.ts (16): MISSING NPM DEPS — not installable under the
  ban.** Needs `cldr-core@^48.2.0` (windowsZones.json import), `date-fns@^4.1.0`
  (the `in:` option in ParseISOOptions/FormatOptions is v4), `@date-fns/tz@^1.5.0`
  (`tz()`), all present in theirs' package.json, absent in ours+node_modules
  (installed date-fns = 3.6.0). Also note the date-fns major bump risk for
  existing v3 consumers. **UNRESOLVED — dep owner must add + lock + install.**
- **tool_search_passthrough.test.ts (15): runtime 17/17 green; the 15 TYPE
  errors are an SDK-version gap** — ours pins `@anthropic-ai/sdk ^0.110.0`
  (installed 0.110.0), theirs uses `^0.131.0` (BetaMessageParam/output_config
  shapes behind `AnthropicMessageParam = MessageParam & Pick<BetaMessageParam,…>`).
  **UNRESOLVED — same dep-gap class; bump when installs are allowed.**
- **agent_resource.test.ts (28): RESOLVED at runtime — 100/100.** The 28 were
  the stale-oracle `agentModelId` class (fixed by agent.ts→theirs) plus two
  runtime finds: (a) `interactive_content/instructions.ts` + `instructions_v2.ts`
  were still OURS (base+brand-only) while theirs-shaped consumers
  (`frames.ts`) need theirs' `buildInteractiveContentInstructions` /
  `buildInteractiveContentAuthoringProseV2` → **both → theirs wholesale** (ours'
  only delta vs base was @dust→@uday import strings; theirs carries @uday
  already); (b) `global_agent_metadata.ts` (a T8 partial merge) had kept OURS'
  ANALYST audience "admins" — updated to theirs' "managers" + description
  (the audience machinery — readerRolesForAudience/globalAgentReaderRoles — was
  already merged in); (c) one search-document literal remapped to the servable
  factory default (deepseek-chat/none). `makeAgentConfiguration`'s pure
  gpt-5-mini fixture left as-is (inert, no validation path).

## 6. T8P2 leftovers closed

- **pod_tasks/tools/index.ts handler alignment: DONE.** The three write
  handlers (create_tasks / update_tasks / start_task_agent) now resolve the pod
  through **`getWritablePodContext`** (getPod + checkWritePermission — theirs'
  write-path shape, already exported by the merged pod_manager/helpers.ts);
  the list handler keeps plain `getPod` (theirs does the same). Ours'
  priority/dueAt handler bodies untouched. `source_utils.test.ts` 5/5.
- **summary.ts GPT_5_4_MINI: DECIDED — REMAPPED.** It was a DIRECT
  `runMultiActionsAgent` pin of openai/gpt-5.4-mini: unservable here (no OpenAI
  credential; not in SUPPORTED_MODEL_CONFIGS nor USED) — the exact 2026-10-13
  schedule-generation outage class. Answer to "does it ride LiteLLM?": **no —
  gpt-5.4-mini has no LiteLLM rail in this deployment's catalog.** Now pins
  bedrock/**glm-4-7-flash** (the small/fast servable lead, the like-for-like
  for a mini summarizer), with an in-file comment. Note it is a plain
  generation (no forced tool calls), so deepseek-chat would also serve if a
  stronger summarizer is ever wanted.

## Verification evidence (permitted runs, one file at a time)

| Suite | Result |
|---|---|
| lib/api/assistant/conversation.test.ts | 102/102 (was 5/102 at first run) |
| lib/model_tiers/enabled_models.test.ts | 21/21 (was 12/21) |
| lib/api/triggers/webhook.test.ts | 4/4 |
| lib/api/provider_credentials.test.ts | 12/12 |
| lib/connectors.test.ts | 56/56 (theirs' suite) |
| lib/api/assistant/email/email_trigger.test.ts | 11/11 |
| lib/assistant.test.ts | 38/38 (theirs' 36 + 2 ours) |
| lib/api/assistant/generation.test.ts | 23/23 |
| pod_manager/helpers.test.ts | 11/11 |
| lib/resources/agent_resource.test.ts | 100/100 |
| tool_search_passthrough.test.ts | 17/17 (runtime) |
| pod_tasks/source_utils.test.ts | 5/5 |
| lib/api/assistant/models.test.ts (regression re-run after factory remap) | 27/27 |

Brand check: `git diff | grep -i dust` → 0 hits. No migrations touched.
19 files modified + 2 deleted; nothing committed.

## UNRESOLVED (next pass)

1. **Dep gaps (installs banned here):** `cldr-core@^48.2.0`, `date-fns@^4.1.0`,
   `@date-fns/tz@^1.5.0` (outlook rendering — 16 tsgo); `@anthropic-ai/sdk`
   `^0.110.0 → ^0.131.0` (tool_search_passthrough types — 15 tsgo). Both need
   package.json + lockfile + install, then a tsgo pass.
2. **No tsgo run this pass** (ban) — the stale oracle's remaining ~700 errors
   outside my listed classes (components/*, analytics exports, agent_search,
   global_agents configurations) still need a fresh oracle; my agent.ts swap
   should clear a large share of the TS2305/TS2724 population.
3. **Factory remap is global:** AgentConfigurationFactory now defaults to
   deepseek/deepseek-chat — other DB-backed suites asserting default-model
   literals may need the same literal remap (the three biggest consumers are
   green; a full-shard run will find the rest).
4. **webhook.ts metronome supersession** (§3) — product sign-off if the old
   isApiBlocked semantics are wanted on top of the absorbed credit stack.
5. **email_trigger / provider_credentials kept OURS** (§4) — if a later wave
   ports email_trigger to cells or reverts the #399 overlay, revisit both.
