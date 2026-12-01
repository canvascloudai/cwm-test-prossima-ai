# Upstream absorb merge — conflict resolution log

## SECOND MERGE (2026-11-30, in progress): main's 129 commits — the union rule

This file now records TWO merges. The first (below) absorbed upstream
@ 851fba0b73. The **current open merge** brings `origin/main`'s 129 commits
since divergence `23725b44eb` — including the **live UI redesign**
(stage-1b shell: NavigationRail / panel / six sections; stage 2: home-emptiness)
and the WhatsApp + cost-dashboard clusters — into this branch.

**UNION RULE for the second merge (binds every resolution below the line):**

> Resolve STRUCTURE toward `theirs` (`main` = the live product, deployed from
> `df650eb742`). Re-apply `ours`' lingui wiring onto it: wrap main's literal
> labels in the absorb side's own `t`…`` / `useLingui` idiom, copying the
> import/wrapper shapes from already-lingui'd absorb files. Upstream FEATURE
> hunks (non-i18n) that main's redesign supersedes → resolve to main + log the
> supersession here. Upstream features main never had → take-ours placeholder +
> a RESOLUTION-LOG entry (the program's established pattern).

Judgment sets: UD (absorb-modified, main-deleted) → `git rm` when the deletion
is deliberate (verified against the stage-2 change report — e.g. the
agent_browser cluster, removed as proven orphans). DU (absorb-deleted,
main-modified, still rendered on home) → restore main's version. AA
(added by both) → union both suites. All logged per file below.

---

# FIRST MERGE (2026-11-28, resolved): upstream @ 851fba0b73

Merge of archive/ua-transform (upstream @ 851fba0b73 = dust-tt/dust 2026-10-16,
rebrand-scripted + biome-formatted) into ws-4/upstream-absorb via graft at base
64ceec08. 1,884 conflicts:

- 1,274 resolved MECHANICALLY (byte-equality oracle: ours == script(base) byte-exact
  => our side carried zero unique content => take theirs / rm). Provable; evidence
  in .scratch/upstream-absorb/t5-t8/.
- 610 resolved as TAKE-OURS PLACEHOLDER (below) — each re-resolved per packet in
  follow-up commits; nothing here is final until the operator reviews line by line.

Packets (assignment from the UA-T2 divergence classification areas):

## MANUAL-EXCEPTIONS — 39 files

```
UD	extension/shared/tools/takeScreenshotOrAttachFileTool.ts
UD	front/components/shared/skills/SkillsContext.tsx
UD	front/lib/api/assistant/configuration/views.ts
UD	front/lib/api/projects/default_agent.ts
UU	cli/uday-cli/src/ui/commands/Auth.tsx
UU	cli/uday-cli/src/ui/commands/Chat.tsx
UU	cli/uday-cli/src/ui/commands/NonInteractiveChat.tsx
UU	cli/uday-cli/src/ui/commands/SkillInit.tsx
UU	core/src/oauth/providers/salesforce.rs
UU	extension/ui/components/conversation/ConversationContainer.tsx
UU	extension/ui/pages/LoginPage.tsx
UU	extension/ui/pages/SubscribePage.tsx
UU	front/components/agent_builder/capabilities/shared/UdayAppSection.tsx
UU	front/components/agent_builder/triggers/webhook/WebhookEditionFilters.tsx
UU	front/components/assistant/conversation/AgentInputBar.tsx
UU	front/components/assistant/conversation/input_bar/InputBarButtons.tsx
UU	front/components/editor/input_bar/useHandleMentions.tsx
UU	front/components/pod/conversation/PodConversationsTab.tsx
UU	front/components/spaces/mcp/RequestActionsModal.tsx
UU	front/components/workspace/settings/WorkspaceDefaultAgentPicker.tsx
UU	front/lib/api/assistant/email/email_trigger.ts
UU	front/lib/api/email.ts
UU	front/lib/api/poke/plugins/data_sources/notion_url_sync.ts
UU	front/lib/client/BrowserMCPTransport.ts
UU	front/lib/development.ts
UU	front/lib/models/agent/actions/remote_mcp_server.ts
UU	front/lib/notifications/email-templates/_layout.tsx
UU	front/lib/resources/app_resource.ts
UU	front/lib/resources/skill/code_defined/global/activation.ts
UU	front/lib/resources/skill/code_defined/global/pptx.ts
UU	front/mailing/20230421-api_users.ts
UU	front/scripts/move_company_space_to_restricted.ts
UU	front/types/assistant/agent.ts
UU	front/types/shared/utils/markdown.ts
UU	marketing/components/home/content/Product/PlatformIntroSection.tsx
UU	marketing/components/home/menu/config.ts
UU	marketing/pages/home/support.tsx
UU	sparkle/src/components/Spinner.tsx
UU	sparkle/src/lib/avatar/utils.ts
```

## T1R3-RESIDUE — 121 files

```
AA	cli/uday-sandbox/pod/index.test.ts
AA	cli/uday-sandbox/pod/index.ts
UD	firebase-functions/slack-webhook-router/README.md
UD	firebase-functions/slack-webhook-router/src/config.ts
UD	front-api/routes/w/[wId]/analytics/overview.ts
UD	front/components/pod/settings/PodSettingsTab.tsx
UD	front/lib/api/assistant/conversation/branches.test.ts
UD	front/lib/api/assistant/conversation/branches.ts
UD	front/lib/api/poke/plugins/spaces/send_activation_nudge.ts
UD	front/lib/api/viz/validate_frame_pod_functions.ts
UD	front/lib/resources/skill/code_defined/global/pod_functions.ts
UD	front/tests/takeaway-evals/test-suites/action-items.ts
UU	.github/configs/europe-west1/.env.edge
UU	.github/configs/europe-west1/.env.prod
UU	.github/configs/us-central1/.env.edge
UU	.github/configs/us-central1/.env.prod
UU	cli/uday-cli/README.md
UU	cli/uday-cli/src/ui/Help.tsx
UU	cli/uday-sandbox/functions-runner/bun.lock
UU	cli/uday-sandbox/functions-runner/db/common.ts
UU	cli/uday-sandbox/functions-runner/db/query.ts
UU	cli/uday-sandbox/functions-runner/package.json
UU	cli/uday-sandbox/pod/bun.lock
UU	cli/uday-sandbox/pod/package.json
UU	cli/uday-sandbox/src/commands/db/list.rs
UU	cli/uday-sandbox/src/commands/function/mod.rs
UU	connectors/src/connectors/slack/lib/workspace_limits.ts
UU	connectors/teams-app-package/manifest.json
UU	core/bin/elasticsearch/backfill_index.rs
UU	core/bin/elasticsearch/create_index.rs
UU	core/bin/elasticsearch/export_nodes.rs
UU	core/bin/migrations/20241203_fix_created_dsdocs.rs
UU	core/bin/migrations/20250701_backfill_tables_gcs_files.rs
UU	core/bin/qdrant/create_collection.rs
UU	core/bin/qdrant/migrate_embedder.rs
UU	core/bin/qdrant/migrator.rs
UU	core/bin/qdrant/qdrant_reshard.rs
UU	core/bin/qdrant/qdrant_shard_rebalance_suggestions.rs
UU	core/bin/qdrant/shard_key_breakdown.rs
UU	core/bin/qdrant/test/fill_random_points.rs
UU	core/src/blocks/curl.rs
UU	core/src/data_sources/data_source.rs
UU	core/src/oauth/tests/functional_connections.rs
UU	core/src/oauth/tests/functional_credentials.rs
UU	extension/.env.production
UU	extension/platforms/chrome/manifests/manifest.production.json
UU	extension/platforms/chrome/manifests/manifest.release.json
UU	extension/platforms/firefox/manifests/manifest.production.json
UU	extension/platforms/firefox/manifests/manifest.release.json
UU	firebase-functions/webhook-router/README.md
UU	firebase-functions/webhook-router/src/config.ts
UU	front-api/public/swagger.json
UU	front-api/routes/poke/templates/pull.test.ts
UU	front-api/routes/subtle1.test.ts
UU	front-api/routes/v1/w/[wId]/assistant/agent_configurations/[sId]/index.test.ts
UU	front-api/routes/v1/w/[wId]/assistant/conversations/[cId]/mentions/suggestions.test.ts
UU	front-api/routes/v1/w/[wId]/assistant/mentions/suggestions.test.ts
UU	front-api/routes/v1/w/[wId]/triggers/hooks/[webhookSourceId]/[webhookSourceUrlSecret]/index.test.ts
UU	front-api/routes/v1/w/[wId]/triggers/hooks/[webhookSourceId]/[webhookSourceUrlSecret]/index.ts
UU	front-api/routes/w/[wId]/assistant/conversations/[cId]/messages/index.ts
UU	front-api/routes/w/[wId]/assistant/mentions/index.test.ts
UU	front-api/routes/w/[wId]/data_sources/[dsId]/managed/notion/webhook_config.ts
UU	front-api/routes/w/[wId]/files/[fileId]/index.test.ts
UU	front-api/routes/w/[wId]/files/index.test.ts
UU	front-api/routes/w/[wId]/index.ts
UU	front-api/routes/w/[wId]/mcp/index.ts
UU	front-api/routes/w/[wId]/services/transcribe/index.ts
UU	front-api/routes/w/[wId]/spaces/[spaceId]/apps/[aId]/datasets/[name]/index.ts
UU	front-api/routes/w/[wId]/spaces/[spaceId]/apps/[aId]/datasets/index.ts
UU	front-api/routes/w/[wId]/spaces/[spaceId]/apps/[aId]/runs/index.ts
UU	front-api/routes/w/[wId]/spaces/[spaceId]/mcp_views/index.ts
UU	front-api/routes/w/[wId]/spaces/[spaceId]/project_metadata.ts
UU	front-api/routes/w/[wId]/spaces/[spaceId]/project_tasks/index.ts
UU	front-api/routes/workos/[action].ts
UU	front-api/swagger.json
UU	front/components/file_explorer/MarkdownFilePreview.test.tsx
UU	front/components/members/Roles.ts
UU	front/components/pages/share/SharedFramePage.tsx
UU	front/lib/api/actions/servers/common/viz/instructions.ts
UU	front/lib/api/actions/servers/interactive_content/instructions.ts
UU	front/lib/api/actions/servers/interactive_content/instructions_v2.ts
UU	front/lib/api/assistant/conversation.test.ts
UU	front/lib/api/assistant/conversation/mention_suggestions.test.ts
UU	front/lib/api/bundler/bundle_module.test.ts
UU	front/lib/api/poke/mcp_diagnostics.test.ts
UU	front/lib/api/poke/plugins/data_sources/slack_whitelist_bot.ts
UU	front/lib/api/sandbox/image/pod_package.test.ts
UU	front/lib/api/sandbox/image/pod_package.ts
UU	front/lib/api/viz/publish_frame.test.ts
UU	front/mailing/20240308-weekly-update.ts
UU	front/migrations/20251120_email_sunset_reasoning_tool.ts
UU	front/tests/utils/UserFactory.ts
UU	front/types/assistant/avatar.ts
UU	knip.ts
UU	marketing/components/home/content/Industry/IndustryTemplate.tsx
UU	marketing/components/home/content/Solutions/CustomerStoriesSection.tsx
UU	marketing/components/home/content/Solutions/configs/dataConfig.tsx
UU	marketing/components/home/content/Solutions/configs/engineeringConfig.tsx
UU	marketing/components/home/content/Solutions/configs/itConfig.tsx
UU	marketing/components/home/content/Solutions/configs/knowledgeConfig.tsx
UU	marketing/components/home/content/Solutions/configs/legalConfig.tsx
UU	marketing/components/home/content/Solutions/configs/marketingConfig.tsx
UU	marketing/components/home/content/Solutions/configs/peopleConfig.tsx
UU	marketing/components/home/content/Solutions/configs/productivityConfig.tsx
UU	marketing/components/home/content/Solutions/configs/salesConfig.tsx
UU	marketing/components/home/content/Solutions/configs/supportConfig.tsx
UU	marketing/components/home/content/shared/team.ts
UU	marketing/next.config.js
UU	marketing/pages/home/index.tsx
UU	marketing/pages/home/slack/slack-integration.tsx
UU	preview-proxy/README.md
UU	preview-proxy/src/index.js
UU	preview-proxy/wrangler.toml
UU	prodbox/init.sh
UU	sparkle/src/stories/MessageCard.stories.tsx
UU	viz/app/components/VisualizationWrapper.tsx
UU	viz/next.config.mjs
UU	x/henry/uday-hive/src/lib/environment.ts
UU	x/henry/uday-hive/src/lib/ports.ts
UU	x/henry/uday-hive/src/lib/scripts.ts
UU	x/henry/uday-hive/tests/lib/paths.test.ts
```

## T5-models [area=bedrock-litellm-deepseek; getFastestWhitelistedModel servability fix] — 1 files

```
UU	front/lib/api/assistant/configuration/triggers/cron_timezone.ts
```

## T5-models [area=bedrock-litellm-deepseek; non-fatal title generation (no managed fast model)] — 1 files

```
UU	front/lib/api/assistant/conversation/title.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=104] — 1 files

```
UU	front/lib/api/provider_credentials.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=108] — 1 files

```
UD	front/components/agent_builder/instructions/ModelSelectionSubmenu.tsx
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=10] — 1 files

```
UD	front/components/assistant/conversation/input_bar/ModelPickerMoreModels.tsx
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=112] — 1 files

```
UD	front/lib/api/assistant/token_pricing/tiers.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=11] — 1 files

```
UD	front/components/agent_builder/instructions/utils.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=1257] — 1 files

```
UU	front/types/assistant/models/anthropic.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=136] — 1 files

```
UU	front/lib/model_constructors/stream/index.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=14] — 1 files

```
UU	front/types/assistant/models/types.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=151] — 1 files

```
UU	front/lib/llms/stream/index.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=152] — 1 files

```
UU	front/types/assistant/models/models.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=154] — 2 files

```
UD	marketing/lib/api/assistant/token_pricing.ts
UU	front/lib/api/assistant/token_pricing/global.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=17] — 1 files

```
UU	front/types/assistant/models/mistral.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=182] — 1 files

```
UU	front/types/assistant/models/openai.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=195] — 1 files

```
UD	marketing/types/assistant/models/models.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=198] — 1 files

```
UU	front/lib/model_constructors/test/endpoints/setups.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=223] — 1 files

```
UD	front/lib/api/assistant/token_pricing/static_model_reasoning_efforts.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=237] — 1 files

```
UU	front/types/assistant/models/xai.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=251] — 1 files

```
UU	front/types/assistant/models/google_ai_studio.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=25] — 1 files

```
UU	front/types/assistant/models/auto.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=26] — 1 files

```
UU	front/lib/tokenization.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=28] — 2 files

```
UU	front/components/providers/types.ts
UU	front/types/assistant/models/providers.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=2] — 2 files

```
UD	front/lib/llms/providers/fireworks/models/glm_five_dot_two.ts
UD	marketing/types/assistant/models/types.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=304] — 1 files

```
UU	front/types/assistant/models/fireworks.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=30] — 1 files

```
UU	front/lib/api/llm/index.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=42] — 2 files

```
UU	front/lib/api/llm/llm.ts
UU	front/lib/api/llm/traces/buffer.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=44] — 1 files

```
UU	sdks/js/src/types.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=45] — 1 files

```
UU	front/types/shared/feature_flags.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=48] — 1 files

```
UU	front/lib/api/assistant/models.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=4] — 2 files

```
UD	front/lib/model_constructors/stream/endpoints/z_ai_glm_five_dot_two_global_fireworks.ts
UD	marketing/types/assistant/models/providers.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=6] — 2 files

```
UU	front/lib/api/llm/transitionLLM.ts
UU	front/lib/model_constructors/utils/tool_search_logging.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=78] — 1 files

```
UD	front/components/providers/model_configs.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=7] — 1 files

```
UU	front/lib/api/assistant/model_preferences.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=81] — 1 files

```
UU	front/lib/model_constructors/types/models.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=82] — 1 files

```
UU	front/lib/resources/provider_credential_resource.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=89] — 1 files

```
UU	front/lib/api/assistant/models.test.ts
```

## T5-models [area=bedrock-litellm-deepseek; norm-diff-lines=8] — 1 files

```
UU	front/lib/assistant.ts
```

## T6-storage [area=aws-s3-storage; DISABLE_SANDBOX_TOOLS kill-switch note] — 1 files

```
UU	front/lib/resources/skill/code_defined/global/sandbox.ts
```

## T6-storage [area=aws-s3-storage; E4 wake semantics in Computer instructions] — 1 files

```
UU	front/lib/api/assistant/generation.ts
```

## T6-storage [area=aws-s3-storage; bucket facade + tracer removed (+mailbox)] — 1 files

```
UU	front/lib/api/data_sources.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=1018] — 1 files

```
UU	front/lib/api/sandbox/db.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=104] — 1 files

```
UU	connectors/src/connectors/github/lib/code/gcs_repository.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=108] — 1 files

```
UU	core/src/databases/csv.rs
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=149] — 1 files

```
UU	connectors/src/connectors/microsoft/temporal/activities.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=155] — 1 files

```
UU	front/lib/api/sandbox/egress.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=15] — 1 files

```
UU	front/lib/api/sandbox/providers/e2b.test.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=1626] — 1 files

```
UU	egress-proxy/Cargo.lock
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=201] — 1 files

```
UU	front/lib/resources/file_resource.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=22] — 2 files

```
UU	front/lib/api/file_system/backends/gcs_file_system_backend.ts
UU	front/lib/api/sandbox/image/litestream/litestream.service
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=25] — 1 files

```
UU	front/lib/api/sandbox_functions/dsbx_db.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=26] — 1 files

```
UU	egress-proxy/README.md
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=279] — 1 files

```
UU	front/lib/api/sandbox/lifecycle.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=29] — 1 files

```
UU	front/lib/api/sandbox/image/registry.test.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=2] — 1 files

```
UU	front/lib/resources/storage/models/project_metadata.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=30] — 1 files

```
UD	front/lib/resources/pod_sandbox_adapter.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=319] — 1 files

```
UU	egress-proxy/tests/integration.rs
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=32] — 2 files

```
UU	front/lib/api/sandbox/image/types.ts
UU	front/lib/api/sandbox/lifecycle.test.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=35] — 1 files

```
UU	front/lib/resources/sandbox_resource.test.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=37] — 1 files

```
UU	front/lib/api/sandbox/egress.test.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=387] — 1 files

```
UU	front/lib/file_storage/index.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=41] — 1 files

```
UU	core/src/sqlite_workers/sqlite_database.rs
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=42] — 1 files

```
UU	connectors/scripts/notion_check_resources_accessibility.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=45] — 2 files

```
UU	front/lib/api/sandbox/providers/e2b_template.test.ts
UU	front/lib/resources/sandbox_resource.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=46] — 1 files

```
UU	front/lib/api/sandbox/image/registry.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=4] — 2 files

```
UU	front/temporal/relocation/activities/destination_region/front/file_storage.ts
UU	front/temporal/relocation/config.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=56] — 1 files

```
UU	core/src/databases/table.rs
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=578] — 1 files

```
UU	front/lib/api/sandbox/providers/e2b.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=5] — 1 files

```
UU	egress-proxy/Cargo.toml
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=60] — 2 files

```
UU	front/lib/file_storage/config.ts
UU	front/temporal/relocation/lib/file_storage/transfer.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=63] — 1 files

```
UU	front/scripts/sandbox_image_build.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=67] — 1 files

```
UU	front/lib/api/file_system/uday_file_system.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=68] — 1 files

```
UU	connectors/src/lib/webhook_router_config.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=6] — 1 files

```
UU	egress-proxy/src/policy.rs
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=71] — 1 files

```
UU	front/lib/resources/storage/index.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=7] — 1 files

```
UU	front/temporal/sandbox_reaper/activities.test.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=83] — 1 files

```
UU	core/src/data_sources/file_storage_document.rs
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=8] — 1 files

```
UU	front/temporal/relocation/activities/source_region/front/file_storage.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=90] — 1 files

```
UU	front/lib/api/file_system/sandbox/gcs_sandbox_mount_adapter.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=92] — 1 files

```
UU	connectors/src/connectors/notion/temporal/activities.ts
```

## T6-storage [area=aws-s3-storage; norm-diff-lines=9] — 1 files

```
UU	front/lib/api/poke/plugins/data_sources/garbage_collect_google_drive_document.ts
```

## T6-storage [area=egress-client; norm-diff-lines=121] — 1 files

```
UU	front/components/UserMenu.tsx
```

## T6-storage [area=egress-client; norm-diff-lines=381] — 1 files

```
UU	front/lib/utils/webbrowse.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=12] — 3 files

```
UD	front/lib/api/assistant/observability/agent_credits.ts
UU	front/lib/api/credits/members_usage.ts
UU	front/lib/resources/workspace_resource.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=134] — 1 files

```
UU	front/lib/resources/subscription_resource.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=14] — 2 files

```
UU	front/components/pages/onboarding/CheckoutPage.tsx
UU	front/lib/iam/workspaces.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=16] — 1 files

```
UU	front/lib/api/assistant/observability/credit_usage.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=20] — 1 files

```
UU	front/lib/plans/plan_codes.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=21] — 1 files

```
UU	front/lib/credits/free.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=25] — 1 files

```
UU	front/lib/api/assistant/credit_cost.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=26] — 1 files

```
UU	front/lib/credits/payg.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=35] — 1 files

```
UU	front/lib/api/stripe/webhook_handler.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=3] — 2 files

```
UU	front/components/pages/onboarding/TrialEndedPage.tsx
UU	front/components/pages/onboarding/TrialPage.tsx
```

## T7-billing [area=razorpay-billing; norm-diff-lines=4] — 1 files

```
UU	front/types/user.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=53] — 1 files

```
UU	front/lib/plans/stripe.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=59] — 1 files

```
UU	front/lib/plans/pro_plans.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=63] — 1 files

```
UU	front/lib/credits/committed.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=67] — 1 files

```
UU	front-api/routes/create-new-workspace.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=68] — 1 files

```
UU	front/types/coupon.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=6] — 1 files

```
UU	front/lib/metronome/seats.test.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=76] — 1 files

```
UU	front/lib/auth.ts
```

## T7-billing [area=razorpay-billing; norm-diff-lines=79] — 1 files

```
UU	front/components/pages/workspace/subscription/SubscriptionPage.tsx
```

## T7-billing [area=razorpay-billing; norm-diff-lines=8] — 1 files

```
UD	front/lib/api/assistant/observability/user_credits.ts
```

## T8-rest [addition] — 3 files

```
UU	core/src/databases_store/background_processing.rs
UU	core/src/databases_store/object_storage.rs
UU	egress-proxy/src/s3.rs
```

## T8-rest [area=aws-deploy-infra; MCP resource-server origin unification (SPA/API split, F6)] — 1 files

```
UU	front/lib/api/mcp_server/urls.ts
```

## T8-rest [area=aws-deploy-infra; ap-southeast-2 has no regional tier] — 1 files

```
UU	front/components/pages/workspace/model_providers/RegionalModelsOnlyToggle.tsx
```

## T8-rest [area=aws-deploy-infra; apiHostname via config] — 1 files

```
UU	front/lib/api/workos/client.ts
```

## T8-rest [area=aws-deploy-infra; getRegionDisplay] — 1 files

```
UD	front/lib/api/poke/plugins/global/relocate_user.ts
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=12] — 1 files

```
UU	front/config/cors.ts
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=22] — 1 files

```
UU	front/lib/api/redis.ts
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=26] — 1 files

```
UU	dockerfiles/connectors.Dockerfile
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=36] — 1 files

```
UU	front/lib/production_checks/utils.ts
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=418] — 1 files

```
UU	front/lib/api/redis-hybrid-manager.ts
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=47] — 1 files

```
UU	front/lib/api/regions/config.ts
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=7] — 1 files

```
UU	front/lib/api/redis.test.ts
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=95] — 1 files

```
UU	dockerfiles/front.Dockerfile
```

## T8-rest [area=aws-deploy-infra; norm-diff-lines=9] — 1 files

```
UD	front/lib/api/regions/lookup.ts
```

## T8-rest [area=brand-assets; norm-diff-lines=17] — 1 files

```
AA	front/public/static/landing/logos/uday/Uday_LogoSquare.svg
```

## T8-rest [area=brand-assets; norm-diff-lines=19] — 2 files

```
AA	sparkle/src/logo/uday/UdayLogoMono.tsx
AA	sparkle/src/logo/uday/UdayLogoMonoWhite.tsx
```

## T8-rest [area=brand-assets; norm-diff-lines=20] — 1 files

```
AA	sparkle/src/logo/uday/UdayLogoSquareLayer1.tsx
```

## T8-rest [area=brand-assets; norm-diff-lines=26] — 2 files

```
AA	sparkle/src/logo/uday/UdayLogoGray.tsx
AA	sparkle/src/logo/uday/UdayLogoWhite.tsx
```

## T8-rest [area=brand-assets; norm-diff-lines=33] — 1 files

```
AA	sparkle/src/logo/uday/UdayLogoSquare.tsx
```

## T8-rest [area=brand-assets; norm-diff-lines=42] — 1 files

```
AA	sparkle/src/logo/uday/UdayLogoSquareLayer2.tsx
```

## T8-rest [area=brand-assets; norm-diff-lines=43] — 2 files

```
AA	sparkle/src/logo/uday/UdayLogoSquareMono.tsx
AA	sparkle/src/logo/uday/UdayLogoSquareMonoWhite.tsx
```

## T8-rest [area=brand-assets; norm-diff-lines=49] — 1 files

```
AA	sparkle/src/logo/uday/UdayLogo.tsx
```

## T8-rest [area=brand-assets; norm-diff-lines=50] — 2 files

```
AA	sparkle/src/logo/uday/UdayLogoSquareGray.tsx
AA	sparkle/src/logo/uday/UdayLogoSquareWhite.tsx
```

## T8-rest [area=brand-assets; norm-diff-lines=82] — 1 files

```
UD	sparkle/src/components/SpinnerBrand.tsx
```

## T8-rest [area=brand-guard; norm-diff-lines=10] — 1 files

```
UU	front/components/pages/email/ValidationPage.tsx
```

## T8-rest [area=brand-guard; norm-diff-lines=11] — 1 files

```
UU	front/components/pages/onboarding/InviteChoosePage.tsx
```

## T8-rest [area=brand-guard; norm-diff-lines=13] — 2 files

```
UU	front-api/routes/v1/public/branding/index.test.ts
UU	front/components/pages/onboarding/JoinPage.tsx
```

## T8-rest [area=brand-guard; norm-diff-lines=21] — 1 files

```
UU	front/lib/api/assistant/configuration/helpers.ts
```

## T8-rest [area=brand-guard; norm-diff-lines=2] — 3 files

```
UU	front/components/assistant/conversation/interactive_content/PublicInteractiveContentHeader.tsx
UU	front/components/onboarding/ProfileOnboardingSteps.tsx
UU	front/lib/api/workspace_branding/paths.ts
```

## T8-rest [area=brand-guard; norm-diff-lines=3] — 6 files

```
UU	front/components/pages/MaintenancePage.tsx
UU	front/components/pages/builder/skills/CreateSkillPage.tsx
UU	front/components/pages/onboarding/LoginErrorPage.tsx
UU	front/components/pages/share/EmailVerificationFlow.tsx
UU	front/components/sparkle/AppContentLayout.tsx
UU	front/components/sparkle/OnboardingLayout.tsx
```

## T8-rest [area=brand-guard; norm-diff-lines=4] — 1 files

```
UU	front/components/pages/onboarding/VerifyPage.tsx
```

## T8-rest [area=brand-guard; norm-diff-lines=5] — 6 files

```
UD	front/components/pages/workspace/labs/LabsPage.tsx
UD	front/components/pages/workspace/labs/TranscriptsPage.tsx
UU	front/components/assistant/conversation/ConversationLayout.tsx
UU	front/components/pages/builder/skills/EditSkillPage.tsx
UU	front/components/pages/builder/skills/ManageSkillsPage.tsx
UU	front/components/pages/pod/PodLayout.tsx
```

## T8-rest [area=brand-guard; norm-diff-lines=9] — 1 files

```
UU	front/components/pages/onboarding/NoWorkspacePage.tsx
```

## T8-rest [area=brand-guard; support skill semantically de-branded (#412)] — 1 files

```
UU	front/lib/resources/skill/code_defined/global/support.ts
```

## T8-rest [area=brand-layer; norm-diff-lines=25] — 1 files

```
UU	front/lib/api/assistant/global_agents/configurations/helper.ts
```

## T8-rest [area=brand-layer; norm-diff-lines=30] — 1 files

```
UU	front/lib/api/assistant/global_agents/configurations/uday/uday.ts
```

## T8-rest [area=brand-layer; norm-diff-lines=66] — 1 files

```
UU	front/lib/api/assistant/global_agents/global_agents.ts
```

## T8-rest [area=brand-layer; norm-diff-lines=6] — 1 files

```
UU	front/lib/api/assistant/global_agents/global_agents.test.ts
```

## T8-rest [area=brand-layer; norm-diff-lines=72] — 1 files

```
UU	front/lib/api/assistant/global_agents/global_agent_metadata.ts
```

## T8-rest [area=ci; norm-diff-lines=12] — 1 files

```
UU	.github/actions/build-image/action.yml
```

## T8-rest [area=ci; norm-diff-lines=1] — 2 files

```
UD	.github/workflows/build-canary-image.yml
UU	.github/workflows/deploy.yml
```

## T8-rest [area=ci; norm-diff-lines=2] — 1 files

```
UU	.github/BUG_REPORT_GUIDELINES.md
```

## T8-rest [area=ci; norm-diff-lines=50] — 1 files

```
UU	.github/workflows/build-uday-sandbox.yml
```

## T8-rest [area=ci; norm-diff-lines=57] — 1 files

```
UU	.github/workflows/build-and-test-connectors.yml
```

## T8-rest [area=ci; norm-diff-lines=81] — 1 files

```
UU	.github/workflows/build-and-test-front.yml
```

## T8-rest [area=ci; norm-diff-lines=84] — 2 files

```
UU	.github/workflows/build-and-test-front-api.yml
UU	.github/workflows/format-check.yml
```

## T8-rest [area=ci; norm-diff-lines=8] — 1 files

```
UU	front/dangerfile.ts
```

## T8-rest [area=ci; norm-diff-lines=9] — 1 files

```
UU	.github/workflows/deploy-spa.yaml
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=103] — 1 files

```
UU	core/src/data_sources/qdrant.rs
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=11] — 2 files

```
UU	core/bin/migrations/20241025_scrub_old_superseded_verions.rs
UU	core/bin/migrations/20251208_migrate_slack_to_slack_tools_platform_actions.rs
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=13] — 1 files

```
UU	core/bin/migrations/20241024_clean_legacy_gcs.rs
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=14] — 1 files

```
UU	core/bin/migrations/20241204_create_nodes.rs
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=15] — 3 files

```
UU	core/bin/migrations/20250205_backfill_document_tags_index.rs
UU	core/bin/migrations/20250226_backfill_elasticsearch_text_size.rs
UU	core/bin/oauth.rs
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=25] — 1 files

```
UU	core/bin/sqlite_worker.rs
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=39] — 1 files

```
UU	core/bin/init_db.rs
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=41] — 1 files

```
UU	connectors/src/api_server.ts
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=5] — 2 files

```
UU	core/bin/check_table.rs
UU	core/bin/salesforce.rs
```

## T8-rest [area=core-deploy-ops; norm-diff-lines=97] — 1 files

```
UU	core/bin/core_api.rs
```

## T8-rest [area=core-misc; norm-diff-lines=2] — 1 files

```
UU	core/src/app.rs
```

## T8-rest [area=core-tooling; norm-diff-lines=4] — 1 files

```
UU	core/bin/qdrant/count_points_per_data_source.rs
```

## T8-rest [area=core-tooling; norm-diff-lines=8] — 1 files

```
UU	core/bin/qdrant/delete_orphaned_points.rs
```

## T8-rest [area=dev-tooling; norm-diff-lines=2835] — 1 files

```
UU	package-lock.json
```

## T8-rest [area=dev-tooling; norm-diff-lines=38] — 1 files

```
UU	.gitignore
```

## T8-rest [area=dev-tooling; norm-diff-lines=3] — 1 files

```
UU	package.json
```

## T8-rest [area=dev-tooling; norm-diff-lines=41] — 1 files

```
UU	core/Cargo.toml
```

## T8-rest [area=dev-tooling; norm-diff-lines=5] — 2 files

```
UD	biome.json
UU	front/vite.globalSetup.ts
```

## T8-rest [area=dev-tooling; norm-diff-lines=734] — 1 files

```
UU	front/workers-build/package-lock.json
```

## T8-rest [area=dev-tooling; norm-diff-lines=74] — 1 files

```
UU	tools/process-compose.yaml
```

## T8-rest [area=dev-tooling; norm-diff-lines=7] — 1 files

```
UU	front-api/package.json
```

## T8-rest [area=dev-tooling; norm-diff-lines=8605] — 1 files

```
UU	core/Cargo.lock
```

## T8-rest [area=dev-tooling; norm-diff-lines=8] — 2 files

```
UU	front-api/vite.setup.ts
UU	front/package.json
```

## T8-rest [area=docs-site-spa; norm-diff-lines=13] — 1 files

```
UU	front-spa/wrangler-app.toml
```

## T8-rest [area=docs-site-spa; norm-diff-lines=2] — 1 files

```
UU	front-spa/package.json
```

## T8-rest [area=docs-site-spa; norm-diff-lines=3] — 1 files

```
UU	front-spa/worker/app.ts
```

## T8-rest [area=docs-site-spa; norm-diff-lines=48] — 1 files

```
UU	front-spa/src/app/routes.tsx
```

## T8-rest [area=docs-site-spa; norm-diff-lines=4] — 1 files

```
UU	front-spa/index.html
```

## T8-rest [area=docs-site-spa; norm-diff-lines=9] — 1 files

```
UU	front-spa/src/app/routes/onboardingRoutes.tsx
```

## T8-rest [area=files-tools-hardening; norm-diff-lines=28] — 1 files

```
UU	front/lib/api/actions/servers/files/tools/create.ts
```

## T8-rest [area=mcp-toolset-hardening; norm-diff-lines=21] — 1 files

```
UU	front/lib/actions/mcp_internal_actions/input_schemas.ts
```

## T8-rest [area=mcp-toolset-hardening; norm-diff-lines=32] — 1 files

```
UU	front/types/api/credentials.ts
```

## T8-rest [area=mcp-toolset-hardening; norm-diff-lines=77] — 1 files

```
UU	front/lib/api/actions/servers/pod_manager/helpers.ts
```

## T8-rest [area=mcp-toolset-hardening; norm-diff-lines=82] — 1 files

```
UU	front/lib/api/actions/servers/pod_manager/metadata.ts
```

## T8-rest [area=mcp-toolset-hardening; system-skill enable reports already-enabled] — 1 files

```
UU	front/lib/api/actions/servers/skill_management/tools/index.ts
```

## T8-rest [area=observability-removal; hot-shots (statsd) dep removed] — 1 files

```
UU	sdks/js/package.json
```

## T8-rest [area=observability-removal; norm-diff-lines=13] — 2 files

```
UU	front-api/lib/instrumentation-config.ts
UU	front/lib/actions/mcp_internal_actions/wrappers.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=155] — 1 files

```
UU	connectors/src/connectors/google_drive/temporal/file/sync_one_file.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=15] — 1 files

```
UU	front/lib/utils/rate_limiter.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=20] — 1 files

```
UD	front/lib/api/actions/servers/schedules_management/tools/index.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=233] — 1 files

```
UU	front/lib/api/config.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=243] — 1 files

```
UU	front/lib/resources/agent_mcp_action_resource.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=24] — 1 files

```
UU	front/lib/api/actions/servers/image_generation/helpers.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=29] — 1 files

```
UU	front/lib/resources/run_resource.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=34] — 1 files

```
UU	front/lib/api/instrumentation/init.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=364] — 1 files

```
UU	connectors/src/lib/data_sources.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=37] — 1 files

```
UU	front-api/middlewares/utils.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=392] — 1 files

```
UU	connectors/src/connectors/google_drive/temporal/spreadsheets.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=3] — 1 files

```
UU	front/lib/upsert_queue.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=40] — 1 files

```
UU	front/lib/api/prestop.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=41] — 1 files

```
UU	front/lib/api/assistant/conversation.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=43] — 2 files

```
UU	front/lib/api/assistant/conversation_rendering/index.ts
UU	front/start_worker.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=52] — 1 files

```
UU	front/lib/actions/mcp_actions.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=5] — 3 files

```
UU	connectors/src/connectors/microsoft/temporal/file.ts
UU	front-api/routes/healthz.ts
UU	front/lib/api/assistant/conversation/fetch.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=6] — 1 files

```
UU	front/lib/resources/user_resource.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=79] — 1 files

```
UU	connectors/src/connectors/google_drive/temporal/activities/incremental_sync.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=8] — 2 files

```
UU	front-api/routes/healthz/ready.ts
UU	front/lib/api/actions/servers/image_generation/tools/index.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=91] — 1 files

```
UU	front/lib/api/programmatic_usage/tracking.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=93] — 1 files

```
UU	front/lib/api/assistant/conversation_rendering/instrumentation.ts
```

## T8-rest [area=observability-removal; norm-diff-lines=9] — 1 files

```
UU	front-api/routes/healthz/startup.ts
```

## T8-rest [area=observability-removal; recordToolDuration removed] — 1 files

```
UU	front/lib/api/actions/servers/sandbox/tools/index.ts
```

## T8-rest [area=observability-removal; tracer removed (+P1 tasks-link renamed in our main)] — 1 files

```
UU	front/lib/resources/space_resource.ts
```

## T8-rest [area=observability-removal; tracer removed (+g3 super-user prose)] — 1 files

```
UU	front/lib/api/apps.ts
```

## T8-rest [area=observability-removal; tracer removed; + rebrand-compat legacy dust alias dual-accept; + relative avatar URL] — 1 files

```
UU	front/lib/api/assistant/configuration/agent.ts
```

## T8-rest [area=observability-removal; tracer removed] — 4 files

```
UU	front/lib/agent_builder/server_side_props_helpers.ts
UU	front/lib/api/poke/plugins/data_sources/remove_old_documents.ts
UU	front/lib/api/tables.ts
UU	front/lib/api/workos/user.ts
```

## T8-rest [area=observability-removal; tracer span removed] — 1 files

```
UU	front-api/middlewares/streaming.ts
```

## T8-rest [area=observability-removal; tracer/traceAcquireResource removed] — 1 files

```
UU	front/lib/lock.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=10] — 1 files

```
UD	front/lib/api/assistant/observability/tool_step_index.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=12] — 4 files

```
UD	front/lib/api/assistant/observability/skill_execution.ts
UD	front/lib/api/assistant/observability/tool_execution.ts
UU	front/lib/api/analytics/agents_export.ts
UU	front/lib/api/assistant/observability/tool_usage.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=14] — 2 files

```
UD	front/lib/api/assistant/observability/skill_usage.ts
UU	front/lib/api/analytics/users_export.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=15] — 1 files

```
UU	core/bin/elasticsearch/backfill_folders_index.rs
```

## T8-rest [area=opensearch-migration; norm-diff-lines=21] — 1 files

```
UD	front/lib/api/assistant/observability/tool_latency.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=28] — 1 files

```
UD	front/lib/api/assistant/observability/datasource_retrieval_documents.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=2] — 5 files

```
UD	front/lib/api/assistant/observability/feedback_distribution.ts
UD	front/lib/api/assistant/observability/summary.ts
UU	front/lib/api/activation/queries/user_day_cells.ts
UU	front/lib/api/assistant/observability/utils.ts
UU	front/lib/api/programmatic_usage/key_cap.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=46] — 1 files

```
UU	front/scripts/create_elasticsearch_index.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=4] — 5 files

```
UD	front/lib/api/assistant/observability/pod_usage.ts
UD	front/lib/api/assistant/observability/tool_breakdown.ts
UU	front/lib/api/analytics/feedback_export.ts
UU	front/lib/api/analytics/messages_export.ts
UU	front/lib/api/programmatic_usage/common.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=53] — 1 files

```
UU	front/lib/api/assistant/observability/datasource_retrieval.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=6] — 5 files

```
UD	front/lib/api/assistant/observability/top_agent_tags.ts
UD	front/lib/api/assistant/observability/top_agents.ts
UD	front/lib/api/assistant/observability/top_users.ts
UU	front/lib/api/analytics/programmatic_cost_export.ts
UU	front/lib/api/assistant/observability/active_users_metrics.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=76] — 1 files

```
UU	front/lib/api/elasticsearch.ts
```

## T8-rest [area=opensearch-migration; norm-diff-lines=8] — 3 files

```
UU	front/lib/api/assistant/agent_usage.ts
UU	front/lib/api/assistant/observability/context_origin.ts
UU	front/lib/api/assistant/observability/overview.ts
```

## T8-rest [area=operator-docs; norm-diff-lines=1] — 1 files

```
UU	.authors
```

## T8-rest [area=operator-docs; norm-diff-lines=2] — 1 files

```
UU	SUPPORT.md
```

## T8-rest [area=operator-docs; norm-diff-lines=6] — 1 files

```
UU	README.md
```

## T8-rest [area=project-tasks; dueWithinHours param] — 1 files

```
UU	front/lib/api/actions/servers/pod_tasks/metadata.ts
```

## T8-rest [area=project-tasks; norm-diff-lines=116] — 1 files

```
UU	front/components/pod/tasks/AddTaskComposer.tsx
```

## T8-rest [area=project-tasks; norm-diff-lines=16] — 1 files

```
UU	front/components/assistant/conversation/space/conversations/project_tasks/useProjectTasksPanelState.ts
```

## T8-rest [area=project-tasks; norm-diff-lines=20] — 1 files

```
UU	front/components/assistant/conversation/space/conversations/project_tasks/projectTasksPanelTypes.ts
```

## T8-rest [area=project-tasks; norm-diff-lines=28] — 1 files

```
UU	front/types/api/projects/tasks.ts
```

## T8-rest [area=project-tasks; norm-diff-lines=30] — 1 files

```
UU	front/lib/project_task/start_agent.ts
```

## T8-rest [area=project-tasks; norm-diff-lines=31] — 1 files

```
UU	front/lib/api/actions/servers/pod_tasks/types.ts
```

## T8-rest [area=project-tasks; norm-diff-lines=54] — 1 files

```
UU	front/components/pod/tasks/TaskSubComponents.tsx
```

## T8-rest [area=project-tasks; norm-diff-lines=57] — 1 files

```
UU	front/components/pod/tasks/TaskOverflowMenu.tsx
```

## T8-rest [area=project-tasks; norm-diff-lines=93] — 1 files

```
UU	front/lib/api/actions/servers/pod_tasks/tools/index.ts
```

## T8-rest [area=space-tools-permissions; audit actions (+g3 comment)] — 1 files

```
UU	front/lib/api/audit/workos_audit.ts
```

## T8-rest [area=space-tools-permissions; norm-diff-lines=12] — 1 files

```
UU	front/components/spaces/SpaceActionsList.tsx
```

## T8-rest [area=space-tools-permissions; norm-diff-lines=5] — 2 files

```
UU	front/lib/resources/internal_mcp_server_in_memory_resource.ts
UU	front/lib/resources/remote_mcp_servers_resource.ts
```

## T8-rest [area=space-tools-permissions; norm-diff-lines=8] — 1 files

```
UU	front/components/pages/spaces/SpaceActionsPage.tsx
```

## T8-rest [area=space-tools-permissions; norm-diff-lines=9] — 1 files

```
UU	front/lib/resources/mcp_server_view_resource.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=11] — 1 files

```
UU	front/temporal/agent_loop/worker.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=20] — 1 files

```
UU	front/temporal/agent_loop/activities/run_model_and_create_actions_wrapper.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=26] — 1 files

```
UU	front/temporal/agent_loop/lib/get_output_from_llm.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=27] — 1 files

```
UU	front/lib/temporal_monitoring.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=2] — 2 files

```
UD	front/temporal/project_task/worker.ts
UU	front/temporal/reinforcement/worker.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=32] — 1 files

```
UU	front/temporal/agent_loop/lib/run_model.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=41] — 1 files

```
UU	front/temporal/agent_loop/sinks.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=43] — 1 files

```
UU	front/temporal/upsert_tables/activities.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=53] — 1 files

```
UU	front/temporal/upsert_queue/activities.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=54] — 1 files

```
UU	connectors/src/lib/temporal_monitoring.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=56] — 2 files

```
UU	connectors/src/lib/temporal.ts
UU	front/temporal/scrub_workspace/activities.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=64] — 1 files

```
UU	front/lib/temporal.ts
```

## T8-rest [area=temporal-ops; norm-diff-lines=8] — 1 files

```
UU	front/temporal/agent_loop/activities/cost_threshold_warnings.ts
```

## T8-rest [area=test-additions; norm-diff-lines=111] — 1 files

```
UU	front/lib/api/provider_credentials.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=11] — 1 files

```
UU	front/lib/api/actions/servers/sandbox/tools/index.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=14] — 1 files

```
UU	front/lib/api/actions/servers/bm25_tool_search.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=17] — 1 files

```
UU	front/lib/connectors.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=19] — 1 files

```
UU	front/lib/api/assistant/email/email_trigger.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=21] — 1 files

```
UU	front/lib/assistant.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=2] — 1 files

```
UU	front/lib/api/actions/servers/bm25_tool_search_utils.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=30] — 1 files

```
UD	front/lib/resources/skill/code_defined/global/support.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=38] — 1 files

```
UD	front/lib/resources/space_resource.sandbox.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=4] — 1 files

```
UD	front/lib/api/assistant/observability/pod_usage.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=63] — 1 files

```
UU	front/lib/api/actions/servers/pod_manager/helpers.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=65] — 1 files

```
UU	front/tests/utils/mocks/file_storage.ts
```

## T8-rest [area=test-additions; norm-diff-lines=6] — 1 files

```
UU	front/lib/api/assistant/generation.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=7] — 1 files

```
UU	front/lib/api/assistant/conversation_rendering/index.test.ts
```

## T8-rest [area=test-additions; norm-diff-lines=8] — 2 files

```
UU	front-api/routes/email/webhook.test.ts
UU	front/lib/utils/rate_limiter.test.ts
```

## T8-rest [area=text-extraction-tika; norm-diff-lines=21] — 1 files

```
UD	front/lib/api/actions/servers/files/tools/extract_text.ts
```

## T8-rest [area=text-extraction-tika; norm-diff-lines=292] — 1 files

```
UU	connectors/src/types/shared/text_extraction/index.ts
```

## T8-rest [area=text-extraction-tika; norm-diff-lines=33] — 1 files

```
UU	front/lib/api/files/processing/index.ts
```

## T8-rest [area=text-extraction-tika; norm-diff-lines=57] — 1 files

```
UU	front/types/shared/text_extraction/index.ts
```

## T8-rest [area=web-session-sidecar; norm-diff-lines=1] — 1 files

```
UU	front/lib/poke/types.ts
```

## T8-rest [area=web-session-sidecar; norm-diff-lines=29] — 1 files

```
UU	front/lib/actions/mcp_internal_actions/__snapshots__/mcp_servers_metadata.test.ts.snap
```

## T8-rest [area=web-session-sidecar; norm-diff-lines=3] — 2 files

```
UU	front/lib/actions/mcp_internal_actions/internal_mcp_server_availability.snapshot.json
UU	front/lib/actions/mcp_internal_actions/servers/index.ts
```

## T8-rest [area=web-session-sidecar; norm-diff-lines=69] — 1 files

```
UU	front/lib/actions/mcp_internal_actions/constants.ts
```

## T8-rest [area=web-session-sidecar; norm-diff-lines=7] — 1 files

```
UU	front/components/poke/pages/KillPage.tsx
```

## T8-rest [area=workos-auth; SSO-enforced org workspaces opened directly] — 1 files

```
UU	front/components/WorkspacePicker.tsx
```

## T8-rest [area=workos-auth; pickPostLoginWorkspaceId + isSameLogicalRegion (D6)] — 1 files

```
UU	front/lib/api/login.ts
```

## T8-rest [area=x-experiments; norm-diff-lines=2] — 1 files

```
UU	x/henry/uday-apply/src/index.ts
```

## T8-rest [area=x-experiments; norm-diff-lines=4] — 1 files

```
UU	x/henry/uday-hive/tests/lib/shell.test.ts
```

## T8-rest [binary bytes differ; area=brand-assets] — 8 files

```
AA	extension/ui/images/uday128.png
AA	extension/ui/images/uday16.png
AA	extension/ui/images/uday32.png
AA	extension/ui/images/uday32green.png
AA	extension/ui/images/uday48.png
AA	front/public/static/landing/logos/uday/Uday_Logo.png
AA	front/public/static/landing/logos/uday/Uday_LogoSquare.png
AA	front/public/static/systemavatar/uday_avatar_full.png
```

## T8-rest [deleted-upstream] — 57 files

```
DU	.junie/guidelines.md
DU	connectors/src/types/shared/text_extraction/transform.ts
DU	connectors/src/types/shared/text_extraction/transformToCSV.ts
DU	design_docs/SECRET_SWAP_DESIGN.md
DU	front/lib/api/files/processing/image_converter/index.ts
DU	front/lib/api/llm/usage_metrics.ts
DU	front/lib/api/sandbox/image/telemetry/enrich.lua
DU	front/lib/api/sandbox/image/telemetry/fluent-bit.conf
DU	front/lib/api/sandbox/image/telemetry/fluent-bit.service
DU	front/lib/api/sandbox/instrumentation.ts
DU	front/lib/api/sandbox/telemetry/index.ts
DU	front/lib/duration_recorder.ts
DU	front/lib/utils/statsd.ts
DU	front/logger/tracer.ts
DU	front/public/static/landing/logos/uday/Uday_Brand_Logo.zip
DU	front/public/static/landing/logos/uday/Uday_Logo.svg
DU	front/public/static/landing/logos/uday/Uday_LogoSquare_Gray.png
DU	front/public/static/landing/logos/uday/Uday_LogoSquare_Gray.svg
DU	front/public/static/landing/logos/uday/Uday_LogoSquare_Mono.png
DU	front/public/static/landing/logos/uday/Uday_LogoSquare_MonoWhite.png
DU	front/public/static/landing/logos/uday/Uday_LogoSquare_White.png
DU	front/public/static/landing/logos/uday/Uday_Logo_Gray.png
DU	front/public/static/landing/logos/uday/Uday_Logo_Gray.svg
DU	front/public/static/landing/logos/uday/Uday_Logo_Mono.png
DU	front/public/static/landing/logos/uday/Uday_Logo_MonoWhite.png
DU	front/public/static/landing/logos/uday/Uday_Logo_White.png
DU	front/public/static/landing/logos/uday/brand_ressources_logos.svg
DU	front/temporal/agent_loop/activities/instrumentation.ts
DU	marketing/public/static/landing/logos/uday/Uday_Brand_Logo.zip
DU	marketing/public/static/landing/logos/uday/Uday_Logo.png
DU	marketing/public/static/landing/logos/uday/Uday_Logo.svg
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare.png
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare.svg
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare_Gray.png
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare_Gray.svg
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare_Mono.png
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare_Mono.svg
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare_MonoWhite.png
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare_MonoWhite.svg
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare_White.png
DU	marketing/public/static/landing/logos/uday/Uday_LogoSquare_White.svg
DU	marketing/public/static/landing/logos/uday/Uday_Logo_Gray.png
DU	marketing/public/static/landing/logos/uday/Uday_Logo_Gray.svg
DU	marketing/public/static/landing/logos/uday/Uday_Logo_Mono.png
DU	marketing/public/static/landing/logos/uday/Uday_Logo_Mono.svg
DU	marketing/public/static/landing/logos/uday/Uday_Logo_MonoWhite.png
DU	marketing/public/static/landing/logos/uday/Uday_Logo_MonoWhite.svg
DU	marketing/public/static/landing/logos/uday/Uday_Logo_White.png
DU	marketing/public/static/landing/logos/uday/Uday_Logo_White.svg
DU	marketing/public/static/landing/logos/uday/brand_ressources_logos.svg
DU	marketing/public/static/systemavatar/uday_avatar_full.png
UA	front/public/static/landing/logos/uday/Uday_LogoSquare_Mono.svg
UA	front/public/static/landing/logos/uday/Uday_LogoSquare_MonoWhite.svg
UA	front/public/static/landing/logos/uday/Uday_LogoSquare_White.svg
UA	front/public/static/landing/logos/uday/Uday_Logo_Mono.svg
UA	front/public/static/landing/logos/uday/Uday_Logo_MonoWhite.svg
UA	front/public/static/landing/logos/uday/Uday_Logo_White.svg
```

## T8-rest [unclassified] — 22 files

```
AA	front-api/routes/workos/[action].test.ts
AU	.junie/guidelines.md~HEAD
AU	cli/uday-sandbox/CODING_RULES.md
AU	x/adrsimon/mobile/SparkleTokens/Sources/SparkleTokens/Resources/Icons.xcassets/Uday.imageset/Contents.json
UU	extension/shared/browser_tools/index.ts
UU	front-api/middlewares/request_instrumentation.ts
UU	front-spa/src/app/layouts/WorkspacePage.tsx
UU	front/components/error_boundary/ConnectionErrorFallback.tsx
UU	front/components/file_explorer/RenameFileDialog.tsx
UU	front/components/pages/workspace/developers/LegacyProgrammaticUsagePanel.tsx
UU	front/components/shared/SpaceLinks.tsx
UU	front/lib/api/assistant/jit/triggers_management.ts
UU	front/lib/api/triggers/webhook.ts
UU	front/lib/model_constructors/test/endpoints/mistral_mistral_large_4_eu_mistral.test.ts
UU	front/lib/model_constructors/test/endpoints/thinking_machines_inkling_global_fireworks.test.ts
UU	front/lib/model_constructors/test/endpoints/xai_grok_four_dot_six_global_xai.test.ts
UU	front/temporal/analytics_queue/activities/agent_analytics.ts
UU	front/types/file_system.ts
UU	front/types/mount_path.ts
UU	marketing/components/home/LandingLayout.tsx
UU	sparkle/src/logo/platforms/index.ts
UU	sparkle/src/logo/platforms/registry.ts
```


## Second-merge log — tokens.css (sparkle/src/styles/tokens.css)

Resolved to main's stage-1a Uday token system (structural, live: hex-based
Uday blue scale replacing upstream's oklch scale, `.dark` block). Ours
carried upstream's accessibility adjustments that MODIFY tokens the redesign
redesigned — NOT silently dropped, logged here as design-line follow-ups
(stage 3 typography is next on the redesign line):
- `--color-faint`: upstream@10-16 moved stone-400 → stone-500.
- `--color-foreground`: stone-950 → stone-900 ("softens the black; 17.9:1 on
  white vs 19.8:1" — a WCAG contrast comment).
- `--color-border-form` / `--color-border-form-active`: NEW form-control
  boundary tokens (WCAG 1.4.11 non-text contrast, 3:1 on the field
  background) — genuinely additive; worth having when the design line
  touches form controls.

## Second-merge log — navigation cluster + home + admin routes (final batch)

The remaining 8 conflicted files, resolved under the recorded union rule
(structure toward main; re-apply ours' lingui; ours' features main never
had survive):

- **AppContentLayout.tsx** — main's seamless `AppContentInnerWrapper`
  (stage-1b shell) + OURS' stable-outlet skeleton (the always-present
  wrapper divs with the `"contents"` display trick). NOT cosmetic: ours'
  test ("keeps the outlet mounted across every transition between layout
  states") proves main's redesign REMOUNTS the route outlet whenever
  `contentWidth` transitions undefined↔set — losing scroll state and SWR
  caches. The union keeps main's visual with ours' guarantee; the test is
  green. Ours' TopBanners superset wrapper renders main's
  SubscriptionEndBanner inside it (banner slot). `key={owner.sId}` on
  CommandPalette kept (ours). PRODUCT_NAME document title (main's
  mechanism) over ours' literal.
- **Navigation.tsx** — both imports (ours' useLingui + main's isManager);
  getAdminSectionHref moved to config.ts (below) with ours' 3-arg shape;
  Navigation.tsx computes hasManagedGroups via useAuth + scope.
- **NavigationSidebar.tsx** — main's rail-panel version verbatim (base's
  pill-tab structure was ours' side; main's redesign supersedes). IsMobile
  prop and ToggleNavigationSidebarButton dropped with main.
- **AppStatusBanner.tsx** — merged file had only ours' `StatusBanners`;
  main renamed it `SidebarBanners` and added the BYOK plan-code
  info-variant. Union: ours' lingui bodies kept, export renamed to
  SidebarBanners (main's name, main's NavigationSidebar imports it),
  `subscription` threaded into UnhealthyCredentialsBanner with main's
  FREE_BYOK_TRANSITIONING info/warning variant. TopBanners.tsx import
  updated.
- **navigation/config.ts** — main's structure + signatures (6-arg
  getTopNavigationTabs + canManageAgents/canCreateSkill) with OURS' lingui
  `t: Translate` threaded as the last param and every label wrapped in
  `t(msg\`...\`)` (29 wraps). Fork grafts onto main's admin nav: the
  Credits item (`/credits` wallet — main's tip still points /usage which
  this fork redirects to /credits; group-manager gating
  `!hasManagerRole && !hasManagedGroups`), the Automations item (fork-added
  post-fork, page survives in the route table; Clock icon), members gating
  `!hasManagerRole && !hasManagedGroups`, the hasManagedGroups OR in the
  admin-sidebar early-return, and ours' exported `getAdminSectionHref`
  (main's routes incl. identity-and-provisioning + ours'
  hasManagedGroups→credits fallback; group managers keep an admin entry
  point). Main's "usage" item replaced by ours' credits item (main's tip
  predates the fork's rename). PieChart01 import dropped.
- **navigation/config.test.ts** — whole-file AA. Unified: main's suite
  verbatim (helpers gained `t: translate`) + ours' surviving fork tests
  rewritten to main's section structure (group-manager credits/members/
  governance; plain-user hidden sidebar; automations-for-managers; the
  getAdminSectionHref credits-linking test verbatim). Ours'
  spend/platform-IA and analytics-consumption describes dropped with the
  structure they asserted. 20/20 green.
- **SidebarMenu.tsx** — main's redesign verbatim (search pods, flat
  sections, YAML upload) + ours' lingui re-applied: 5 useLingui hooks, 25
  t-wraps (labels, toasts, date-bucket map via RELATIVE_DATE_BUCKET_LABELS).
  Ours' tabbed/UnifiedSearchNav evolution superseded by main's live
  redesign. Toast DESCRIPTIONS with interpolation left English (logged
  i18n follow-up); titles wrapped.
- **ConversationContainer.tsx** — home screen: ours' discovery-home
  feature (OptInLine, isDiscoveryHomepage hero wrappers, teaser +
  DiscoverContainer with ours' InputBarContext single-agent/skill wiring)
  spliced INTO main's approved home (soft wash, UserMenu anchor — nav is
  closed on home, ActivationNextSteps in the header, ⌘K/@ hints before the
  suggestion card). The agents strip (AgentBrowserContainer) dropped with
  the earlier stage-2 deletion of its component; its helpers
  (chatWithEntranceStyle, useAgentsSectionVisibility) removed as dead.
  Ours' hint placement follows main's order (composer → hints).
- **UserSettingsPopover.tsx** — both sides' sections survive in the merged
  body (ours' fonts/roles + main's UserToolsTable/WhatsApp toggle); imports
  union; main's WhatsAppNotificationToggle placed above ours'
  notif.status-error block + status-gated render (ours' robustness).
- **adminRoutes.tsx (SPA)** — main's dedicated-page architecture verbatim
  (APIKeys/Providers/Secrets/Sandbox/SelfImprovingSkills/CostDashboard/
  WorkspaceSettings/IdentityProvisioning pages, cost behind
  RequireFeatureFlagLayout) + ours' fork routes grafted: PeopleRoute-gated
  members (group managers), CreditsRoute + /credits + /usage→credits
  redirect, analytics/consumption + automations subroutes, /brand alias.
  Ours' tabbed DevelopersPage/SecurityPage/ModelsPage/IntegrationsPage
  routes dropped with main's IA; their components remain (unrouted).

### Silent-deletion repairs (the auto-merge's delete-beats-unchanged class)

Ours deleted base files that main kept unmodified; the auto-merge silently
took OURS' deletions while main's consumers still referenced them.
Restored from MERGE_HEAD: 31 components/lib files (agent_builder contexts,
SidebarSearch, workspace analytics charts + settings sections, six MCP
server dirs' index/tools/metadata, activation trigger, publishing
restrictions, RegionContext, two moonshot endpoints, takeaway-evals types,
types/labs) + the whole `front/temporal/project_task/` dir + seven admin
pages + NetworkSection. Three gone-everywhere consumers repaired by
restoring from upstream@851fba0b73: `lib/api/sandbox/instrumentation.ts`,
`logger/tracer.ts`, `types/dfs.ts` (first-merge leftovers — Q2 deleted the
dfs PRODUCT; the dfsObjectId column typing is load-bearing for
space_resource).

### Cross-file consistency fixes surfaced by the gate

- `admin/db.ts`: stale `ActivationNudgeModel` registry entry (ours deleted
  the model per upstream #30099; main's registry line survived the
  auto-merge) — removed; the merged registry keeps main's cost + WhatsApp
  additions.
- `mcp_internal_actions/constants.ts`: duplicated
  `WORKSPACE_ANALYTICS_SERVER` import (ours' grouped + main's standalone
  survived the auto-merge) — deduped; orphaned WORKDAY import removed.
- `lib/api/assistant/messages.ts`: missing closing brace after
  `return mentionsById;` (union seam) — restored; the mention map callback
  got an explicit `return null` (biome useIterableCallbackReturn).
- `poke/temporal/activities.test.ts`: glued
  `deleteConversationsActivity,import {` line — repaired into the
  activities import block.
- `sparkle/babel.esm.json`: dropped `bugfixes` + `useSpread` options
  (removed in Babel 8; default/always-on in ≥7.9 — semantically identical).

### Residual state at commit (the honest numbers)

- **tsgo (front, via tsconfig.zcheck.json mapping @uday-tt/* to THIS
  worktree's packages): 709 errors across 342 files** — the auto-merge debt
  of ~700 line-merged files (both sides' signatures evolved), on top of the
  first merge's known residuals. Classes: TS2305 missing exports (ours'
  i18n email renderer, analytics hooks), TS2339/2345/2322/2740 consumer
  mismatches. This is the branch's known-debt list for the fix-forward pass
  BEFORE T11's merge to main; the navigation/home/admin surfaces this
  session resolved are green.
- **vitest**: AppContentLayout (outlet stability) + unified navigation
  config suite 21/21 GREEN via `vite.zcheck.mjs` (aliases @uday-tt/sparkle
  + @sparkle/* to the worktree's sources; the shared node_modules resolves
  them to another checkout's stale builds).
- **biome**: all 15 touched files clean. **Brand audit**: exit 0.

### Local gate plumbing (untracked, excluded via .git/info/exclude)

`front/tsconfig.zcheck.json` (tsgo: @uday-tt/* → worktree dist
declarations) and `front/vite.zcheck.mjs` (vitest: the same packages →
worktree sources + inline). The worktree's `front/node_modules` is a thin
real dir (@uday-tt + .bin symlinks; other deps resolve up to the shared
roots). Sparkle's dist was rebuilt from the merged sources (985 modules;
Babel 7.x pair pinned — see the babel.esm.json note).
