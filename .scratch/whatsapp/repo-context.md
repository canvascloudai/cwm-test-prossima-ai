# Repo context for the WhatsApp integration (what already exists to build on)

As of 2026-11-12. Produced by repo exploration (companion to `research.md`, the WhatsApp
docs research). This fork re-brands Dust as "Uday" but architecture is unchanged. Stack:
`front/` (Next.js SPA + front lib), `front-api/` (Hono HTTP API), `connectors/` (Express +
connector temporal workers), `core/` (Rust runtime incl. the OAuth token service).

---

## 1. Notifications pipeline today — Novu, code-defined workflows

There is no hand-rolled email sender; everything goes through **Novu**.

- **Workflow definitions** — `front/lib/notifications/workflows/`:
  - `conversation-unread.ts` — the main one (unread messages + mentions + new pod
    conversation). `conversationUnreadWorkflow` (L301) with steps: `step.inApp` (L331),
    `step.chat` "slack-notification" (L379 — the existing chat-channel push, the closest
    precedent for a WhatsApp push channel), `step.digest` (L451, keyed
    `workspace-<id>-unread-conversations`), `step.email` (L470).
    `triggerConversationUnreadNotifications` (L672) filters participants by notify
    preference (`all_messages` / `only_mentions` / `never`, L652-670) and fires
    `novuClient.triggerBulk`.
  - Others: `activation-new-conversation.ts`, `agent-message-feedback.ts` (digest;
    template `email-templates/agent-message-feedback-digest.tsx`),
    `agent-suggestions-ready.ts`, `skill-suggestions-ready.ts`, `pod-added-as-member.ts`,
    `manual-action-required.ts`, `balance-threshold-reached.ts`,
    `programmatic-cap-reached.ts`, `provider-credential-updated.ts`,
    `seat-auto-upgraded.ts`, `upgrade-request-created.ts`, `user-awu-cap-reached.ts`.
  - Email rendering: `front/lib/notifications/email-templates/` (`_layout.tsx` etc.).
- **Serving endpoint**: Novu calls back into `/api/novu` —
  `front-api/routes/novu/index.ts` mounts all workflows via `NovuRequestHandler`
  (workflows array L65).
- **Client + Slack chat-channel bootstrap**: `front/lib/notifications/index.ts` —
  `getNovuClient` (novu-client.ts), `ensureSlackNotificationsReady` (L264) auto-provisions
  a Novu "chat" channel connection from the workspace `slack_bot` token (`getSlackToken`
  L134 → connector → OAuthAPI access token). A WhatsApp channel would be an analogous
  Novu chat-channel integration, or a direct push step.
- **Temporal plumbing**: agent loop completion enqueues
  `front/temporal/notifications_queue/` — `workflows.ts`
  (`sendUnreadConversationNotificationWorkflow`, 30s delay), `activities.ts:11` →
  `triggerConversationUnreadNotifications`. Kicked off from
  `front/temporal/agent_loop/activities/notification.ts:10` (also
  `activationNewConversationNotification` L35). Worker registered as
  `notifications_queue` in `front/temporal/worker_registry.ts:65`.
- **Mentions**: `front/temporal/mentions_queue/` post-processes @mentions in agent
  messages; `mentions_count_queue` counts them. Frontend DOM events (not notifications)
  in `front/lib/notifications/events.ts`.
- **User preferences**: `front/types/notification_preferences.ts`, API at
  `front-api/routes/w/[wId]/me/slack-notifications.ts`, SPA SWR
  `front/lib/swr/notifications.ts`.

**Where WhatsApp slots in**: a new `step.chat`-like step in `conversation-unread.ts` (or a
dedicated workflow file in the same pattern, registered in `routes/novu/index.ts`), plus a
readiness/bootstrap helper mirroring `ensureSlackNotificationsReady`.

## 2. Tasks / pod task section — EXISTS (but has NO mention/notification events)

Pods have a full Tasks ("todos") feature:

- **Data model**: `front/lib/resources/storage/models/project_task.ts` —
  `ProjectTaskModel` (L140) with `userId` (assignee FK, nullable), `createdByType`
  (user|agent), `category` (`to_do`/`to_know`), `status`
  (`todo`/`in_progress`/`done` — `front/types/project_task.ts:4-8`), `dueAt`, `priority`
  (P0-P3), `agentInstructions`; plus `ProjectTaskVersionModel` (L264),
  `ProjectTaskConversationModel` (L343), `ProjectTaskSourceModel` (L419; sources incl.
  slack/notion/gdrive/github…). **No tags** — assignee/category/priority only.
- **Resource layer**: `front/lib/resources/project_task_resource.ts` (assignee hydration
  L258-330) and `project_task_state_resource.ts`.
- **API routes**: `front-api/routes/w/[wId]/project_tasks/` (list/create at `index.ts`,
  item ops at `[taskSId]/index.ts`), seeding at `pods/[podId]/tasks/seed.ts`.
- **Agent tools**: an internal MCP server ALREADY exists —
  `front/lib/api/actions/servers/pod_tasks/` with `metadata.ts` (`list_tasks`,
  `create_tasks`, `update_tasks`, `start_task_agent`; note the `dueWithinHours` filter on
  `list_tasks` L44-54, purpose-built for deadline/reminder scans) and `tools/index.ts`.
- **UI**: `front/components/pod/tasks/` (PodTasksTab, EditableTaskItem, …) and
  `front/components/assistant/conversation/space/conversations/project_tasks/`.
- **Background**: `front/temporal/project_task/` — a per-pod durable
  `projectTodoWorkflow` (hourly analyze + merge of suggested tasks;
  `front/lib/project_task/analyze_document/`, `merge_into_project.ts`).

**Events on mention/assignment: NONE.** No Novu trigger, no notification call anywhere in
`project_task_resource.ts`, `front/lib/project_task/`, or the project_tasks API routes.
Task notifications need a NEW event source — e.g. a hook in the update route / resource,
or a scan in the existing hourly `projectTodoWorkflow` loop (which already supports
on-demand signals). Note: "tagged in a task" in product terms maps to **assignment
(`userId`)** — there is no @mention inside tasks today, only assignees. Also note: the
user model must hold a **phone number** for WhatsApp delivery — no such field exists
today (worth confirming in the grilling session; identity binding is a first-class design
question).

## 3. Slack two-way chat precedent (the architecture Phase 2 mirrors)

End-to-end flow:

1. **Ingress webhook**: Slack posts to the connectors Express server —
   `app.post("/webhooks/:webhook_secret/slack_bot", ...)`
   (`connectors/src/api_server.ts:183`; also `/slack`, `/slack_interaction`,
   `/slack_bot_interaction`). Handler:
   `connectors/src/api/webhooks/webhook_slack_bot.ts` — answers `url_verification`, then
   maps `team_id → SlackConfigurationResource.listForTeamId(team_id, "slack_bot")`
   (workspace mapping) and dispatches via `handleChatBot`.
2. **`handleChatBot`**: `connectors/src/api/webhooks/slack/utils.ts:140` — extracts
   message/channel/user/ts, responds 200 IMMEDIATELY (Slack retry avoidance, L200),
   Redis rate-limits per actor (L207), then calls `botAnswerMessage`.
3. **Token/workspace mapping**: connector row `slack_bot` holds `connectionId`; token
   fetched from core OAuthAPI — `getSlackAccessToken(connectionId)`
   (`connectors/src/connectors/slack/lib/slack_client.ts:281`);
   workspace↔team binding in `SlackConfigurationResource` (created in
   `connectors/src/connectors/slack_bot/index.ts:43-93`, stores `slackTeamId`).
4. **Conversation cache**: `SlackChatBotMessageModel`
   (`connectors/src/lib/models/slack.ts:202`) — one row per inbound message;
   `threadTs`+`channelId` → `conversationId` is the channel→conversation mapping.
   `answerMessage` (`connectors/src/connectors/slack/bot.ts:776`) looks up the last
   message in the thread (L790-801) to reuse its `conversationId` (L1276-1316:
   `getConversation` → `postUserMessage`, else `createConversation` L1319, then saves
   conversationId back L1340).
5. **Agent invocation**: via the public DustAPI client against front-api with the
   workspace API key + user email/group headers (`bot.ts:954-965`); agent resolution by
   @mention → channel default agent → global default (L1037-1146). Streaming back:
   `streamConversationToSlack`
   (`connectors/src/connectors/slack/chat/stream_conversation_handler.ts:L162`) posts/
   updates Slack messages progressively; `bot.ts:1381` invokes it, then `markAsRead`
   (L1401).
6. **Temporal?** The chat itself is NOT temporal — it runs inline in the connectors API
   server. Temporal (`connectors/src/connectors/slack/temporal/workflows.ts`) is used
   for sync/GC/migrations only. (A channel-with-temporal-worker precedent exists
   elsewhere, e.g. `front/temporal/mentions_queue`.)

## 4. Internal MCP server + OAuth provider pattern (the pattern a "whatsapp" tool server follows)

- **Server declaration**: `front/lib/api/actions/servers/gmail/` — `metadata.ts` exports
  `GMAIL_TOOLS_METADATA` (name/description/zod schema/stake/displayLabels per tool, e.g.
  `send_mail` L221-285) and `GMAIL_SERVER` (L306) with
  `serverInfo.authorization = { provider: "google_drive", supported_use_cases:
  ["personal_actions","platform_actions"], scope: "..." }`. `index.ts` builds an
  in-memory MCP SDK server via `makeInternalMCPServer("gmail")` + `registerTool` per tool.
- **Registry**: `front/lib/actions/mcp_internal_actions/constants.ts` — per-server entry
  (gmail at L441: id, availability, `allowMultipleInstances`, per-tool approval args).
  Surfaced through `InternalMCPServerInMemoryResource` + `MCPServerViewResource`
  (`front/lib/resources/mcp_server_view_resource.ts`; model
  `front/lib/models/agent/actions/mcp_server_view.ts` — view `use_case` enum
  `["platform_actions","personal_actions"]` L97).
- **OAuth provider**: strategy registry `front/lib/api/oauth.ts` (`getProviderStrategy`
  L99; instances L75-77 incl. `GmailOAuthProvider`, `GoogleDriveOAuthProvider`,
  `SlackToolsOAuthProvider`). Provider impls in `front/lib/api/oauth/providers/` (gmail:
  setupUri against accounts.google.com, `access_type=offline`, codeFromQuery/
  connectionIdFromQuery). Provider list `front/types/oauth/lib.ts:32-62` (`OAUTH_PROVIDERS`,
  use cases L11-26). Note the `slack_tools` provider — the pattern of a *tools provider
  distinct from the bot provider* is exactly the whatsapp-tools-vs-whatsapp-bot split
  Phase 1/2 would need.
- **Token resolution at execution**:
  `front/lib/actions/mcp_oauth_access_token.ts:91` `getMCPConnectionAccessToken` → core
  `OAuthAPI.getAccessToken`; personal-vs-workspace connection choice in
  `front/lib/actions/mcp_metadata.ts` `resolveRemoteServerOAuthToken` (~L208; doc comment
  L208-215 explains personal_actions vs platform_actions). Workspace-level connection
  binding: `front/lib/api/oauth/mcp_server_connection_auth.ts`
  (`getWorkspaceOAuthConnectionIdForMCPServer`).
- **Tool execution**: handlers in `front/lib/api/actions/servers/gmail/tools/index.ts`
  receive `{ authInfo, auth, runContext }`; `send_mail` (L978) reads
  `authInfo?.token` (L998) and calls plain `fetch` with Bearer
  (`helpers.ts:306 fetchFromGmail`). Contrast: `servers/pod_tasks/tools/index.ts` runs
  with NO OAuth at all (pod-scoped data).

## 5. External webhook ingress

- **Connectors server (bot channels)**: `connectors/src/api_server.ts:174-222` mounts
  `/webhooks/:webhook_secret/{slack, slack_bot, slack_interaction, slack_bot_interaction,
  notion, github, discord_app, microsoft_teams_bot, firecrawl, teams}` plus
  `/webhooks_router_entries/...`. Rate-limit middleware for `/webhooks` paths
  (L110-125); RAW BODY captured (L103-108) for signature checks — where a
  `/webhooks/:webhook_secret/whatsapp_bot` with Meta's `X-Hub-Signature-256` check would
  mount. A Firebase router (`firebase-functions/slack-webhook-router/`,
  `webhook-router/`) exists for multi-tenant event forwarding with `x-dust-clientid`
  headers (honored in `webhook_slack_bot.ts:80-86`) — the multi-tenant webhook problem
  WhatsApp will ALSO have (one Meta webhook URL per app vs many customer WBAs).
- **front-api (product triggers)**:
  `front-api/routes/v1/w/[wId]/triggers/hooks/[webhookSourceId]/[webhookSourceUrlSecret]/`
  — generic customer-configured webhook sources; processing in
  `front/lib/triggers/webhook.ts`: `checkSignature` (L70; generic HMAC sha1/256/512 by
  configurable header/algorithm), `validateEventSubscription` (L143),
  `processWebhookRequest` (L640).
- **Other front-api webhooks**: `routes/stripe/`, `routes/workos/webhooks/`,
  `routes/novu/` (Novu workflow callback).

## Existing WhatsApp references in the repo

Only two, both inert: a HubSpot tool description mentioning WhatsApp as a channel
(`front/lib/api/actions/servers/hubspot/metadata.ts:709`) and a roadmap note in
`.scratch/uday-gtm/Uday-Product-Brief-and-Target-Accounts.md:78`. No code, provider,
connector, or config exists.

## Integration-seams synthesis

- **Phase 1 (outbound reminder tool)** rides four mature seams at once: declare a
  `whatsapp` internal MCP server exactly like gmail
  (`front/lib/api/actions/servers/whatsapp/{metadata,index,tools}` + registry entry in
  `mcp_internal_actions/constants.ts`), add a `whatsapp` OAuth provider (Embedded Signup
  as the setupUri — see `research.md`) to `front/lib/api/oauth.ts` /
  `front/types/oauth/lib.ts` (or start with API-key credentials via
  `provider_credential`), resolve the stored connection token through
  `mcp_oauth_access_token.ts` / `mcp_metadata.ts` platform-vs-personal logic, and — for
  reminder semantics — point the tool at the existing `pod_tasks` server's `list_tasks`
  (`dueWithinHours` filter already built for this) + `ProjectTaskResource`.
- **Phase 2 (two-way chat)** mirrors Slack: a WhatsApp Cloud API webhook mounted like
  `/webhooks/:webhook_secret/whatsapp_bot` in `connectors/src/api_server.ts` with
  `X-Hub-Signature-256` verified via the raw-body + HMAC pattern already in
  `triggers/webhook.ts`, a `whatsapp_bot` connector storing `connectionId` +
  phone-number→workspace mapping (SlackBotConnectorManager pattern), a per-sender
  `WhatsAppChatMessage`-style cache table copying `SlackChatBotMessageModel`'s
  thread→conversationId trick (for WhatsApp: sender wa_id → conversationId), and agent
  invocation through the same `DustAPI.postUserMessage/createConversation` +
  stream-back loop in `bot.ts` / `stream_conversation_handler.ts`.
- **Task notifications** have no event source today: add either a new Novu workflow
  (registered in `front-api/routes/novu/index.ts`, triggered from the project_tasks
  update path) or a WhatsApp push step alongside the existing Slack notification step —
  plus, critically, a **phone-number field / identity binding** on users that does not
  exist yet.
