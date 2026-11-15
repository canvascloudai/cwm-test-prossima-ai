# UA-T7 (#450) — BILLING packet resolution notes

Branch `ws-4/upstream-absorb`. Upstream = `a23e5bef54` (T3 rebrand transform of
dust-tt/dust @ 851fba0b73 — already rebranded, no dust bytes). Base = `64ceec08`
(an UPSTREAM commit, 2026-07-28 — the point our fork last absorbed). "Ours" =
our fork's tree (rebrand + Razorpay wallet + free-access coupons + workspace
tiers + statsd/tracer purge + OpenSearch client migration).

**Operator decision Q3 (binding) honored:** measurement layer (consumption
ledger, per-call cost reconciliation, credit-spend counters/checkpoints) =
ADOPTED; entitlement features (plan-limit overrides, seat/pool Metronome
reads, group budgets, model-tier gating) = present in code but INERT in this
deployment (no Metronome customer is provisioned; every Metronome read in the
adopted code guards on `metronomeCustomerId && metronomeContractId` and
degrades to empty — verified in members_usage fetchSeatDataForMembersTable /
fetchSeatBalancesForMembersTable). Funding source stays OUR Razorpay prepaid
wallet: the chat-usage debit in credit_cost.ts was preserved and upgraded to
delta-based recording (see below). No new feature flags were required to keep
entitlements OFF because the entitlement reads key off Metronome contract
presence, which this deployment never provisions; where upstream added real
flags (`fixed_window_fair_use`, `disable_fair_use_awu_limit`) they already
exist in `front/types/shared/feature_flags.ts` with upstream defaults.

## Per-file decisions

| File | Decision |
|---|---|
| `front/types/coupon.ts` | KEEP OURS + one upstream nit: `CouponDiscountTypeSchema` de-exported (upstream #29850 sweep; 0 external users). Our `free_access` coupon type is fork-only (post-base) — upstream never had it; nothing of theirs missing. |
| `front-api/routes/create-new-workspace.ts` | KEEP OURS (workspace-count tier cap, operator decision 2026-09-10) + adopt upstream's error-type change `invalid_request_error`→`user_not_found` on the 401. Our cap keeps its own `plan_limit_error` type (upstream's `user_already_has_workspace` names a different condition). |
| `front/lib/credits/{free,payg,committed}.ts` | KEEP OURS. Upstream's only delta was the statsd API migration (`getStatsDClient`→`statsDMetrics`) — moot here, our fork PURGED statsd server-side (refs #391) and `front/lib/utils/statsd.ts` does not exist. Applied only the `DeleteCreditError` de-export in committed.ts (0 external users). |
| `front/lib/plans/plan_codes.ts` | Hybrid. Adopted: removal of legacy pro codes (`PRO_PLAN_LARGE_FILES_10SPACES`, `PRO_PLAN_PLUS_SEAT_29`), `ENT_PLAN_FAKE_CODE`, `isCreditPricedBusinessPlan` (isFreePlan now uses `isBusinessPlanPrefix`); ADDED `CREDIT_PRICED_ENTERPRISE_PILOT_PLAN_CODE` and `isCreditBasedPlan` — REQUIRED, already-merged files (switch_contract_templates, credit_priced_plans, remote_servers, HomepageAnnouncement, default_remote_mcp_server_in_memory_resource) import them and the placeholder didn't export them. Kept ours: `PRO_PLAN_120/30_CODE`, `isBackendPaidGrantPlanCode`, `FREE_BYOK_TRANSITIONING_PLAN_CODE` + `isByokTransitioningPlan` (still used by models.ts / provider_credentials.ts / pro_plans.ts — noted in-file). Upstream's `isUpgraded` doc change adopted. |
| `front/lib/plans/pro_plans.ts` | KEEP OURS + removed all five `trialPeriodDays` literals — MANDATORY: merged `PlanModel` no longer declares the field (column dropped by upstream's `20260917120000_drop_trialing_and_trial_period_days.sql`, already in our tree). Upstream's 20 000/week "fair use" cap on legacy Pro NOT adopted (entitlement semantics change on a live plan; kept -1/lifetime — UNRESOLVED-1). Our PRO_PLAN_120/PRO_PLAN_30 data blocks kept. |
| `front/components/pages/onboarding/{TrialPage,TrialEndedPage}.tsx` | TAKE THEIRS (i18n Trans/t` adoption, kill-switch removal, PaidPlanTier import-type move) + our `@app/components/UdayBrand` logo overlay (our sparkle package does not export `UdayLogo*` from root — upstream's T3 import `@uday-tt/sparkle` would not resolve). NOTE: upstream did NOT delete these files; the free-trial REMOVAL lives in the plan/subscription layer, not here. |
| `front/types/user.ts` | Hybrid, additive-only for upstream symbols: added `ASSIGNABLE_ROLES`/`AssignableRoleType`/`isAssignableRoleType`/`AssignableRoleSchema`, `lowestRole`/`highestRole`/`isMorePrivilegedRole`, `locale: SupportedLocale` on LightWorkspaceType, `areConversationExternalNotificationsEnabled`, `getInactiveAgentArchivalThresholdDays`, `MAX_USER_PRONOUNS_LENGTH` + `pronouns` in UserSchema, `whiteListedProviders` retyped to `WhitelistableModelMakerIdType[]` (all imported by already-merged files). KEPT ours: the `builder` role + `isBuilder`/`isOnlyBuilder`/`isOnlyAdmin` (8/16 files still reference them — upstream's builder-removal sweep is INCOMPLETE in this tree; noted in-file), `resolveDefaultAgentId` old signature with `hasPodDefaultAgentFeature` (our callers pass it), `stripeCustomerId?` field, `WorkOSOrganizationType` import from `@uday-tt/client` (our SDK exports it). `ANONYMOUS_USER_IMAGE_URL` removed (0 refs). |
| `front/lib/iam/workspaces.ts` | TAKE THEIRS (withTransaction rework: workspace+groups+spaces in one txn, WorkOS org creation moved OUT of the txn with scrub-on-failure via `launchImmediateWorkspaceScrubWorkflow`, refreshedWorkspace flow, `locale` param, activation-scheduler start call removed — upstream moved it to the poke activation_management plugin) + RE-APPLIED our two fork blocks: default plan seeding in `createWorkspace` (dev→FREE_BYOK, prod→FREE_UPGRADED — load-bearing, no payment provider at signup) and `FeatureFlagResource.enable(refreshedWorkspace, "prepaid_packs_razorpay")` (flag exists in feature_flags.ts:488; global default OFF, new workspaces ON). |
| `front/lib/metronome/seats.test.ts` | TAKE THEIRS wholesale. Our fork had fixed the same time-bomb differently (always-future `startingAt`); upstream's fix (fake timers pinned at 2026-06-01 + afterEach restore) is compatible and their file also tests the evolved `computeSeatCreditTransfers` (userId rename, overdrawn/zero-balance carrying) that merged `seats.ts` implements (verified `SeatCreditTransfer.userId` in HEAD's seats.ts). |
| `front/lib/api/assistant/observability/credit_usage.ts` | TAKE THEIRS (measurement: `cost.full_awu`→`cost.billable_awu`, per-model breakdown dimension, agent rows without resolved names dropped, de-exports) + our OpenSearch overlay (import `opensearchtypes as estypes` from `@opensearch-project/opensearch`; `AggregationsMultiBucketAggregateBase`→`AggregationsMultiBucketAggregate`; `AggregationsSumAggregate`→`AggregationsValueAggregate`). |
| `front/lib/api/assistant/observability/{agent_credits,user_credits}.ts` | DELETED both — upstream consolidated them into credit_usage.ts; zero importers remain in the tree (grep-verified). This is the "take their removals" leg. |
| `front/lib/api/assistant/observability/utils.ts` (seam, not in list) | Additive port of upstream's needs: `MODEL_ID_FIELD` export, `modelIds` filter in `buildAgentAnalyticsBaseQuery`/`buildCreditsScopeQuery`, and the scope-semantics flip — status filter (`AGENT_MESSAGE_STATUSES_TO_TRACK`) DROPPED because sums now read `cost.billable_awu` which already encodes billed-per-execution (upstream comment adopted verbatim; import removed). |
| `front/lib/api/assistant/credit_cost.ts` | TAKE THEIRS (measurement core: `buildAgentMessageBillingPlan`, legacy run-usage-type repair via `setUsageTypeForRunsIfMissing`, DELTA-based counter recording with `previousCostCredits`, fair-use micro-credit windows + PostHog cap-crossing event, per-user/per-API-key/programmatic/group spend-cap counters, `auth.keyForUsageAttribution()` for the API-key cap) + OUR WALLET DEBIT PRESERVED AND UPGRADED: `debitChatUsageCredits` now fires on `recordedCostDelta` (total − previous) instead of the running total, so repeated finalizes (retries, tool-confirmation resumes) can no longer double-charge the Razorpay wallet; still skips programmatic messages (those debit via trackProgrammaticCost in the usage_queue). |
| `front/lib/utils/rate_limiter.ts` (seam, not in list) | TAKE THEIRS wholesale + statsd strip. REQUIRED: our resolved file predated upstream's fixed-window/weighted-read additions, and 20 already-merged importers use `addFixedWindowCount`/`getFixedWindowCount`/`getWeightedRateLimiterUsage`/`getRateLimiterCounts`/`getRateLimiterTimestamps`/`FixedWindowBounds`; merged academy chat route passes `onStoreError: "deny"` to `rateLimiter` (signature adopted). The strip removed `emitRunUsageMetrics`-style statements; orphaned `if` blocks cleaned by hand. |
| `front/lib/resources/run_resource.ts` (seam, not in list) | TAKE THEIRS wholesale + statsd strip (the `emitRunUsageMetrics` helper removed with its two call sites, noted in-file). REQUIRED by T5B: merged `run_lifecycle.ts:43` calls `RunResource.makeNewWithPendingUsage`; credit_cost needs `setRunKeyForUdayRunIds`/`listByUdayRunIds`/`listRunUsagesForRuns`/`setUsageTypeForRunsIfMissing`; our old file had NONE of the pending-usage/finalize machinery. Our fork's delta on this file was only the uday-rename + statsd purge, both subsumed. |
| `front/lib/resources/agent_mcp_action_resource.ts` (seam, not in list) | Additive: added upstream's `get toolName()` getter (billing-correct source: `toolConfiguration.originalName` with functionCallName fallback — sandbox child actions share the parent's functionCallName). Required by adopted credit_cost.ts (`action.toolName`). |
| `front/lib/plans/stripe.ts` | TAKE THEIRS (free-trial machinery deletion — `extendStripeSubscriptionTrial`, `skipSubscriptionFreeTrial`, phone-trial gate on `plan.trialPeriodDays`; `maybeCancelInactiveTrials` support; de-exports; pack-primitive evolution in `makeCreditPurchaseOneOffInvoiceForCustomer`/`makeInvoice`) + RE-APPLIED our four fork changes: (1) `STRIPE_CREDIT_PURCHASE_PRICE_ID` env override in `getCreditPurchasePriceId` (deployment's own Stripe account; placeholder-guarded), (2) `createEmbeddedCardSetupCheckoutSession` (prepaid-pack card setup), (3) `extraMetadata` param on `makeCreditPurchaseOneOffInvoiceForCustomer` (prepaid-pack webhook routing), (4) the yearly-migration refund block (`YEARLY_MIGRATION_REFUND_METADATA_KEY`, `markSubscriptionForMigrationRefund`, `refundYearlyMigrationProration`, `reverseMigrationBalanceCredit`) — upstream deleted it but OUR webhook_handler's subscription.deleted path still calls it; re-inserted before `getCustomerId` with its doc comment re-attached. Cross-check: all 45 symbols the tree imports from plans/stripe resolve. |
| `front/lib/resources/workspace_resource.ts` | TAKE THEIRS wholesale (makers-typed whiteListedProviders, `programmaticCreditState` dropped — the merged workspace MODEL already dropped the column, so ours was type-broken; `defineCachedResourceStore` with cache-version migration; plan-limit-override storage wired — poke temporal/admin/scripts/api files already call `fetchPlanLimitOverride(s)`/`deleteAllPlanLimitOverridesForWorkspace`). Our `updateStripeCustomerId` helper dropped: the model column stays and remains reachable via instance attributes; 0 callers. |
| `front/lib/api/assistant/models.ts` (seam) | Simplified per task instruction: `getWhitelistedProviders` main path now reads `owner.whiteListedProviders ?? WHITELISTABLE_MODEL_MAKER_IDS` directly (identity — the field is makers-typed end-to-end now); `getMakersForProviders` kept only for the BYOK branches that reason about provider ids; stale "placeholder catches up in T8" comment replaced. |
| `front/lib/resources/subscription_resource.ts` | TAKE THEIRS (trialing column refs all dropped — column is gone; plan-limit overrides applied in `determinePlanFromSubscription` + subscribe guard via `countActiveSeatsForWorkspace`; `maybeCancelInactiveTrials`/`checkWorkspaceActivity`/`markAsActive` deleted; `pokeUpgradeWorkspaceToPlan`→Result + `pokeChangePlan` added; `internalFetchWorkspacesWithFreeEndedSubscriptions` gains {limit}+ASC order) + RE-APPLIED our three fork blocks: `fetchWorkspacesWithEndedBackendSubscriptions` free/paid partitioning (with {limit} threaded), `internalFetchWorkspacesWithUpgradedEndedSubscriptions`, `internalGrantOrExtendBackendPlan` (stacking rules intact), and the `PRO_PLAN_120_CODE` exception in the poke plan-upgrade guard. |
| `front/components/pages/workspace/subscription/SubscriptionPage.tsx` | TAKE THEIRS (AdminPageContainer/AdminSectionAnchor + lingui rewrite, CancelSubscriptionDialog via useCancelWorkspaceSubscription hooks, EstimatedBillingMessage, metronome checkout split; our trial dialogs Skip/CancelFreeTrial + CancelMigrationDialog dropped — they read the deleted `subscription.trialing`) + RE-APPLIED our two fork sections verbatim: `RedeemAccessCodeSection` (free-access coupon redeem, `useRedeemAccessCoupon` from swr/workspaces) and `<CreditPacksSection />` (Razorpay prepaid packs UI), both rendered inside the "Your plan" section right after the plan chip row. |
| `front/components/pages/onboarding/CheckoutPage.tsx` | TAKE THEIRS (i18n msg/plural, useDocumentScrollMode/useFormatErrorDescription/useIsMobile hooks, zodResolver schema factory) + our `UdayBrand` logo import overlay. Our Razorpay link UX does NOT live here (it's in ChoosePlanPage + CreditPacksSection, both outside this packet and untouched) — this page is the Stripe embedded checkout; upstream's surrounding changes adopted cleanly. T3 had already carried our `ashish@prossimatech.com` support emails into theirs. |
| `front/lib/api/stripe/webhook_handler.ts` | TAKE THEIRS structure (all trial paths gone — including the `maybeCancelInactiveTrials` call our placeholder still made, which no longer exists on the resolved subscription_resource; oxlint-disable comment convention matches the 61-file merged majority) + statsd strip + RE-APPLIED our fork's prepaid-pack routing in `invoice.paid`: `invoice.metadata?.credit_pack` → `grantCreditPackForPayment` (provider-agnostic pack-grant: replay guard → wallet start → tier grant) else legacy `startCreditFromPaidInvoice`. The Razorpay webhook itself is separate (`front-api/routes/razorpay/webhook.ts` + `lib/api/razorpay/webhook_handler`) and untouched. |
| `front/lib/auth.ts` | TAKE THEIRS wholesale (adds `keyForUsageAttribution()` + `withAttributionKey`, `internalAdminForWorkspace` `{transaction}` option — both required by merged iam/workspaces + credit_cost; permissions/global-group plumbing) + two overlays: internal-email regexp pointed at `@prossimatech.com` (theirs had the T3-mangled `@Uday.tt`) and the tracer purge (`@app/logger/tracer` does not exist in our tree — import, `tracer.setUser` block, and the `tracer.trace("fromSession")` wrapper removed with the body de-indented; brace-balance verified). |
| `front/lib/api/credits/members_usage.ts` | TAKE THEIRS wholesale (consumption-ledger measurement: `searchConsumptionAnalytics` reads, per-user/per-API-key/programmatic consumed-credit fetchers + ES↔Metronome reconciliation + counter resyncs, members-table comparator/sort, effective spend caps) + our OpenSearch overlay (import + aggregate type renames — identical mechanical transform to our old delta; our only pre-existing delta was exactly that overlay, so nothing else of ours was lost). Q3 wallet re-point: the Metronome pool/seat reads in this file guard on contract presence and degrade to empty in this deployment; the WALLET remains the funding source at debit time (credit_cost). UNRESOLVED-2 records the optional per-member wallet-balance display follow-up. |
| `front/lib/api/elasticsearch.ts` (seam, not in list) | Additive port, our OpenSearch client core untouched: added `CONSUMPTION_ANALYTICS_ALIAS_NAME`, `SKILL_SEARCH_ALIAS_NAME`, `AGENT_SEARCH_ALIAS_NAME` (imported by the merged consumption store/scripts and skill/agent search modules), `searchConsumptionAnalytics` (adapted to our flat `SearchParams`→nested-body `esSearch`; SearchParams extended with `allow_partial_search_results`/`track_total_hits`/`_source`), and the unconditional `_source: { excludes: ["tokens"] }` from upstream. Upstream's `INDEX_REGISTRY` NOT ported (0 consumers in our tree). |
| `front-api/routes/create-new-workspace.ts` | (above) |
| `front/types/user.ts` | (above) |

## Measurement vs entitlement split — how it landed

- Measurement (adopted): consumption index + `billable_awu` semantics, credit_cost
  billing plan + delta counters, run pending-usage/finalize machinery,
  rate-limiter fixed/weighted windows, observability credit_usage
  consolidation, members_usage ES reads, auth usage-attribution key.
- Entitlement (in code, inert/OFF): Metronome seat/pool balance reads and
  seat-credit transfers (guarded on contract presence — never provisioned
  here), plan-limit overrides (poke-only surface; only active if an operator
  inserts override rows), `fixed_window_fair_use` (flag default OFF in
  feature_flags.ts), legacy-Pro 20k/week fair-use cap (NOT adopted).
- Razorpay wallet (ours, kept): `debitChatUsageCredits` in credit_cost
  (delta-based now), pack_grant module + CreditPacksSection +
  prepaid_packs_razorpay flag enable for new workspaces, free-access coupons,
  backend-plan grant/extend + non-destructive lapse sweep,
  razorpay webhook (untouched).

## Cross-references verified

- T5B dependency: `run_lifecycle.ts:43` → `RunResource.makeNewWithPendingUsage`
  — present after the run_resource port (our placeholder file lacked it; the
  file was NOT a placeholder but its resolution predated the needed methods).
- T6A dependency: workspace_resource no longer reads `programmaticCreditState`
  (column gone); the only remaining references are comments in
  types/credits.ts + programmatic_usage_limit.ts (the TYPE survives for the
  Redis-counter state — coherent).
- All 45 tree-imported symbols from plans/stripe resolve; all 21 from
  members_usage resolve; all from workspace_resource/subscription_resource/
  auth/api-elasticsearch resolve (symbol-level sweeps, python, in-session).
- No dust bytes in any touched file (grep -ic dust = 0 across all 26 modified
  + 2 deleted).
- front/migrations untouched.

## UNRESOLVED / follow-ups

1. **Legacy-Pro fair-use cap (upstream 20 000 AWU/week on PRO_PLAN_SEAT_29)**
   not adopted — it would impose a new cap on this deployment's live $30 tier
   (entitlement semantics). Revisit if the legacy-Pro→Business migration ever
   becomes relevant here. pro_plans.ts keeps -1/lifetime.
2. **Per-member wallet balance display**: members_usage's seat/pool columns
   read Metronome (inert here). If product wants per-member RAZORPAY wallet
   balance in the members table, a wallet-read variant of
   fetchSeatDataForMembersTable is the seam.
3. **billable_awu indexing producer**: `front/temporal/analytics_queue/activities/agent_analytics.ts`
   (outside this packet) still writes `cost` WITHOUT `billable_awu` while the
   merged analytics TYPE requires it and every adopted consumer sums
   `cost.billable_awu`. It must adopt upstream's
   `billable_awu: isBillable ? llmAwu + toolAwu : (row.costCredits ?? 0)`
   line (plus the `isBillable` computation) or credit dashboards read 0 for
   new docs. A backfill script (`backfill_billable_awu_from_db_for_failed_messages.ts`)
   already exists in-tree for the failed-message subset.
4. **builder-role sweep**: upstream removed the "builder" role; our tree still
   has 8 isBuilder / 16 "builder"-string users. types/user.ts keeps the role
   (in-file note) until that sweep is scheduled.
5. **Workspace cache version**: workspace_resource now uses the
   cached_resource_store with WORKSPACE_CACHE_KEY_VERSION 4 + migration from
   key v3 (the pre-absorb cache wrote `workspace:v3:<wId>`-shaped keys via
   cacheWithRedis — the migration's `readFrom: "new"` + copyToOtherKey assumes
   upstream's v3 key shape `v3:<wId>`; our old keys carry the
   `workspace:` prefix so the first read after deploy is a cold miss —
   acceptable, noted for deploy observation).
6. **statsd-shaped seams**: rate_limiter/run_resource/webhook_handler carry
   the upstream logic with statsd emissions stripped (our #391 purge). If
   statsd ever returns, re-port from a23e5bef54.

## Verification method (per task rules: reading-only)

No tsgo/vitest/npm/sparkle builds were run (host OOM history). Evidence is
grep/python symbol-level cross-checking of every import surface touched,
brace-balance checks after scripted edits, and blob-level diffs against base
and upstream to enumerate each side's delta before merging. Post-merge
typecheck + affected suites (members_usage, credit_cost, seats, rate_limiter,
workspace_resource tests) should run on a beefier host before PR.
