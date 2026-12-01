// Fetch mock injected before the SPA bundle (see serve.mjs). Answers /api calls
// with fixtures shaped like the real API; unknown /api paths are logged + 404'd.
(() => {
  const W = "txF19TxDsq";
  const DAY = 86400000;
  const NOW = Date.now();
  const dayAgo = (n) => new Date(NOW - n * DAY).setHours(9 + (n % 8), 10 + (n % 45), 0, 0);
  const params = new URLSearchParams(location.search);
  const variant = params.get("__mock") ?? "untitled";

  const realFetch0 = window.fetch.bind(window);
  const log = (kind, detail) => {
    try {
      realFetch0("/__log.txt", {
        method: "POST",
        keepalive: true,
        body: `${kind}\t${detail}`,
      }).catch(() => {});
    } catch {}
  };
  window.addEventListener("error", (e) =>
    log("window_error", `${e.message} @ ${e.filename}:${e.lineno}`)
  );
  window.addEventListener("unhandledrejection", (e) =>
    log("unhandled_rejection", String(e.reason?.stack ?? e.reason))
  );
  const origError = console.error.bind(console);
  console.error = (...args) => {
    log("console_error", args.map((a) => (a instanceof Error ? a.stack : String(a))).join(" ").slice(0, 2000));
    origError(...args);
  };

  // ---------- fixtures ----------
  const user = {
    sId: "user_avanish",
    id: 1,
    createdAt: NOW - 200 * DAY,
    provider: "google",
    username: "avanish.upadhyay",
    email: "avanish.upadhyay@prossimatech.com",
    firstName: "Avanish",
    lastName: "Upadhyay",
    fullName: "Avanish Upadhyay",
    image: null,
    lastLoginAt: NOW - 60000,
  };

  const user2 = {
    sId: "user_ravi",
    id: 2,
    createdAt: NOW - 160 * DAY,
    provider: "google",
    username: "ravi.verma",
    email: "ravi.verma@avadhrail.in",
    firstName: "Ravi",
    lastName: "Verma",
    fullName: "Ravi Verma",
    image: null,
    lastLoginAt: NOW - 3600000,
  };

  const tags = [
    { sId: "tag_ops", name: "Tender ops", kind: "standard" },
    { sId: "tag_docs", name: "Documents", kind: "standard" },
    { sId: "tag_fin", name: "Finance", kind: "standard" },
  ];

  const workspace = {
    id: 1,
    sId: W,
    name: "Avadhrail Constructions",
    role: "admin",
    segmentation: null,
    whiteListedProviders: null,
    defaultEmbeddingProvider: null,
    regionalModelsOnly: false,
    metadata: {},
    sharingPolicy: "workspace_only",
    metronomeCustomerId: null,
    workOSOrganizationId: "org_test",
  };

  const subscription = {
    sId: "sub_test",
    status: "active",
    trialing: false,
    stripeSubscriptionId: null,
    metronomeContractId: "contract_test",
    startDate: NOW - 120 * DAY,
    endDate: null,
    paymentFailingSince: null,
    requestCancelAt: null,
    plan: {
      code: "PRO_PLAN_SEAT_29",
      name: "Pro",
      trialPeriodDays: 0,
      isByok: false,
      isAuditLogsAllowed: false,
      hasAdvancedModelAccess: true,
      limits: {
        assistant: {
          isSlackBotAllowed: false,
          maxMessages: -1,
          maxMessagesTimeframe: "lifetime",
          maxAwuCredits: -1,
          maxAwuCreditsTimeframe: "month",
          isDeepDiveAllowed: true,
        },
        connections: {
          count: -1, isConfluenceAllowed: true, isSlackAllowed: true, isNotionAllowed: true,
          isGoogleDriveAllowed: true, isGithubAllowed: true, isIntercomAllowed: true,
          isWebCrawlerAllowed: true, isSalesforceAllowed: true,
        },
        dataSources: { count: -1, documents: { count: -1, sizeMb: -1 } },
        users: { maxUsers: -1, maxFreeUsers: -1, maxLifetimeFreeUsers: -1, isSSOAllowed: true, isSCIMAllowed: true },
        vaults: { maxVaults: -1 },
        capabilities: { images: { maxImagesPerWeek: -1 } },
        canUseProduct: true,
      },
    },
  };

  const perms = {
    space: ["read", "create", "edit", "delete", "administrate"],
    agent: ["read", "create", "edit", "publish", "delete"],
    skill: ["read", "create", "edit", "publish", "delete"],
    frame: ["read", "create", "edit", "publish", "invite", "delete"],
    billing: ["admin"],
    security: ["admin"],
    models_tier: ["read"],
    uday_app: ["read", "create", "edit"],
  };

  const av = (n) => `/static/systemavatar/${n}`;

  const defaultInstructions = `You are ireps-scout, the tender scout for Avadhrail Constructions.

Every run:
1. Read the tender ledger from memory and skip anything already reported.
2. Search IREPS and the listed railway portals for new or amended tenders.
3. Report only what is new: tender number, title, value, due date, one-line fit note.
4. Append each reported tender to the ledger.`;

  const mkAgent = (o) => ({
    id: o.id,
    versionCreatedAt: new Date(NOW - (o.days ?? 5) * DAY).toISOString(),
    sId: o.sId,
    version: o.version ?? 3,
    versionAuthorId: 1,
    instructions: o.instructions ?? (o.scope === "global" ? null : defaultInstructions),
    instructionsHtml: null,
    model: o.model ?? { providerId: "bedrock", modelId: "glm-5", temperature: 0.7 },
    status: o.status ?? "active",
    scope: o.scope ?? "visible",
    userFavorite: !!o.fav,
    name: o.name,
    description: o.description,
    pictureUrl: o.pic,
    lastAuthors: o.authors ?? ["Avanish Upadhyay"],
    editors: o.editors ?? (o.scope === "global" ? [] : [user, user2]),
    usage: {
      messageCount: o.msgs ?? 12,
      conversationCount: Math.max(1, Math.round((o.msgs ?? 12) / 4)),
      userCount: 1,
      timePeriodSec: 2592000,
    },
    feedbacks: o.feedbacks ?? (o.scope === "global" ? undefined : { up: Math.max(1, Math.round((o.msgs ?? 12) / 15)), down: 0 }),
    maxStepsPerRun: 20,
    tags: o.tags ?? [],
    templateId: null,
    visualizationEnabled: false,
    requestedGroupIds: [],
    requestedSpaceIds: o.spaceIds ?? (o.scope === "global" ? [] : ["spcAvadh01"]),
    canRead: true,
    canEdit: o.canEdit ?? true,
  });

  const agents = [
    mkAgent({
      id: 900, sId: "uday", scope: "global", name: "Uday",
      description: "The default Uday agent.",
      pic: av("uday_avatar_full.png"), authors: [], msgs: 0, canEdit: false,
    }),
    mkAgent({
      id: 901, sId: "epBKD2Hu47", name: "IREPS_Tender_Tracker", fav: true, msgs: 184, days: 1,
      description: "Fetches any website with a real browser, including logged-in sites, and tracks new IREPS tenders.",
      pic: av("gpt5_avatar_full.png"), tags: [tags[0]], feedbacks: { up: 14, down: 1 },
    }),
    mkAgent({
      id: 902, sId: "irepsScout6", name: "ireps-scout", fav: true, msgs: 142, days: 0.1,
      description: "Scouts IREPS and railway portals for new tenders, e-mail and portal both, and reports only what is new.",
      pic: av("claude_avatar_full.png"), tags: [tags[0]], feedbacks: { up: 19, down: 0 },
    }),
    mkAgent({
      id: 903, sId: "docColl01", name: "doc-collector", msgs: 96, days: 2,
      description: "Emails a person to request a document and files it automatically when they reply.",
      pic: av("drive_avatar_full.png"), tags: [tags[1]], feedbacks: { up: 8, down: 0 },
    }),
    mkAgent({
      id: 904, sId: "bidDesk01", name: "bid-desk", msgs: 77, days: 3,
      description: "Keeps the bid pipeline moving: drafts cover letters, chases EMDs and flags missing paperwork.",
      pic: av("gemini_avatar_full.png"), tags: [tags[0]], feedbacks: { up: 6, down: 1 },
    }),
    mkAgent({
      id: 905, sId: "pricing01", name: "pricing-analyst", msgs: 61, canEdit: false, days: 4,
      description: "Builds comparative price sheets from uploaded quotes and highlights the best value.",
      pic: av("deepseek_avatar_full.png"), tags: [tags[2]], feedbacks: { up: 5, down: 0 }, editors: [user2],
    }),
    mkAgent({
      id: 906, sId: "standup01", name: "daily-standup", msgs: 44, canEdit: false, days: 5,
      description: "Posts a short standup summary of tender progress every morning at 9.",
      pic: av("slack_avatar_full.png"), feedbacks: { up: 4, down: 0 }, editors: [user2],
    }),
    mkAgent({
      id: 907, sId: "ingest001", name: "tender-ingest", msgs: 23, days: 7,
      description: "Reads incoming tender PDFs and extracts scope, eligibility and key dates.",
      pic: av("notion_avatar_full.png"), tags: [tags[1]], feedbacks: { up: 3, down: 0 },
    }),
    mkAgent({
      id: 908, sId: "opsCopilot", name: "Ops-Copilot", msgs: 9, days: 14,
      description: "General operations helper for scheduling, follow-ups and internal notes.",
      pic: av("github_avatar_full.png"), feedbacks: { up: 1, down: 0 },
    }),
    mkAgent({
      id: 909, sId: "helper", scope: "global", name: "Uday Helper", msgs: 0, canEdit: false,
      description: "Helps you use the product.",
      pic: av("helper_avatar_full.png"), authors: [],
    }),
  ];

  const archivedAgents = [
    mkAgent({
      id: 910, sId: "legacyRail1", name: "ireps-v1-legacy", status: "archived", msgs: 0, days: 45,
      description: "Early IREPS scraper prototype superseded by ireps-scout.",
      pic: av("mistral_avatar_full.png"), tags: [tags[0]], feedbacks: { up: 2, down: 1 },
    }),
    mkAgent({
      id: 911, sId: "oldQuotes1", name: "quote-parser-old", status: "archived", msgs: 0, days: 60,
      description: "Previous quote extraction helper replaced by pricing-analyst.",
      pic: av("openai_avatar_full.png"), tags: [tags[2]], feedbacks: { up: 1, down: 0 },
    }),
  ];

  const titled = [
    "Tender pipeline — weekly check",
    "GST certificate — Ravi Metals",
    "Comparative sheet — Kumar Fabricators",
    "EMD cover letter for 2026_RAIL_7741",
    "Corrigendum check on 2026_DFC_3387",
    "Bid-desk handover notes",
    "Summarise the pre-bid meeting minutes",
    "Reminder schedule for open tenders",
    "Tech proposal — Metro line 7",
    "IREPS login relay test",
    "Draft the supplier follow-up mail",
    "Pricing sheet review",
    "Weekly ops digest",
  ];
  const mkConv = (i, createdMs) => ({
    sId: `conv${String(i).padStart(4, "0")}`,
    title: variant === "titled" ? titled[i % titled.length] : i < 3 ? titled[i] : null,
    created: createdMs,
    updated: createdMs + 120000,
    lastReadMs: createdMs + 120000,
    unread: false,
    actionRequired: false,
    hasError: false,
    isRunningAgentLoop: false,
    metadata: {},
    requestedSpaceIds: [],
    spaceId: null,
    triggerId: null,
    nextWakeupAt: null,
  });
  // Today (3), yesterday (2), earlier this month (4), last month (11).
  const convs = [
    ...[0, 1, 2].map((i) => mkConv(i, new Date(NOW).setHours(8 + i * 3, 5 + i * 7, 0, 0))),
    ...[3, 4].map((i) => mkConv(i, dayAgo(1 + (i - 3)))),
    ...[5, 6, 7, 8].map((i) => mkConv(i, dayAgo(3 + (i - 5) * 3))),
    ...Array.from({ length: 11 }, (_, k) => mkConv(9 + k, dayAgo(16 + k))),
  ];

  const spaces = [
    { sId: "spcSys0001", name: "System", kind: "system", isRestricted: true, managementMode: "manual", groupIds: [], createdAt: NOW - 90 * DAY, updatedAt: NOW - 90 * DAY },
    { sId: "spcGlobal99", name: "Company data", kind: "global", isRestricted: false, managementMode: "manual", groupIds: [], createdAt: NOW - 90 * DAY, updatedAt: NOW - 90 * DAY },
    { sId: "spcAvadh01", name: "Avadhrail Tender Operations", kind: "regular", isRestricted: false, managementMode: "manual", groupIds: [], createdAt: NOW - 90 * DAY, updatedAt: NOW - DAY },
    { sId: "spcFinReg4", name: "Finance & Purchase", kind: "regular", isRestricted: true, managementMode: "manual", groupIds: ["grp_fin"], createdAt: NOW - 40 * DAY, updatedAt: NOW - 5 * DAY },
    { sId: "spcBidDsk2", name: "Bid Desk", kind: "project", isRestricted: false, managementMode: "manual", groupIds: [], createdAt: NOW - 60 * DAY, updatedAt: NOW - 2 * DAY },
    { sId: "spcFinance3", name: "Finance & Purchase", kind: "project", isRestricted: true, managementMode: "manual", groupIds: ["grp_fin"], createdAt: NOW - 40 * DAY, updatedAt: NOW - 5 * DAY },
  ];

  const agentRefs = agents
    .filter((a) => a.scope !== "global")
    .map((a) => ({ sId: a.sId, name: a.name, pictureUrl: a.pictureUrl }));

  // ---------- skills fixtures ----------
  const mkSkill = (o) => ({
    id: o.id,
    sId: o.sId,
    createdAt: o.udayProvided ? null : NOW - (o.createdDays ?? 30) * DAY,
    updatedAt: o.udayProvided ? null : NOW - (o.updatedDays ?? 1) * DAY,
    editedBy: o.udayProvided ? null : 1,
    status: o.status ?? "active",
    name: o.name,
    agentFacingDescription: o.desc,
    userFacingDescription: o.desc,
    icon: o.icon ?? null,
    source: o.udayProvided ? null : "web_app",
    sourceMetadata: null,
    reinforcement: "off",
    selfImprovementLock: false,
    selfImprovementCostsCapMicroUsd: null,
    selfImprovementCostsCapAwuCredits: null,
    requestedSpaceIds: o.udayProvided ? [] : ["spcAvadh01"],
    fileAttachments: [],
    canWrite: !o.udayProvided,
    canAdministrate: !o.udayProvided,
    isDefault: !!o.udayProvided,
    availability: o.udayProvided ? "users_and_agents" : "workspace_users",
    instructions: o.instructions ?? `Follow the ${o.name} procedure consistently on every invocation.`,
    instructionsHtml: null,
    tools: [],
    relations: {
      usage: {
        count: o.usedBy ?? 2,
        agents: agentRefs.slice(0, Math.min(o.usedBy ?? 2, agentRefs.length)),
        skills: [],
      },
      editors: o.udayProvided ? null : [user, user2],
      editedByUser: o.udayProvided ? null : user,
      childSkills: [],
    },
  });

  const activeSkills = [
    mkSkill({ id: 501, sId: "skl_tender_tbl", name: "tender-table", desc: "Update and query the Tender Table using its fixed column schema.", usedBy: 4, updatedDays: 0.1 }),
    mkSkill({ id: 502, sId: "skl_email_dig", name: "email-digest", desc: "Turn a Gmail search into a short digest with links back to each thread.", usedBy: 3, updatedDays: 1 }),
    mkSkill({ id: 503, sId: "skl_cite_src", name: "cite-sources", desc: "Always cite web sources with numbered references.", usedBy: 2, updatedDays: 3 }),
    mkSkill({ id: 504, sId: "skl_mtg_notes", name: "meeting-notes", desc: "Format meeting transcripts into decisions, owners and actions.", usedBy: 1, updatedDays: 7 }),
    mkSkill({ id: 505, sId: "frames", name: "doc-reader", desc: "Read PDFs, sheets and documents page by page.", usedBy: 6, udayProvided: true }),
    mkSkill({ id: 506, sId: "go_deep", name: "web-browse", desc: "Open and read live web pages, including logged-in sites.", usedBy: 5, udayProvided: true }),
  ];

  const suggestedSkills = [
    mkSkill({ id: 511, sId: "skl_sug_prop", status: "suggested", name: "Draft a proposal boilerplate", desc: "Seed every bid with your standard scope, terms and certificates.", usedBy: 0 }),
    mkSkill({ id: 512, sId: "skl_sug_quot", status: "suggested", name: "Compare quotes", desc: "Line up vendor quotations and highlight the best value.", usedBy: 0 }),
    mkSkill({ id: 513, sId: "skl_sug_sign", status: "suggested", name: "Chase signatures", desc: "Email the signatories and nudge them until the document is signed.", usedBy: 0 }),
  ];

  const archivedSkills = [
    mkSkill({ id: 521, sId: "skl_arc_old", status: "archived", name: "legacy-pdf-ocr", desc: "Deprecated OCR wrapper replaced by built-in doc-reader.", usedBy: 0, updatedDays: 40 }),
  ];

  // ---------- MCP servers & views fixtures ----------
  const mkMcpServerWithView = ({ serverSId, viewSId, name, description, icon, spaceId = "spcAvadh01" }) => {
    const server = {
      sId: serverSId,
      name,
      version: "1.0.0",
      description,
      icon,
      authorization: null,
      tools: [],
      availability: "manual",
      allowMultipleInstances: false,
      documentationUrl: null,
    };
    const view = {
      id: Number(viewSId.replace(/\D/g, "")) || 100,
      sId: viewSId,
      name,
      description,
      createdAt: NOW - 30 * DAY,
      updatedAt: NOW - DAY,
      spaceId,
      serverType: "internal",
      server,
      oAuthUseCase: "platform_actions",
      editedByUser: { editedAt: NOW - DAY, fullName: user.fullName, imageUrl: null, email: user.email, userId: user.sId },
    };
    return { server: { ...server, views: [view] }, view };
  };

  const mcpEntries = [
    mkMcpServerWithView({ serverSId: "ims_bnZYnmhR7O", viewSId: "msv_gmail272", name: "Gmail", description: "Read, search and send emails from the workspace Gmail account.", icon: "GmailLogo" }),
    mkMcpServerWithView({ serverSId: "ims_FLGNX2Kv43", viewSId: "msv_webses01", name: "Web session", description: "Logged-in browsing for IREPS and railway tender portals.", icon: "ActionGlobeAltIcon" }),
    mkMcpServerWithView({ serverSId: "ims_oDldr7x6UM", viewSId: "msv_memory01", name: "Agent memory", description: "Persistent tender ledger across conversations.", icon: "ActionBrainIcon" }),
    mkMcpServerWithView({ serverSId: "ims_ARsg16H979", viewSId: "msv_sheets01", name: "Google Sheets", description: "Update and query tracked tender spreadsheets.", icon: "GoogleSpreadsheetLogo" }),
  ];

  // ---------- Spaces data sources & views fixtures ----------
  const editedByAvanish = { editedAt: NOW - 2 * DAY, fullName: user.fullName, imageUrl: null, email: user.email, userId: user.sId };
  const mkDsv = ({ id, sId, spaceId, category, name, description, provider = null, syncMinAgo = 5, usedBy = 3 }) => ({
    id,
    sId,
    spaceId,
    category,
    kind: "default",
    parentsIn: null,
    createdAt: NOW - 60 * DAY,
    updatedAt: NOW - syncMinAgo * 60000,
    editedByUser: editedByAvanish,
    usage: { count: usedBy, agents: agentRefs.slice(0, usedBy) },
    dataSource: {
      id,
      sId: `ds_${sId}`,
      createdAt: NOW - 60 * DAY,
      name,
      description,
      assistantDefaultSelected: true,
      udayAPIProjectId: "proj_1",
      udayAPIDataSourceId: `uds_${sId}`,
      connectorId: provider ? `conn_${id}` : null,
      connectorProvider: provider,
      editedByUser: editedByAvanish,
      fetchConnectorError: false,
      fetchConnectorErrorMessage: null,
      connector: provider
        ? {
            id: `conn_${id}`,
            type: provider,
            workspaceId: W,
            dataSourceId: `ds_${sId}`,
            lastSyncStatus: "succeeded",
            lastSyncStartTime: NOW - (syncMinAgo + 1) * 60000,
            lastSyncFinishTime: NOW - syncMinAgo * 60000,
            lastSyncSuccessfulTime: NOW - syncMinAgo * 60000,
            firstSuccessfulSyncTime: NOW - 55 * DAY,
            firstSyncProgress: null,
            errorType: null,
            pausedAt: null,
            configuration: {},
          }
        : null,
    },
  });

  const spaceDsvs = {
    managed: [
      mkDsv({ id: 301, sId: "dsv_gdrive1", spaceId: "spcAvadh01", category: "managed", name: "Google Drive", description: "Bid Desk, EMD receipts, vendor profiles", provider: "google_drive", syncMinAgo: 5, usedBy: 3 }),
      mkDsv({ id: 302, sId: "dsv_notion1", spaceId: "spcAvadh01", category: "managed", name: "Notion", description: "Process wiki and rate cards", provider: "notion", syncMinAgo: 60, usedBy: 2 }),
      mkDsv({ id: 303, sId: "dsv_slack1", spaceId: "spcAvadh01", category: "managed", name: "Slack", description: "#tenders channel messages", provider: "slack", syncMinAgo: 12, usedBy: 2 }),
      mkDsv({ id: 304, sId: "dsv_github1", spaceId: "spcAvadh01", category: "managed", name: "GitHub", description: "Bid templates and scripts", provider: "github", syncMinAgo: 35, usedBy: 1 }),
    ],
    folder: [
      mkDsv({ id: 311, sId: "dsv_fld_t26", spaceId: "spcAvadh01", category: "folder", name: "Tenders 2026", description: "74 tender documents", usedBy: 3 }),
      mkDsv({ id: 312, sId: "dsv_fld_vnd", spaceId: "spcAvadh01", category: "folder", name: "Vendor Profiles", description: "31 approved vendors", usedBy: 2 }),
      mkDsv({ id: 313, sId: "dsv_fld_pbm", spaceId: "spcAvadh01", category: "folder", name: "Pre-bid minutes", description: "22 meeting records", usedBy: 1 }),
      mkDsv({ id: 314, sId: "dsv_fld_emd", spaceId: "spcAvadh01", category: "folder", name: "EMD receipts", description: "18 earnest money deposits", usedBy: 2 }),
    ],
    website: [
      mkDsv({ id: 321, sId: "dsv_web_ireps", spaceId: "spcAvadh01", category: "website", name: "ireps.nic.in", description: "Railway tender portal index", provider: "webcrawler", syncMinAgo: 180, usedBy: 2 }),
    ],
  };

  const allDsvs = [...spaceDsvs.managed, ...spaceDsvs.folder, ...spaceDsvs.website];

  const makeRichSpace = (s) => ({
    ...s,
    canWrite: true,
    canRead: true,
    isMember: true,
    isEditor: true,
    members: [
      { ...user, role: "admin" },
      { ...user2, role: "builder" },
    ],
    description: s.sId === "spcAvadh01" ? "Open space · used by 3 agents and 4 skills" : null,
    archivedAt: null,
    todoGenerationEnabled: false,
    lastTodoAnalysisAt: null,
    pinnedFramePath: null,
    categories: {
      managed: { count: spaceDsvs.managed.length, usage: { count: 3, agents: agentRefs.slice(0, 3) } },
      folder: { count: spaceDsvs.folder.length, usage: { count: 3, agents: agentRefs.slice(0, 3) } },
      website: { count: spaceDsvs.website.length, usage: { count: 2, agents: agentRefs.slice(0, 2) } },
      actions: { count: mcpEntries.length, usage: { count: 3, agents: agentRefs.slice(0, 3) } },
    },
  });

  const makeFullAgent = (a) => ({
    ...a,
    actions: a.scope === "global" ? [] : [
      {
        id: 1,
        sId: "act_gmail",
        type: "mcp_server_configuration",
        name: "gmail",
        description: "Read, search and send emails",
        mcpServerViewId: "msv_gmail272",
        internalMCPServerId: "ims_bnZYnmhR7O",
        dataSources: null,
        tables: null,
        childAgentId: null,
        timeFrame: null,
        jsonSchema: null,
        additionalConfiguration: {},
        secretName: null,
        dustAppConfiguration: null,
      },
      {
        id: 2,
        sId: "act_webses",
        type: "mcp_server_configuration",
        name: "web_session",
        description: "Logged-in browsing for IREPS",
        mcpServerViewId: "msv_webses01",
        internalMCPServerId: "ims_FLGNX2Kv43",
        dataSources: null,
        tables: null,
        childAgentId: null,
        timeFrame: null,
        jsonSchema: null,
        additionalConfiguration: {},
        secretName: null,
        dustAppConfiguration: null,
      },
      {
        id: 3,
        sId: "act_mem",
        type: "mcp_server_configuration",
        name: "agent_memory",
        description: "Persistent tender ledger",
        mcpServerViewId: "msv_memory01",
        internalMCPServerId: "ims_oDldr7x6UM",
        dataSources: null,
        tables: null,
        childAgentId: null,
        timeFrame: null,
        jsonSchema: null,
        additionalConfiguration: {},
        secretName: null,
        dustAppConfiguration: null,
      },
      {
        id: 4,
        sId: "act_search",
        type: "mcp_server_configuration",
        name: "search_tenders",
        description: "Search Avadhrail Tender Operations",
        mcpServerViewId: "msv_sheets01",
        internalMCPServerId: "ims_nWqafLPwar",
        dataSources: [
          {
            workspaceId: W,
            dataSourceViewId: "dsv_fld_t26",
            filter: { parents: null, tags: null },
          },
          {
            workspaceId: W,
            dataSourceViewId: "dsv_gdrive1",
            filter: { parents: null, tags: null },
          },
        ],
        tables: null,
        childAgentId: null,
        timeFrame: null,
        jsonSchema: null,
        additionalConfiguration: {},
        secretName: null,
        dustAppConfiguration: null,
      },
    ],
  });

  const sampleTriggers = [
    {
      sId: "trg_Q8Ac4uf35L",
      name: "Weekday tender sweep",
      agentConfigurationId: "irepsScout6",
      editor: 1,
      isEditor: true,
      customPrompt: "Check IREPS and inbox for new tenders since last sweep.",
      naturalLanguageDescription: "Every 30 minutes, 09:00-19:30 IST, Mon-Sat",
      enabled: true,
      status: "enabled",
      kind: "schedule",
      configuration: { type: "cron", cron: "*/30 9-19 * * 1-6", timezone: "Asia/Kolkata" },
      spaceId: null,
      createdAt: NOW - 20 * DAY,
    },
  ];

  const sampleMemories = [
    {
      sId: "mem_001",
      lastUpdated: new Date(NOW - 2 * 3600000).toISOString(),
      content: "LEDGER 2026-11-30: Reported 2026_RAIL_7819 (RVNL Bridge Inspection Drones, ₹4.8 Cr, due Nov 29) and 2026_DFC_3387.",
    },
    {
      sId: "mem_002",
      lastUpdated: new Date(NOW - 2 * DAY).toISOString(),
      content: "REQ OPEN: GST certificate requested from ravi.verma@avadhrail.in on 2026-11-28 (msg_9182).",
    },
  ];

  const podSummary = spaces
    .filter((s) => s.kind === "project")
    .map((s, i) => ({
      space: {
        ...s,
        description: i === 0 ? "Everything about running bids." : null,
        isMember: true,
        isEditor: true,
        archivedAt: null,
        isStarred: i === 0,
      },
      unreadConversations: [],
      nonParticipantUnreadConversations: [],
    }));
  const fullUser = { ...user, workspaces: [workspace] };

  // ---------- routing ----------
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  const notFound = (key) =>
    json({ error: { type: "not_found", message: `mock: no fixture for ${key}` } }, 404);

  function route(pathname, search) {
    const w = `/api/w/${W}`;
    if (pathname === `${w}/auth-context`) {
      return {
        user, workspace, subscription, isAdmin: true, isManager: true,
        featureFlags: [
          "workspace_default_agent", "restricted_spaces_in_input_bar", "labs_edge",
          "trigger_agent_by_email", "conversation_json_export", "uday_agent_gpt_5_6_luna_default",
          "usage_page_read_only", "legacy_billing",
        ],
        isEligibleForTrial: false,
        vizUrl: "",
        providersHealth: { openai: true, bedrock: true, litellm: true },
        workspacePermissions: perms,
      };
    }
    if (pathname === `${w}/tags`) {
      return { tags };
    }
    if (pathname === `${w}/assistant/agent_configurations` && !search.includes("orderType")) {
      const q = new URLSearchParams(search);
      if (q.get("view") === "archived") {
        return { agentConfigurations: archivedAgents };
      }
      return { agentConfigurations: agents };
    }
    const agentMatch = pathname.match(new RegExp(`^${w}/assistant/agent_configurations/([^/]+)(?:/(.*))?$`));
    if (agentMatch) {
      const [, aId, sub] = agentMatch;
      const found = [...agents, ...archivedAgents].find((a) => a.sId === aId);
      if (!sub) {
        return found ? { agentConfiguration: makeFullAgent(found) } : null;
      }
      if (sub === "skills") return { skills: activeSkills.slice(0, 2) };
      if (sub === "editors") return { editors: found?.editors ?? [user, user2] };
      if (sub === "triggers") return { triggers: sampleTriggers.map((t) => ({ ...t, agentConfigurationId: aId })) };
      if (sub === "memories") return { memories: sampleMemories };
      if (sub === "mcp_configurations") return { configurations: [] };
      if (sub === "feedbacks") return { feedbacks: [] };
      if (sub === "history") return { history: found ? [found, { ...found, version: Math.max(1, (found.version ?? 3) - 1), versionCreatedAt: new Date(NOW - 10 * DAY).toISOString() }] : [] };
      if (sub === "suggestions") return { suggestions: [] };
      if (sub === "observability/overview") {
        return {
          activeUsers: 4,
          mentions: { messageCount: found?.usage?.messageCount ?? 142, conversationCount: 38, timePeriodSec: 2592000 },
          feedbacks: { positiveFeedbacks: found?.feedbacks?.up ?? 19, negativeFeedbacks: found?.feedbacks?.down ?? 0, timePeriodSec: 2592000 },
          costs: { totalCostCredits: 1240, avgCostCredits: 8.7, medianCostCredits: 6.2 },
        };
      }
      if (sub === "observability/summary") {
        return { summaryText: "Consistent usage across tender scouting and document follow-ups with 96% positive feedback over the last 30 days." };
      }
      if (sub.startsWith("observability/")) {
        return { points: [], tools: [], skills: [], rows: [], sources: [], versionMarkers: [], buckets: [], documents: [] };
      }
    }
    if (pathname === "/api/templates") {
      return {
        templates: [
          {
            id: 1, sId: "tpl_scout", handle: "tender-scout",
            userFacingDescription: "Scouts railway and infrastructure tender portals and summarizes only new opportunities.",
            pictureUrl: av("claude_avatar_full.png"), tags: ["OPERATIONS", "DATA"],
            visibility: "published", hasSidekickInstructions: true, hasPresetInstructions: true,
          },
          {
            id: 2, sId: "tpl_bid", handle: "bid-desk-assistant",
            userFacingDescription: "Drafts bid cover letters, tracks earnest money deposits, and flags missing compliance paperwork.",
            pictureUrl: av("gemini_avatar_full.png"), tags: ["OPERATIONS", "CONTENT"],
            visibility: "published", hasSidekickInstructions: true, hasPresetInstructions: true,
          },
          {
            id: 3, sId: "tpl_price", handle: "quote-comparator",
            userFacingDescription: "Normalizes vendor quotations into side-by-side comparison tables and highlights the best fit.",
            pictureUrl: av("deepseek_avatar_full.png"), tags: ["FINANCE", "DATA"],
            visibility: "published", hasSidekickInstructions: true, hasPresetInstructions: true,
          },
          {
            id: 4, sId: "tpl_docs", handle: "document-collector",
            userFacingDescription: "Emails stakeholders for required compliance certificates and logs incoming replies.",
            pictureUrl: av("drive_avatar_full.png"), tags: ["OPERATIONS"],
            visibility: "published", hasSidekickInstructions: true, hasPresetInstructions: true,
          },
        ],
      };
    }
    if (pathname === `${w}/models`) {
      const glm5 = {
        providerId: "bedrock", modelId: "glm-5", displayName: "GLM 5",
        contextSize: 200000, recommendedTopK: 32, recommendedExhaustiveTopK: 128,
        largeModel: true, description: "High-capability flagship model hosted on Bedrock.",
        shortDescription: "Flagship reasoning and tool use.", isLegacy: false, isLatest: true,
        generationTokensCount: 8192, supportsVision: false,
        supportedReasoningEfforts: { none: true, light: false, medium: true, high: true },
        minimumReasoningEffort: "none", maximumReasoningEffort: "high", defaultReasoningEffort: "medium",
        regionalAvailability: { "us-central1": true, "europe-west1": true, "ap-southeast-2": true },
        isSelectable: true,
      };
      const glmFlash = {
        ...glm5, modelId: "glm-4-7-flash", displayName: "GLM 4.7 Flash",
        description: "Fast lightweight model for quick tasks.", shortDescription: "Fast & lightweight.",
      };
      return { models: [glm5, glmFlash], defaultModel: glm5 };
    }
    const builderActionsMatch = pathname.match(new RegExp(`^${w}/builder/assistants/([^/]+)/actions$`));
    if (builderActionsMatch) {
      const baseCfg = (viewId) => ({
        mcpServerViewId: viewId,
        dataSourceConfigurations: null,
        tablesConfigurations: null,
        childAgentId: null,
        timeFrame: null,
        jsonSchema: null,
        _jsonSchemaString: null,
        additionalConfiguration: {},
        secretName: null,
        udayAppConfiguration: null,
        udayProject: null,
      });
      return {
        actions: [
          {
            name: "gmail",
            description: "Read, search and send emails from the workspace Gmail account.",
            configuration: baseCfg("msv_gmail272"),
          },
          {
            name: "web_session",
            description: "Logged-in browsing for IREPS and railway tender portals.",
            configuration: baseCfg("msv_webses01"),
          },
          {
            name: "agent_memory",
            description: "Persistent tender ledger across conversations.",
            configuration: baseCfg("msv_memory01"),
          },
        ],
      };
    }
    if (pathname === `${w}/assistant/builder/slack/channels_linked_with_agent`) {
      return { slackChannels: [] };
    }
    if (pathname.startsWith(`${w}/assistant/builder/sidekick/prompt/`)) {
      return "Review this agent's instructions and capabilities and ask how to improve it.";
    }
    if (pathname === `${w}/mcp/views`) {
      return { serverViews: mcpEntries.map((m) => m.view) };
    }
    // Populated thread for conv0000 (message-internals measurement): one user + one agent message.
    const conv0AgentMsg = {
      type: "agent_message",
      sId: "msgm_agt1",
      version: 0,
      rank: 1,
      branchId: null,
      created: convs[0].created + 1000,
      completedTs: convs[0].created + 43000,
      parentMessageId: "msgm_usr0",
      parentAgentMessageId: null,
      status: "succeeded",
      content: "Two tenders moved since Monday. Both are on schedule; no new publications match your profile.\n\n**Next step:** confirm the EMD amount for RAIL_7741 before November 20.",
      chainOfThought: null,
      error: null,
      visibility: "visible",
      richMentions: [],
      completionDurationMs: 42000,
      reactions: [],
      prunedContext: false,
      costCredits: 12.5,
      configuration: {
        sId: agents[0].sId, name: agents[0].name, pictureUrl: agents[0].pictureUrl,
        status: "active", canRead: true,
      },
      citations: {},
      generatedFiles: [],
      activitySteps: [
        { type: "content", content: "Two tenders moved since Monday.", id: "st_c1", step: 0 },
        { type: "action", label: "search_tenders", id: "st_a1", actionId: "act_search", internalMCPServerName: "web_session", toolName: "search_tenders", step: 1 },
      ],
      resolvedModel: null,
      modelResolutionMethod: null,
    };
    const conv0UserMsg = {
      id: 0,
      sId: "msgm_usr0",
      created: convs[0].created,
      type: "user_message",
      visibility: "visible",
      version: 0,
      rank: 0,
      branchId: null,
      user: user,
      mentions: [],
      richMentions: [],
      content: "What's moved on the pipeline since Monday?",
      context: { username: user.username, timezone: "Asia/Kolkata", fullName: user.fullName, email: user.email, profilePictureUrl: null, origin: "web" },
      reactions: [],
      requestedModel: null,
      contentFragments: [],
    };
    const convSubMatch = pathname.match(new RegExp(`^${w}/assistant/conversations/([^/]+)(?:/(.*))?$`));
    if (convSubMatch) {
      const [, cId, sub] = convSubMatch;
      const baseConv = {
        sId: cId, title: "Sidekick conversation", created: NOW, updated: NOW,
        unread: false, actionRequired: false, hasError: false, owner: workspace,
        visibility: "test", content: [], requestedSpaceIds: [], spaceId: null,
        triggerId: null, metadata: {}, isRunningAgentLoop: false,
      };
      const conv0 = {
        id: 1, sId: convs[0].sId, depth: 0, branchId: null,
        title: convs[0].title, created: convs[0].created, updated: convs[0].updated,
        lastReadMs: convs[0].created + 120000,
        owner: workspace, visibility: "private", defaultSaleRole: "none", readOnly: false,
        isRunningAgentLoop: false, unread: false, actionRequired: false, hasError: false,
        requestedSpaceIds: [], spaceId: null, triggerId: null,
        nextWakeupAt: null, metadata: {},
      };
      if (!sub) return { conversation: cId === "conv0000" ? conv0 : baseConv };
      if (sub === "messages") {
        return cId === "conv0000"
          ? { messages: [conv0AgentMsg, conv0UserMsg], hasMore: false, lastValue: null }
          : { messages: [], hasMore: false, lastValue: null };
      }
      if (sub === "participants") return { participants: { users: [user], agents: [] } };
      if (sub === "attachments") return { attachments: [] };
      if (sub === "skills") return { skills: [] };
      if (sub === "tools") return { tools: [] };
      if (sub === "feedbacks") return { feedbacks: [] };
      if (sub === "branches") return { branches: [] };
      if (sub === "actions/blocked") return { blockedActions: [] };
      if (sub === "context-usage") return { contextUsage: { tokensUsed: 0, maxTokens: 200000 } };
      if (sub === "wakeups") return { wakeups: [] };
    }
    if (pathname.startsWith(`${w}/assistant/conversations`) && !pathname.includes("/conversations/")) {
      return { conversations: convs, hasMore: false, lastValue: "" };
    }
    if (pathname === `${w}/spaces`) {
      const q = new URLSearchParams(search);
      const kinds = q.getAll("kind").concat(q.getAll("kinds"));
      if (kinds.length > 0) {
        return { spaces: spaces.filter((s) => kinds.includes(s.kind)) };
      }
      if (q.get("role") === "admin") {
        return { spaces: spaces.filter((s) => ["global", "regular", "system"].includes(s.kind)) };
      }
      return { spaces };
    }
    const spaceMatch = pathname.match(new RegExp(`^${w}/spaces/([^/]+)(?:/(.*))?$`));
    if (spaceMatch) {
      const [, sId, sub] = spaceMatch;
      const sp = spaces.find((s) => s.sId === sId) ?? spaces[2];
      if (!sub) return { space: makeRichSpace(sp) };
      if (sub === "data_source_views") {
        const q = new URLSearchParams(search);
        const cat = q.get("category");
        const list = cat ? (spaceDsvs[cat] ?? []) : allDsvs;
        return { dataSourceViews: list.map((d) => ({ ...d, spaceId: sp.sId })) };
      }
      const dsvMatch = sub.match(/^data_source_views\/([^/]+)$/);
      if (dsvMatch) {
        const dsv = allDsvs.find((d) => d.sId === dsvMatch[1]) ?? allDsvs[0];
        return { dataSourceView: { ...dsv, spaceId: sp.sId }, connector: dsv.dataSource.connector };
      }
      if (sub === "mcp_views") {
        return { serverViews: mcpEntries.map((m) => ({ ...m.view, spaceId: sp.sId })) };
      }
      if (sub === "mcp_views/not_activated") return { serverViews: [] };
      if (sub === "mcp/available") return { servers: [] };
      if (sub === "apps") return { apps: [] };
      if (sub === "webhook_source_views") return { webhookSourceViews: [] };
    }
    if (pathname === `${w}/data_source_views`) {
      return { dataSourceViews: allDsvs };
    }
    if (pathname === `${w}/seats/count`) return { seatsCount: 12 };
    if (pathname === `${w}/members/lookup`) return { users: [user, user2] };
    if (pathname === `${w}/webhook_sources/views`) return { webhookSourceViews: [] };
    if (pathname === `${w}/groups`) return { groups: [] };
    if (pathname === `${w}/mcp`) return { servers: mcpEntries.map((m) => m.server) };
    if (pathname === `${w}/assistant/conversations/spaces`) return { summary: podSummary };
    if (pathname === `${w}/usage-status`) {
      return {
        userNearCreditLimit: false, poolCreditState: "active",
        programmaticCreditStatus: "active", programmaticWarningReached: false,
        balanceThresholdReached: false, userBlockedReason: null,
        canRequestUpgrade: false, hasPendingUpgradeRequest: false, willAutoUpgrade: false,
      };
    }
    if (pathname === "/api/user") return { user: fullUser };
    if (pathname === "/api/kill") return { killSwitches: [] };
    if (pathname === "/api/app-status") return { udayStatus: null, providersStatus: null };
    if (pathname.startsWith("/api/user/metadata/")) return { metadata: null };
    if (pathname === `${w}/mcp/available`) return { servers: [] };
    if (pathname.startsWith(`${w}/mcp/views/jit`)) return { serverViews: [] };
    if (pathname === `${w}/skills`) {
      const q = new URLSearchParams(search);
      const status = q.get("status");
      if (status === "suggested") return { skills: suggestedSkills };
      if (status === "archived") return { skills: archivedSkills };
      return { skills: activeSkills };
    }
    const skillMatch = pathname.match(new RegExp(`^${w}/skills/([^/]+)$`));
    if (skillMatch) {
      const sk = [...activeSkills, ...suggestedSkills, ...archivedSkills].find((s) => s.sId === skillMatch[1]);
      return sk ? { skill: sk } : null;
    }
    if (pathname === `${w}/action-recommendations`) return { recommendations: [] };
    if (pathname === `${w}/welcome`) {
      return { user, isFirstAdmin: true, emailProvider: "google" };
    }
    if (pathname === `${w}/verified-domains`) return { verifiedDomains: [] };
    if (pathname === `${w}/seats/availability`) return { hasAvailableSeats: true, availableSeats: 5 };
    if (pathname === `${w}/subscriptions/pricing`) return { perSeatPricing: null };
    if (pathname === `${w}/provisioning-status`) return { isProvisioningEnabled: false, hasSCIMDirectory: false };
    if (pathname === `${w}/members/search`) {
      const members = [
        { ...user, workspace: { ...workspace, role: "admin" }, workspaces: [{ ...workspace, role: "admin" }], role: "admin", origin: "invited", seatType: "pro" },
        { ...user2, workspace: { ...workspace, role: "builder" }, workspaces: [{ ...workspace, role: "builder" }], role: "builder", origin: "invited", seatType: "pro" },
        {
          sId: "user_priya", id: 3, createdAt: NOW - 120 * DAY, provider: "google",
          username: "priya.nair", email: "priya.nair@avadhrail.in",
          firstName: "Priya", lastName: "Nair", fullName: "Priya Nair", image: null, lastLoginAt: NOW - 7200000,
          workspace: { ...workspace, role: "builder" }, workspaces: [{ ...workspace, role: "builder" }], role: "builder", origin: "invited", seatType: "pro",
        },
        {
          sId: "user_deepak", id: 4, createdAt: NOW - 90 * DAY, provider: "google",
          username: "deepak.sharma", email: "deepak.sharma@avadhrail.in",
          firstName: "Deepak", lastName: "Sharma", fullName: "Deepak Sharma", image: null, lastLoginAt: NOW - DAY,
          workspace: { ...workspace, role: "user" }, workspaces: [{ ...workspace, role: "user" }], role: "user", origin: "invited", seatType: "pro",
        },
        {
          sId: "user_meera", id: 5, createdAt: NOW - 60 * DAY, provider: "google",
          username: "meera.joshi", email: "meera.joshi@avadhrail.in",
          firstName: "Meera", lastName: "Joshi", fullName: "Meera Joshi", image: null, lastLoginAt: NOW - 3 * DAY,
          workspace: { ...workspace, role: "user" }, workspaces: [{ ...workspace, role: "user" }], role: "user", origin: "invited", seatType: "pro",
        },
      ];
      const q = new URLSearchParams(search);
      const term = (q.get("searchTerm") || "").toLowerCase();
      const filtered = term ? members.filter((m) => m.fullName.toLowerCase().includes(term) || m.email.toLowerCase().includes(term)) : members;
      return { members: filtered, total: filtered.length };
    }
    if (pathname === `${w}/invitations`) {
      return {
        invitations: [
          {
            id: 1, sId: "inv_1", status: "pending", inviteEmail: "sanjay.gupta@avadhrail.in",
            initialRole: "user", createdAt: NOW - 2 * DAY, isExpired: false,
          },
        ],
      };
    }
    if (pathname === `${w}/credits/awu-pool-summary`) {
      return {
        totalRemainingCredits: 6580,
        totalActiveCredits: 25000,
        overageCredits: null,
        overageAmountCents: null,
        overageCurrency: null,
      };
    }
    if (pathname === `${w}/credits/my-usage`) {
      return {
        seatType: "pro",
        consumedAwuCredits: 6420,
        seatBalanceAwu: 10000,
        nextCreditResetAt: NOW + 14 * DAY,
      };
    }
    if (pathname === `${w}/credits/upgrade-requests`) return { upgradeRequests: [] };
    if (pathname === `${w}/credits/purchase`) {
      return { canPurchase: true, creditsPerDollar: 1000, minCredits: 5000, maxCredits: 500000 };
    }
    if (pathname === `${w}/analytics/awu-usage-analytics`) {
      return { totalCredits: 18420, activeUsers: 9, totalRequests: 1312, points: [] };
    }
    if (pathname === `${w}/seats/plan`) {
      return { seatTypes: [], planCode: "PRO_PLAN_SEAT_29" };
    }
    if (pathname === `${w}/credits/members-usage`) {
      return {
        members: [
          {
            sId: "user_avanish", name: "Avanish Upadhyay", email: "avanish.upadhyay@prossimatech.com",
            image: null, groups: [], seatType: "pro", memberUsageLimit: null, seatBalanceAwu: null,
            consumedAwuCredits: 6420, consumedFromAllowanceAwuCredits: 6420, consumedFromPoolAwuCredits: 0,
            billingFrequency: "monthly", nextCreditResetAt: NOW + 14 * DAY, scheduledSeatType: null,
            scheduledSeatChangeAt: null, spendLimitAwuCredits: null, spendLimitSource: "none",
            spendLimitAlertId: null, spendLimitWarningAlertId: null, freeCreditLowAlert: null,
            freeCreditEmptyAlert: null, creditState: "active", nearLimit: false,
          },
          {
            sId: "user_ravi", name: "Ravi Verma", email: "ravi.verma@avadhrail.in",
            image: null, groups: [], seatType: "pro", memberUsageLimit: null, seatBalanceAwu: null,
            consumedAwuCredits: 4850, consumedFromAllowanceAwuCredits: 4850, consumedFromPoolAwuCredits: 0,
            billingFrequency: "monthly", nextCreditResetAt: NOW + 14 * DAY, scheduledSeatType: null,
            scheduledSeatChangeAt: null, spendLimitAwuCredits: null, spendLimitSource: "none",
            spendLimitAlertId: null, spendLimitWarningAlertId: null, freeCreditLowAlert: null,
            freeCreditEmptyAlert: null, creditState: "active", nearLimit: false,
          },
        ],
        total: 2,
      };
    }
    if (pathname === `${w}/upgrade-requests`) return { upgradeRequests: [] };
    if (pathname === `${w}/usage-settings`) return { settings: {} };
    return undefined;
  }

  // __brand=1: apply the proposed palette on top of the real UI (token swap only).
  if (params.get("__brand")) {
    realFetch0("/__brand.css.txt")
      .then((r) => r.text())
      .then((css) => {
        const style = document.createElement("style");
        style.id = "brand-override";
        style.textContent = css;
        document.head.appendChild(style);
        log("brand", `override applied (${css.length} chars)`);
      })
      .catch((e) => log("brand", `FAILED ${e}`));
  }

  function routePost(pathname) {
    const w = `/api/w/${W}`;
    if (pathname.endsWith("/content-nodes")) {
      return {
        nodes: [
          {
            internalId: "node_t26_1",
            parentInternalId: null,
            parentInternalIds: [],
            type: "document",
            title: "2026_RAIL_7819_RVNL_Bridge_Drones.pdf",
            expandable: false,
            preventSelection: false,
            permission: "read",
            lastUpdatedAt: NOW - 3 * 3600000,
            providerVisibility: null,
            mimeType: "application/pdf",
            sourceUrl: null,
            dataSourceView: allDsvs[4],
          },
          {
            internalId: "node_t26_2",
            parentInternalId: null,
            parentInternalIds: [],
            type: "document",
            title: "2026_DFC_3387_Corrigendum_2.pdf",
            expandable: false,
            preventSelection: false,
            permission: "read",
            lastUpdatedAt: NOW - 2 * DAY,
            providerVisibility: null,
            mimeType: "application/pdf",
            sourceUrl: null,
            dataSourceView: allDsvs[4],
          },
        ],
        total: 2,
        nextPageCursor: null,
      };
    }
    if (pathname === `${w}/search`) {
      return { nodes: [], nextPageCursor: null, warningCode: null };
    }
    if (pathname === `${w}/mcp/register` || pathname === `${w}/mcp/heartbeat`) {
      return { serverId: "cs_mock_sidekick", expiresAt: new Date(NOW + 3600000).toISOString(), success: true };
    }
    if (pathname === `${w}/assistant/agent_configurations/create-pending`) {
      return { sId: "pending_mock_1" };
    }
    if (pathname === `${w}/assistant/agent_configurations` || pathname === `${w}/assistant/agent_configurations/draft`) {
      return { agentConfiguration: makeFullAgent(agents[2]) };
    }
    if (pathname === `${w}/assistant/conversations`) {
      return {
        conversation: {
          sId: "conv_sidekick_1",
          title: "Sidekick conversation",
          created: NOW,
          updated: NOW,
          unread: false,
          actionRequired: false,
          hasError: false,
          owner: workspace,
          visibility: "test",
          content: [],
          requestedSpaceIds: [],
          spaceId: null,
          triggerId: null,
          metadata: {},
          isRunningAgentLoop: false,
        },
        contentFragments: [],
        message: {
          id: 1,
          sId: "msg_mock_1",
          type: "user_message",
          visibility: "visible",
          version: 0,
          rank: 0,
          created: NOW,
          content: "Review this agent.",
          mentions: [],
          context: { username: user.username, timezone: "Asia/Kolkata", fullName: user.fullName, email: user.email, profilePictureUrl: null, origin: "agent_sidekick" },
        },
      };
    }
    return undefined;
  }

  function routePatch(pathname) {
    const w = `/api/w/${W}`;
    const agentPatch = pathname.match(new RegExp(`^${w}/assistant/agent_configurations/([^/]+)$`));
    if (agentPatch) {
      const found = agents.find((a) => a.sId === agentPatch[1]) ?? agents[2];
      return { agentConfiguration: makeFullAgent(found) };
    }
    if (pathname.includes("/triggers")) {
      return { triggers: sampleTriggers, trigger: sampleTriggers[0] };
    }
    return undefined;
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, location.origin);
    if (!url.pathname.startsWith("/api/")) {
      return realFetch(input, init);
    }
    const key = `${url.pathname}${url.search}`;
    const method = (init?.method ?? "GET").toUpperCase();
    const hit =
      method === "GET"
        ? route(url.pathname, url.search)
        : method === "POST"
          ? routePost(url.pathname)
          : method === "PATCH"
            ? routePatch(url.pathname)
            : undefined;
    if (hit !== undefined) {
      log("hit", key);
      return hit === null ? notFound(key) : json(hit);
    }
    log("miss", `${method} ${key}`);
    return notFound(key);
  };
})();
