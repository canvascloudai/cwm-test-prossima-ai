# Reminder Service — Requirements Specification

## Problem Statement

Clients need recurring reminders for business obligations whose dates, responsible people, and completion states are maintained in their ERP.

Today, a user would have to repeatedly inspect ERP records, identify the correct recipients, send messages, and stop or adjust those messages when the underlying record changes. This creates opportunities for missed reminders, duplicate messages, outdated recipients, and messages sent after work is complete.

The platform must let authorized users configure this behavior conversationally and then execute it reliably without repeated human approval.

The first qualified integration is the client’s custom ERP. The first reminder subject is an **LOA**, using its due date and assigned person concerned, or **POC**. Messages must be sent through the platform’s shared WhatsApp capability.

The shared product must remain reusable across tenants and future entity types. Client-specific ERP translation belongs in a customer-side gateway. Tenant policies, connections, recipient directories, and execution history belong in tenant-scoped platform data.

## Solution

Build a shared Reminder Service within the existing platform, supported by a reusable WhatsApp capability and a narrow customer-side ERP gateway.

Users interact with a platform-owned **Reminder Setup Skill** to create, inspect, test, activate, change, pause, resume, and archive **Reminder Policies**. A policy is a durable, structured configuration describing what to monitor, when to send, whom to contact, and when to stop.

The Skill helps users express and approve that configuration. Deterministic services subsequently evaluate ERP data, resolve recipients, schedule occurrences, and submit approved messages.

The first-release workflow is:

1. An administrator connects the customer’s read-only ERP gateway and tenant-owned WhatsApp sender.
2. A directory manager uploads a complete XLSX/CSV recipient snapshot into a restricted Company Data Space.
3. The Reminder Setup Skill helps map and validate the snapshot. An authorized manager activates the resulting Recipient Directory Version.
4. A user asks the Skill to configure reminders for LOA due dates.
5. The Skill presents the policy, matching LOAs, recipient mappings, message content, schedule, and expected volume.
6. The user completes testing and explicitly activates the policy.
7. The platform reconciles ERP changes approximately every five minutes and evaluates due reminders.
8. Immediately before submission, it rechecks the LOA and resolves its current POC through the active directory version.
9. The shared WhatsApp capability submits the approved template and processes authenticated delivery events.
10. Source changes, delivery outcomes, and operational problems update the durable ledger and relevant in-platform notifications.

There is no separate reminder dashboard or sidebar section. Users inspect policies and problems through conversational cards, tables, notifications, and optional read-only detail views.

The initial release delivers reminders **only on WhatsApp**, with **no email fallback**.

## User Stories

### Policy authors and managers

1. As a policy author, I want to describe reminder behavior conversationally, so that I can configure reminders without writing code.
2. As a policy author, I want the Skill to distinguish required information from optional defaults, so that I understand what I am approving.
3. As a policy author, I want to select a connected ERP source, entity type, and due-date field, so that each policy has an explicit scope.
4. As a policy author, I want to filter qualifying records using supported fields and operators, so that reminders cover the intended obligations.
5. As a policy author, I want reminders before, on, and after a due date, so that a policy can cover the complete reminder lifecycle.
6. As a policy author, I want repeated overdue reminders, so that reminders continue until the applicable stop condition is reached.
7. As a policy author, I want timezone, business-calendar, and quiet-hour behavior previewed, so that messages arrive at appropriate times.
8. As a policy author, I want explicit recipient and escalation rules, so that the system never invents responsibility.
9. As a policy author, I want approved message templates and languages, so that unattended messages have predictable content.
10. As a policy author, I want individual and digest delivery modes, so that I can choose how multiple obligations are presented.
11. As a policy author, I want a preview of matching records, recipients, schedules, and message volume, so that I can inspect the policy’s effect.
12. As a policy author, I want a dry run that sends nothing, so that I can validate the configuration safely.
13. As a policy tester, I want controlled delivery to authorized test numbers, so that I can verify the channel without contacting real POCs.
14. As a policy approver, I want activation tied to the exact tested configuration, so that approval cannot apply to a different policy version.
15. As a policy manager, I want edits to create new versions, so that prior configuration and delivery history remain explainable.
16. As a policy manager, I want an impact preview before replacing an active version, so that I can inspect cancellations, new work, and recipient changes.
17. As a policy manager, I want to pause, resume, clone, and archive policies through the Skill, so that management remains conversational.
18. As a policy manager, I want policies to survive conversation deletion, so that business automation does not depend on a particular chat.
19. As an authorized user, I want to list policies and inspect their current state in a new conversation, so that I can return to them later.
20. As a policy manager, I want limited record-level exceptions, so that I can suppress a record or request an authorized retry without changing ERP facts.

### ERP and recipient-directory administrators

21. As a source administrator, I want the ERP gateway to expose only approved read-only data, so that the platform cannot modify business records.
22. As a source administrator, I want stable identity, schema, revision, and lifecycle metadata, so that mappings can be validated reliably.
23. As a source administrator, I want deletion distinguished from source failure, so that outages cannot accidentally cancel reminders.
24. As a source administrator, I want secure machine authentication and credential rotation, so that unattended access does not depend on an employee’s ERP login.
25. As a directory manager, I want a template containing ERP POC IDs and names, so that I can provide phone numbers against the correct identities.
26. As a directory manager, I want to upload an XLSX/CSV snapshot into a restricted Company Data Space, so that recipient data has an appropriate home.
27. As a directory manager, I want deterministic validation of IDs, phone numbers, active flags, and mappings, so that invalid data cannot silently affect sending.
28. As a directory manager, I want each upload treated as a complete candidate snapshot, so that omitted recipients are not silently retained.
29. As a directory manager, I want to preview additions, removals, changed numbers, and affected LOAs, so that activation is informed.
30. As a directory manager, I want competing activations to reject stale confirmations, so that one administrator cannot silently overwrite another’s decision.
31. As a directory manager, I want corrections to create new immutable versions, so that historical routing remains traceable.
32. As a directory manager, I want to reactivate a previous version through a controlled rollback, so that I can recover from an incorrect replacement.
33. As a directory manager, I want identical uploads identified, so that they do not create duplicate versions or silently renew validity.
34. As a directory steward, I want expiry warnings and explicit re-attestation, so that the directory remains current.
35. As a directory steward, I want directory responsibility to survive uploader departure, so that staff changes do not unnecessarily interrupt valid reminders.
36. As a directory manager, I want deactivation and purge to show their impact, so that I understand which policies and retained copies are affected.
37. As a privacy administrator, I want runtime recipient data excluded from generic AI queries and exports, so that its use stays restricted to authorized purposes.
38. As an authorized reviewer, I want sensitive-number access audited, so that access remains accountable.

### Reminder recipients and policy owners

39. As an LOA POC, I want reminders addressed using my exact ERP identity and current approved number, so that another person is not contacted by mistake.
40. As an LOA POC, I want reminders to reflect the current ERP due date, so that outdated schedules do not continue.
41. As an LOA POC, I want reminders to stop when the LOA reaches a terminal state, so that completed work does not generate further reminders.
42. As a policy owner, I want missing or unreliable data to block sending and produce an actionable notification, so that the platform does not guess.
43. As a policy owner, I want corrected operational problems to recover only still-valid work, so that recovery does not release stale reminders.
44. As a policy owner, I want deliberate interruptions to require explicit resumption, so that restoring a connection does not restart sending unexpectedly.
45. As a policy owner, I want uncertain deliveries distinguished from failures and successes, so that I can understand what is actually known.
46. As a policy owner, I want a later confirmed reminder to finalize earlier uncertainty for the same policy and entity, so that unresolved history follows the agreed business rule.
47. As a policy owner, I want resend actions to explain duplicate risk and revalidate current data, so that an exception remains deliberate.

### Channel administrators and operators

48. As a WhatsApp administrator, I want a tenant-owned sender and business account, so that messages use the client’s identity.
49. As a WhatsApp administrator, I want template approval and language availability checked, so that policies cannot activate with unusable content.
50. As a WhatsApp administrator, I want provider suppressions enforced centrally, so that policy authors cannot bypass channel restrictions.
51. As a WhatsApp administrator, I want tenant-attributed usage and provider references, so that activity and charges can be explained.
52. As a platform operator, I want workspace scope enforced at every boundary, so that one tenant cannot read, change, or send another tenant’s reminders.
53. As a platform operator, I want durable occurrence and attempt records, so that worker restarts and retries do not lose work or create ordinary duplicates.
54. As a platform operator, I want authenticated, deduplicated delivery events, so that callbacks cannot corrupt tenant history.
55. As a platform operator, I want fair scheduling without a business cap per policy, so that large policies do not monopolize shared capacity.
56. As a platform operator, I want repeated ambiguous submissions to open a circuit breaker, so that an unhealthy sender does not accumulate uncertainty unchecked.
57. As a policy or dependency owner, I want related failures aggregated into incidents, so that one outage does not generate thousands of notifications.
58. As an incident responder, I want acknowledgment and assignment separated from recovery, so that dismissing a notification cannot unblock sending.
59. As a workspace administrator, I want owner-loss handling and batch recovery, so that abandoned or interrupted policies remain controlled.
60. As a platform operator, I want hierarchical emergency stops, so that sending can be stopped at the required scope.
61. As a platform operator, I want recoverable execution state and rollback procedures, so that infrastructure failures do not cause blind resends.
62. As a tenant administrator, I want governed history export and offboarding, so that data and automation can be retired predictably.
63. As a release owner, I want controlled pilot entry and measurable exit criteria, so that production expansion is based on evidence.
64. As a product owner, I want shared source and WhatsApp contracts, so that future entities and channel capabilities can be added without client-specific platform code.

## Implementation Decisions

### 1. Architecture and ownership boundaries

The product consists of the following responsibilities:

| Component | Responsibility | Ownership and deployment |
|---|---|---|
| Reminder Setup Skill | Conversational configuration, explanation, testing, confirmation, and management | Shared platform |
| Reminder Service | Policy evaluation, occurrence planning, lifecycle enforcement, ledger, exceptions, and recovery | Shared platform |
| Recipient Directory capability | Import, validation, versioning, activation, exact lookup, expiry, and purge | Shared platform |
| Source Connection capability | Generic gateway contract, credentials references, metadata, checkpoints, and source health | Shared platform |
| WhatsApp capability | Connections, templates, submissions, provider events, suppression, usage, and provider normalization | Shared platform |
| Incident and audit integration | Operational notifications, escalation, acknowledgment, and audit events | Shared platform |
| ERP gateway | Client-specific schema translation and restricted source reads | Customer-owned headless service beside the ERP |
| ERP | Authoritative business dates, POC assignments, and lifecycle states | Customer environment |

The gateway supplies data only. The client ERP’s existing Twilio and n8n implementations must not deliver these reminders.

Client-specific field translation, queries, and lifecycle mapping must remain in the customer gateway. The platform stores generic, tenant-scoped configuration and data. It must not contain client-name conditionals, client-specific database schemas, or dedicated client platform deployments.

The reference gateway may initially support only LOAs. Additional entity types must fit the same contract, with new mappings or adapters where necessary.

No additional customer-facing application is required. Development is required for the shared capabilities and customer-side gateway.

### 2. Storage and platform reuse

| Technology or service | Required use |
|---|---|
| Shared PostgreSQL | Authoritative policies, versions, directory data, checkpoints, occurrences, attempts, incidents, and audit linkage |
| Existing Temporal infrastructure | Durable orchestration, reconciliation, execution, retry, and recovery |
| Redis | Short-lived coordination, locks, and rate controls; never authoritative business state |
| Existing file/object storage | Restricted source snapshots and authorized exports |
| Encrypted credential storage | Gateway and WhatsApp secrets referenced by opaque connection identifiers |
| Existing notification infrastructure | In-platform delivery of reminder incidents and required escalations |
| Customer ERP PostgreSQL | Read-only source for the reference gateway |

The gateway requires no separate database initially. The platform owns synchronization checkpoints and reminder history.

The repository already contains reusable global Skill, typed tool, resource, permission, table-upload, notification, and Temporal patterns. The reminder-specific domain, directory lifecycle, and shared WhatsApp sender remain development work.

Ordinary scheduled agent conversations are not the reminder execution mechanism. Their behavior, including scheduling jitter, must not silently determine the reminder service’s timing.

Platform implementation must follow existing API, resource, permission, worker, and infrastructure conventions. Existing shared AWS deployment decisions remain applicable; they do not move the customer gateway into the platform.

### 3. Domain records

These are logical contracts; physical table layout may follow established repository conventions.

| Record | Required meaning and information |
|---|---|
| `ReminderPolicy` | Stable workspace-scoped identity, owner, visibility, lifecycle, current version, dependency references, and pause reasons |
| `ReminderPolicyVersion` | Immutable approved source mapping, filters, steps, schedule, recipients, templates, validity rules, and configuration provenance |
| `SourceConnection` | Workspace-bound gateway identity, capabilities, contract version, credential reference, and health |
| `SourceCheckpoint` | Cursor, successful reconciliation time, source watermark, completeness, and freshness state |
| Reminder subject state | Canonical entity identity, observed relevant revision, terminal latch, and record-level exceptions |
| `RecipientDirectory` | Logical identity, workspace and Source Connection binding, active version, steward, and administrative state |
| `RecipientDirectoryVersion` | Immutable validated content, encrypted entries, source provenance, checksums, mappings, and validation results |
| `RecipientDirectoryAttestation` | Immutable re-attestation actor, time, version, checksum, statement, and validity deadline |
| `ReminderOccurrence` | One logical scheduled reminder for a policy, entity, step, recipient rule, and intended time |
| `DeliveryAttempt` | One submission attempt, resolved source/directory/template versions, idempotency identity, provider linkage, and outcome |
| Dispatch/outbox record | Durable pending dispatch intent coordinated with the occurrence and attempt ledger |
| WhatsApp connection and template records | Tenant sender identity, provider references, approved template revisions, languages, and health |
| WhatsApp message and event records | Normalized submissions, provider evidence, event identity, and tenant-safe correlation |
| Digest membership | Exact association between a submitted digest and its constituent occurrences |
| `ChannelSuppression` | Tenant-scoped recipient/channel restrictions and their provenance |
| Confirmation receipt | Exact action, bound versions and impact evidence, actor, expiry, and single-use/idempotency state |
| Operational incident | Affected resource and failure class, state, counts, routing, acknowledgment, assignment, and recovery evidence |
| Audit and usage records | Authorized actions, state changes, sensitive access, execution measures, and provider usage references |

All relevant identities, indexes, relationships, cache keys, and uniqueness constraints must include verified workspace scope. Source entity identity must also preserve its Source Connection namespace.

### 4. Policy contract and conversational experience

Each policy covers:

- One Source Connection.
- One entity type.
- One due-date definition.
- Explicit typed record filters.
- Explicit eligible and terminal lifecycle conditions.
- One or more ordered reminder steps.
- A timezone and applicable business calendar.
- Recipient rules and the required directory reference.
- WhatsApp connection, template, and language rules.
- Individual or digest delivery mode.
- Validity, ownership, visibility, and operational settings.

Each step defines its relationship to the due date, intended local sending time, recurrence if applicable, recipient rule, template, and business-day adjustment.

Filters must use validated field/operator/value expressions with explicit `AND`/`OR` grouping. Production configuration must not contain executable SQL, arbitrary code, or an LLM prompt used as the record-selection rule.

The Reminder Setup Skill must:

- Be platform-owned and versioned.
- Remain non-editable, non-forkable, and non-self-modifying by tenants.
- Use narrow typed tools for reminder operations.
- Explain required missing information and surfaced defaults.
- Present live server-derived state rather than relying on remembered conversation text.
- Support discovery through the existing Skill experience, including a generic “Use in new conversation” action.
- Preserve policy and draft identity independently of conversations.

Users manage policies and reminder-specific directory operations through the Skill. Source file upload and ordinary file management remain in the restricted Company Data Space. Connection credentials are entered through secure onboarding interfaces.

Conversational policy cards and optional detail views are read-only presentations. There is no separate policy-builder form, reminder dashboard, or reminder sidebar section.

### 5. Policy lifecycle, confirmations, and ownership

Policy lifecycle:

| State | Meaning |
|---|---|
| `Draft` | Configuration exists but has not passed the required test contract |
| `Tested` | The exact configuration has passed required validation and testing |
| `Active` | Authorized for unattended execution, subject to current eligibility and operational checks |
| `Paused` | Sending has been deliberately or administratively stopped |
| `Archived` | Retired from future execution; history retained |

Lifecycle state and operational health are separate. For example, an `Active` policy may be operationally `Blocked — recipient directory expired`.

Activation requires a canonical configuration summary, current impact preview, required tests, and explicit authorization for the exact version. Routine sends under that active version do not require individual approval.

Material changes create an immutable replacement version. The preview must show affected records, recipient changes, cancellations, newly planned work, and preserved history. A new version must not automatically replay an already-delivered logical reminder.

Single-use, version-bound confirmations are required for consequential actions, including test delivery, activation, material replacement, applicable pause/archive operations, suppression, retry/resend, export, and directory lifecycle actions.

Mutations must be idempotent. If a conversation disconnects after a successful operation, retrying must retrieve the committed result rather than repeat the effect.

Concurrent edits use optimistic version control. Stale changes are rejected with the newer state and relevant differences.

Permissions are separate from mandatory two-person approval. A user may edit and activate when authorized for both. A tenant may require a different approver through generic workspace governance.

If the policy owner becomes ineligible, pause immediately with `pauseReason = owner_missing`. Notify the administrative fallback. Reassignment and explicit resumption are required; there is no owner-loss grace period.

### 6. Reference LOA mapping and lifecycle

The first gateway mapping is:

| ERP field | Platform meaning |
|---|---|
| `LOA.id` | Stable external entity identity |
| `LOA.loaNumber` | Display reference |
| `LOA.dueDate` | Authoritative reminder calendar date |
| `LOA.pocId` | Primary recipient-directory lookup key |
| `LOA.status` | Source lifecycle status |
| `LOA.updatedAt` | Revision/freshness input |

These source fields exist in the inspected ERP schema. Nullable dates and POC references still require runtime handling.

The normalized due date is `YYYY-MM-DD`. The policy supplies the send time and timezone.

| Classification | LOA statuses |
|---|---|
| Eligible | `NOT_STARTED`, `IN_PROGRESS`, `SUPPLY_WORK_DELAYED` |
| Terminal/ineligible | `SUPPLY_WORK_COMPLETED`, `APPLICATION_PENDING`, `UPLOAD_BILL`, `CHASE_PAYMENT`, `RETRIEVE_EMD_SECURITY`, `CLOSED` |

Observing a terminal status creates a durable terminal latch for that policy and canonical LOA identity. Later movement to another status must not automatically restart reminders.

If the ERP legitimately reopens an LOA, an authorized manager may explicitly resume that record through the Skill after current eligibility checks and an impact preview. Resumption schedules prospective work and preserves previous delivery and finalization history.

Unknown or unmapped lifecycle values must fail closed.

The ERP remains authoritative for due dates, POC assignments, and business status. The platform and gateway must not write them back or allow policy-level overrides.

No PO-header `expectedDeliveryDate`, PO `DELIVERED` status, or related PO backend changes are required by this specification.

### 7. Gateway contract, security, and synchronization

The gateway contract must be entity-neutral and versioned. It must provide:

| Operation | Contract |
|---|---|
| Capabilities/schema discovery | Supported entities, fields, types, date semantics, identity references, lifecycle mapping, and allowed template attributes |
| Reference identity discovery | Stable recipient-reference IDs and display names needed for mapping and POC template preparation |
| Changes enumeration | Ordered, paginated changes with an opaque stable cursor |
| Complete enumeration | Explicitly complete, successful reconciliation over the authorized source scope |
| Fetch current entity | Lookup by stable entity ID, independent of reminder-filter membership |
| Health/readiness | Whether the gateway and required source access are usable |

The normalized subject projection includes stable identity, display reference, due date, recipient references, source status, normalized lifecycle classification, revision, source update time, and permitted template attributes.

Fetch-by-ID must distinguish:

- `Found`: an authoritative current record.
- `NotFound`: authoritative absence.
- `Error`: source, authorization, transport, or processing failure.

`NotFound` cancels pending occurrences. `Error` blocks sending and never implies deletion.

A record missing from an incremental page or filtered result is not proof of deletion. Absence may be inferred only from a successful, complete reconciliation with the correct scope and completeness guarantees.

The reference gateway uses a dedicated read-only PostgreSQL role and connection-scoped machine authentication. The deployment should use mTLS, rotatable service credentials, and platform egress allowlisting as agreed. Human ERP JWTs must not be used for unattended platform access.

The platform polls approximately every five minutes. The reference cursor uses an opaque representation of ordered `(updatedAt, id)` progression. Appropriate source indexing and pagination correctness must be qualified during gateway implementation.

Periodic complete reconciliation remains the backstop for deletion, missed changes, and related-data changes. Source checkpoints advance only after successful processing. Webhooks may later accelerate freshness but are not required initially.

The existing ERP list endpoint’s fail-open empty response behavior must not be reused as authoritative synchronization.

### 8. Recipient Directory input and deterministic resolution

The initial directory source is an uploaded, complete XLSX/CSV snapshot in a dedicated restricted Company Data Space.

The minimum structured input is:

| Column | Meaning |
|---|---|
| `erp_poc_id` | Stable ERP POC identity; UUID for the reference ERP |
| `poc_name` | Human-verification/display value; never a join key |
| `whatsapp_number_e164` | Explicit international phone number including country code |
| `active` | Whether the mapping is eligible for use |
| `locale` | Optional template-language selection input |

The setup flow must support preparing a template with source POC IDs and display names so the client can supply the numbers.

A deterministic importer materializes the execution directory. Its provenance includes source file reference, raw checksum, canonical content checksum, worksheet, column mapping, uploader, validation result, and import time.

Runtime lookup must be exact and scoped by:

**Workspace + Source Connection + logical directory’s active version + ERP POC ID.**

The primary LOA recipient is the current `LOA.pocId`. The runtime must never use names, `orderPOC`, `vendor.mobile`, semantic retrieval, AI-generated SQL, or an old-version fallback to determine that recipient.

No country code may be guessed.

The latest activation rules govern duplicate handling:

- Duplicate POC IDs are hard validation failures.
- Conflicting numbers for one POC are hard validation failures.
- Invalid E.164 values and missing required row fields prevent candidate activation.
- The same number assigned to different POCs requires a warning and explicit confirmation because a shared team number may be legitimate.
- An omitted POC in a replacement snapshot remains omitted; the importer must not silently merge the old row back.

A valid candidate may intentionally remove or deactivate a currently needed POC only after a high-impact confirmation. Affected occurrences then become blocked.

The Skill may help select a source, propose column mappings, and explain validation. It must not invent or edit recipient values.

### 9. Directory versions, activation, expiry, and retention

A policy references a logical directory, not a permanently pinned version. Exactly one version is active at a time.

Every upload creates a candidate unless its canonical validated content matches an existing version:

- Matching the active version records the upload/validation provenance without creating a duplicate runtime version.
- It does not renew validity.
- The user may explicitly re-attest the active version.
- Matching an inactive version offers the normal reactivation/rollback flow.

Activation requires deterministic validation and a masked impact preview covering additions, removals, changed numbers, affected LOAs/policies, and blocked mappings.

Both freshness conditions apply:

| Requirement | Limit |
|---|---|
| Impact preview age | At most 15 minutes |
| Successful source reconciliation age at activation | At most 10 minutes |

The confirmation binds the candidate checksum, current active version, affected policy versions, and source watermark. Any changed bound input invalidates it. A refreshed source result cannot silently replace the evidence behind an old confirmation.

Activation atomically replaces the active version. Concurrent activations cannot use last-write-wins behavior: one succeeds and stale competitors must regenerate their preview.

Versions remain immutable. Corrections are made in the source spreadsheet and imported as a new complete snapshot.

Rollback reactivates a retained prior version through the same validation, impact-preview, and confirmation process. An expired version requires re-attestation.

Each active version has a default 90-day validity period. Re-attestation creates a separate immutable `RecipientDirectoryAttestation`; it does not modify version content. It records the actor, time, version, checksum, statement, and new 90-day deadline, with revalidation and fresh impact evidence.

Expiry warnings are sent 14 days, 7 days, and 1 day before expiry. At expiry, active policies become operationally blocked. Valid replacement or re-attestation permits automatic reevaluation of still-valid work.

Deliberate deactivation is different: dependent policies become `Paused` with `pauseReason = recipient_directory_deactivated`; unsubmitted occurrences are cancelled. Reactivation does not automatically resume those policies.

The directory belongs to the workspace. Uploader departure alone does not invalidate it. Every active directory requires an eligible steward and administrator fallback group. If neither remains, pause dependent policies with `pauseReason = recipient_directory_owner_missing`.

Unactivated drafts expire and purge their materialized recipient data after 30 days, with advance notice. This does not delete source files.

Superseded versions are retained for 12 months by default, subject to applicable retention settings and unresolved-attempt protections.

### 10. Recipient changes, escalation, digests, and content

The primary LOA recipient cannot be replaced by a user-entered override in the platform. Its identity comes from the ERP, and its number comes from the active directory.

The generic policy model retains explicitly configured additional recipients and business escalations. They must use validated, tenant-authorized recipient references. The system must not infer a manager, vendor, or alternative contact. The first LOA workflow’s primary route remains exact POC resolution.

When a POC ID changes before submission, supersede affected pending work and resolve the new identity. A name-only change with the same ID does not change routing. Missing or ambiguous replacement mappings block sending.

When a number changes through directory activation, unsubmitted work must use the new active mapping. Submitted and uncertain attempts remain bound to the identity and number used at submission. Neither a POC change nor a number change authorizes a duplicate of an already-submitted occurrence.

Individual mode sends one logical reminder per qualifying entity and recipient.

Digest mode groups qualifying occurrences by the approved policy, recipient, step, channel, and evaluation window. WhatsApp digests use an approved count-and-secure-link template. Each digest must retain exact membership so delivery, cancellation, audit, and unknown-finalization rules can be evaluated for each included LOA.

Digest members must be individually revalidated before submission. A blocked member must not be represented as having been sent. Digest delivery can finalize uncertainty only for LOAs actually included in that digest.

The system must not silently switch a policy into digest mode because of volume.

Templates use explicitly mapped, allowlisted fields. Missing required fields block the occurrence. No runtime generation, translation, internal-note inclusion, or unrestricted ERP payload interpolation is permitted.

Locale selection follows an explicit mapping from recipient locale to approved template language, with an approved tenant fallback language. An unavailable required language blocks activation or sending.

Messages contain no attachments. Links must be appropriate to the recipient’s access:

- Authenticated ERP links may be used for authorized ERP users.
- Platform links must be short-lived, workspace-bound, purpose-bound, and recipient-authorized.
- If no safe link is available, omit an optional link.
- If a selected digest template requires a secure destination that cannot be provided, that configuration cannot activate.

This feature does not create a public document portal.

### 11. Scheduling, validity, and source changes

Policies support pre-due, due-date, and overdue steps, including repeating overdue reminders.

Each step explicitly chooses exact calendar date, previous business day, or next business day. Defaults are previous business day for pre-due steps and next business day for due-date/overdue steps. Adjusted dates must appear in the preview.

Calculated instants are stored in UTC and shown in the policy timezone. Date-only source values use the policy’s local time. Generic timestamp mappings must preserve explicit offsets and reject unknown timezone semantics.

Future occurrences may be recalculated when timezone rules change. Historical delivery times must not be reinterpreted.

Tenant/channel quiet hours apply. Deferred work may proceed only if the next permitted time remains within its validity window.

Every occurrence has an explicit `validUntil`:

| Occurrence type | Expiry rule |
|---|---|
| Pre-due step | When the next reminder step becomes due |
| Due-date step | End of the applicable configured business day |
| Repeating overdue step | When the next repeat becomes due, or earlier source termination |
| Other approved configuration | A finite, explicitly previewed validity boundary |

Activation and due-date changes are prospective by default. Do not send missed historical steps. An already-overdue LOA begins at its next configured overdue step.

A one-time catch-up requires explicit request, recipient-count preview, and confirmation.

Due-date changes supersede pending occurrences calculated from the old date. They preserve submitted history and do not retract delivery.

Operationally blocked occurrences automatically reevaluate after correction. Send only if they remain valid; otherwise mark `EXPIRED_UNSENT`.

Resuming a paused policy requires complete reconciliation and prospective scheduling. It must not release a stale backlog.

There is no product-defined maximum number of reminders per policy and no automatic pause solely because a policy is large. Provider throughput, fair tenant/sender/recipient queues, quiet hours, connection health, and validity windows still apply. Prioritize work approaching `validUntil`.

### 12. Execution, submission, and duplicate prevention

The primary execution sequence is:

1. Identify due work for an active policy.
2. Claim the occurrence through the durable ledger.
3. Check ownership, authorization, suppression, dependency health, and stop controls.
4. Fetch the current LOA through the gateway.
5. Revalidate its date, filters, POC ID, lifecycle, and relevant revision.
6. Resolve the recipient against the current active directory version.
7. Validate template, language, message fields, schedule window, and channel state.
8. Atomically persist the attempt and dispatch identity, verify relevant platform versions, and enter `SUBMITTING`.
9. Call the WhatsApp adapter.
10. Persist the result and reconcile authenticated provider events.

Directory activation or policy-state changes that precede the transition to `SUBMITTING` must invalidate stale preparation. Once that boundary is crossed, the attempt’s recipient and relevant versions are frozen.

The platform cannot make the ERP read, its own database transaction, and provider acceptance one atomic transaction. The contract is based on the final authoritative observation and the defined submission cutoff. Messages already submitted cannot be recalled.

A deterministic occurrence identity must distinguish genuinely different scheduled work while preventing repeats caused by worker retries, duplicate events, or replacement policy versions. Relevant source revisions drive supersession, but harmless metadata changes must not by themselves replay delivered reminders.

The ledger and database constraints provide effectively-once processing. A platform idempotency key is not evidence that a provider guarantees exactly-once delivery.

Recovery from a crash around `SUBMITTING` must determine whether submission is known to have failed before acceptance or may have occurred. Possible submission is handled as uncertainty; it must not trigger blind retransmission.

Definite transient non-acceptance may retry with bounded backoff inside `validUntil`. Permanent recipient/template/authentication/suppression failures do not receive automatic blind retries. Exhausted work is recorded and reported.

Provider-supported message expiry should be bounded by the occurrence’s validity where available. Platform submission expiry must not be described as a guarantee that a provider cannot deliver an already-accepted message later.

### 13. WhatsApp capability and provider governance

The shared WhatsApp capability owns:

- Tenant onboarding and sender connections.
- Template preparation, submission, approval, languages, and availability.
- Normalized outbound messages and delivery states.
- Provider identifiers and transport adapters.
- Authenticated webhooks and event deduplication.
- Suppressions, sender health, usage, and provider error normalization.
- Reusable inbound-event verification and normalization foundations.

Meta Cloud API is the first adapter. Tenants use their own WhatsApp Business Account and phone number through the selected Embedded Signup approach and pay Meta directly initially.

Reminder policies reference normalized connection/template identities. Meta-specific credentials, account identifiers, and webhook logic remain behind the shared channel interface.

Ordinary users have no consent or opt-out control in reminder setup. The previously accepted administrator attestation belongs in tenant onboarding: the client is responsible for obtaining the required recipient permissions outside this setup flow. Suppression and discontinuation requirements remain enforceable. A stored phone number alone is not evidence of opt-in under Meta’s current policy. [WhatsApp Business Messaging Policy](https://whatsappbusiness.com/policy/)

All unattended reminder messages use approved templates. Template approval, pause, rejection, and permitted usage must be respected; the platform must not silently replace a blocked template with free-form text. [WhatsApp Business Messaging Policy](https://whatsappbusiness.com/policy/)

Webhook processing must verify authenticity before accepting state changes. Tenant identity must be derived from registered account/connection bindings, not trusted from a payload or URL alone. Duplicate events are idempotent; invalid, uncorrelated, or cross-tenant events are rejected or isolated.

The initial product exposes outbound reminder delivery only. The foundation should accommodate future conversations, replies, interactive messages, media metadata, inboxes, and human handoff without implementing those product experiences now.

There is no email fallback, alternate ERP sender, or silent channel substitution.

### 14. Delivery status and event-based `FINAL_UNKNOWN`

Known provider evidence and the platform’s interpretation of uncertainty must remain distinguishable.

| State or evidence | Meaning |
|---|---|
| `SUBMITTING` | Durable attempt exists and provider submission is beginning or may be in progress |
| `ACCEPTED` | Provider accepted the submission; delivery is not proven |
| `SENT` | Provider reports sending; delivery is not proven |
| `DELIVERED` | Authenticated provider delivery evidence |
| `READ` | Authenticated provider read evidence, which also satisfies delivery |
| `FAILED` / provider expiry | Definitive reported failure or expiry |
| `UNKNOWN` | Submission or final delivery outcome remains uncertain |
| `FINAL_UNKNOWN` | The agreed event has closed further uncertainty handling without establishing what happened to the original message |

**Elapsed time alone must never move an attempt from `UNKNOWN` to `FINAL_UNKNOWN`.** The earlier 24-hour `UNKNOWN_UNRESOLVED` transition and 30-day finalization deadline are superseded.

An uncertain attempt may resolve directly when definitive evidence about that original attempt arrives.

Otherwise, it becomes `FINAL_UNKNOWN` upon either of these events:

**A. A later reminder is confirmed delivered**

The later reminder must be a distinct later occurrence with authenticated `DELIVERED` or `READ` evidence and the same:

- Workspace.
- Stable Reminder Policy identity.
- Canonical entity identity, including Source Connection and LOA external ID.
- WhatsApp channel.

Policy version, POC, and phone number may differ legitimately.

`ACCEPTED`, `SENT`, `FAILED`, `EXPIRED`, and another `UNKNOWN` do not qualify. A reminder from another policy does not qualify. A retry or replacement attempt for the same occurrence is not a later scheduled reminder.

Occurrence order, rather than webhook-arrival order, determines “later.”

A qualifying later delivery may finalize all matching preceding uncertain attempts. It does not prove that those original attempts failed.

Evaluate this condition both when delivery evidence is recorded and when an earlier attempt becomes `UNKNOWN`. Reconciliation must repair either event ordering idempotently.

**B. An authoritative permanent stop applies**

Examples are:

- Observed terminal LOA status and the terminal latch.
- Authoritative LOA deletion.
- Policy archival.
- Permanent record suppression.

These mean no future automatic occurrence is authorized under the current lifecycle.

Temporary pause, source outage, directory expiry/deactivation, disconnected credentials, missing owner, throttling, or an open circuit do not qualify.

A later explicit reopening/resumption authorizes prospective work. It does not reopen finalized history.

While an occurrence remains `UNKNOWN`, neither automatic nor manual resend is allowed. Independently scheduled future occurrences may still proceed when their normal checks pass.

After `FINAL_UNKNOWN`, a user with resend permission may request a separately audited replacement attempt, subject to current ERP eligibility, directory validation, suppression, timing, channel health, and explicit duplicate-risk confirmation.

If a late original `DELIVERED`/`READ` event arrives:

- Correct the original historical outcome.
- Cancel an authorized replacement that has not entered `SUBMITTING`.
- If replacement submission has begun, preserve both timelines, report possible duplicate delivery, and send no third message.
- Never recreate purged recipient values or trigger an automatic resend.

`FINAL_UNKNOWN` removes that attempt’s directory-purge protection. Other active or unresolved references may still prevent purge.

### 15. Circuit breakers and dependency recovery

Three consecutive ambiguous submissions within ten minutes open an ambiguity circuit for the affected WhatsApp connection.

An open circuit blocks new submissions while preserving still-valid pending work. After backoff and successful connection checks, permit one real, still-valid occurrence as a half-open probe.

An unambiguous submission response closes the ambiguity circuit. Another ambiguous response reopens it. The probe must not fabricate an extra reminder or resend an `UNKNOWN` occurrence.

A clear rejection can end ambiguity while leaving a separate credential, template, or sender failure in effect. Closing the circuit must not override those checks.

Dependency behavior is:

| Condition | Policy/execution behavior | Recovery |
|---|---|---|
| Temporary source/provider failure | Active but operationally blocked | Fresh health checks and reconciliation; still-valid work only |
| Directory expiry | Active but operationally blocked | Valid replacement or re-attestation, then reevaluation |
| Deliberate directory deactivation | Paused; unsubmitted work cancelled | Explicit authorized resume |
| Source Connection deletion | Paused with `source_connection_deleted`; credentials revoked | Explicit connection/mapping/testing and resume |
| Deliberate WhatsApp disconnection | Paused; unsubmitted work cancelled | Explicit sender rebind, testing, and resume |
| Policy owner missing | Paused with `owner_missing` | Owner reassignment and explicit resume |
| Directory steward and fallback missing | Paused with `recipient_directory_owner_missing` | Responsibility restored and explicit resume |
| Terminal LOA latch | Pending work cancelled | Explicit record-level resume only after legitimate ERP reopening |

Deleted connection identities must not be silently rebound. Historical associations needed to interpret submitted messages and authenticated events must remain available under retention rules.

Batch recovery is available through the Skill. It requires current dependency checks, complete source reconciliation, an affected-policy preview, and version-bound confirmation. Policies that fail remain paused with precise reasons.

### 16. Permissions, sensitive data, and audit

Use the platform’s existing workspace, Space, and group-permission framework, extended with generic reminder capabilities.

Independently govern:

- Viewing policies and masked history.
- Viewing sensitive recipient/delivery details.
- Creating and editing drafts.
- Testing policies and sending controlled tests.
- Activating, pausing, resuming, archiving, and managing exceptions.
- Managing source and WhatsApp connections.
- Uploading directory candidates and reviewing validation.
- Activating, re-attesting, rolling back, deactivating, and purging directories.
- Referencing a directory from a policy.
- Retrying definite failures and requesting explicit resends.
- Exporting permitted history.
- Operating emergency controls.

Workspace administrators can discover workspace policies. Other users see only authorized scope. Policy visibility does not automatically grant source-file or unmasked-directory access.

Every API, tool, worker, database access, cache access, relation lookup, and event processor must enforce server-derived tenant scope. Isolation must fail closed in production.

Phone numbers are encrypted at rest and masked by default. Full numbers, credentials, message bodies, raw provider payloads, and unnecessary ERP fields must not appear in logs, analytics, workflow search attributes, conversational output, or error messages.

The materialized directory must not be indexed for semantic search or exposed to generic agent SQL/table-query/export tools. Runtime receives only the exact lookup capability it needs. Source-file permissions are enforced separately.

Permitted sensitive reveals must use controlled access and be audited. Directory administration must not become a raw phone-number export tool.

Maintain an authoritative operational ledger independently of any external audit service. Audit policy changes, tests, approvals, confirmations, connection changes, directory operations, suppression, retries/resends, exports, and sensitive access. Audit events identify actors and internal records without copying full phone numbers.

Treat source records, spreadsheet cells, template samples, and provider content as untrusted data. They cannot instruct the Skill or alter authorization, tool access, routing, or template selection.

### 17. Retention, purge, and offboarding

| Data | Default retention or handling |
|---|---|
| Policy versions | While the policy exists and for 12 months after archival |
| Occurrences, attempts, provider references, statuses, and reasons | 12 months |
| Superseded directory versions | 12 months, subject to protections |
| Unactivated directory drafts | Materialized recipient data purged after 30 days |
| Full ERP payloads | Not retained |
| Rendered message bodies | Not retained by default |
| Necessary template/merge-field evidence | Minimal retention needed to explain execution |
| Source XLSX/CSV | Independently governed Company Data Space object |

Longer tenant retention may be configured for contractual requirements through shared product settings.

An active directory version cannot be purged. A version needed by unresolved submission handling, including `SUBMITTING` or `UNKNOWN`, remains protected.

Because finalization is event-based, uncertainty and its required protections may outlast normal retention during prolonged temporary interruption. Ordinary age-based retention must not override this rule.

Eligible irreversible purge requires a version-bound confirmation showing affected dependencies, unresolved attempts, retained audit information, and whether the source file still exists.

Purge removes recoverable recipient values from the targeted execution data while retaining minimal identifiers, checksums, provider linkage, and audit events needed by the agreed history contract. It must not leave reconstructable phone values in attempt snapshots under another name.

Deleting or moving a source file does not silently deactivate an already-materialized directory. Raise an administrative warning; the active version remains governed by its own lifecycle.

Purging the directory does not automatically delete its source file. A separate explicit deletion may be offered only when the file is platform-owned, used exclusively by the directory, and the user has the required deletion permission. Report remaining copies accurately.

Authorized history exports may contain policy versions, occurrences, delivery outcomes, and audit events, without credentials, raw provider payloads, or raw execution-directory exports.

Offboarding stops future submissions, revokes access, preserves necessary submitted-attempt reconciliation and correlation, and applies the configured retention and legal-hold rules. It must not create orphaned automation.

### 18. Incidents and notifications

Maintain one open workspace-scoped incident per affected resource and failure class. Aggregate occurrence counts, affected policies, and permission-appropriate masked examples.

Notify on incident opening, material worsening, and recovery. Routine successful deliveries remain quiet.

| Incident type | Routing |
|---|---|
| Policy-specific | Policy owner and approver |
| Directory | Directory managers and affected policy owners |
| ERP or WhatsApp connection | Connection managers and affected policy owners |
| No eligible owner | Workspace reminder administrators |

Deduplicate recipients who hold multiple roles. Do not send operational alerts to ERP POCs.

If unacknowledged for four tenant business hours, escalate to workspace reminder administrators. Send one shared daily in-platform summary while unresolved.

Opening a notification starts or focuses a Reminder Setup Skill conversation with the relevant incident. Its presentation includes the cause, affected resource, counts, last successful checks, source freshness, authorized examples, and permitted remediation.

Acknowledgment records that the problem was seen. Assignment records responsibility. Neither resolves the condition or authorizes sending.

A dependency incident closes only after two consecutive successful health checks and successful complete reconciliation. The actual incident cause must also be resolved; a healthy sender does not by itself resolve an unrelated uncertain attempt.

If the same condition returns within 24 hours, reopen the incident. Otherwise create a linked new incident.

Users may personally snooze repeated presentation for at most one tenant business day. They cannot suppress required shared summaries, administrator escalation, recovery notices, or execution blocks.

Expiry warnings follow their specific 14/7/1-day schedule and become blocking at expiry.

### 19. Emergency stop, observability, and recovery objectives

Emergency controls operate at three scopes:

| Scope | Authorized operator |
|---|---|
| Entire platform | Platform operations |
| Workspace or WhatsApp connection | Workspace reminder administrators |
| Individual policy | Authorized policy manager |

Stopping prevents new work from reaching `SUBMITTING`. Submitted attempts continue reconciliation; messages cannot be recalled.

Preserve policy, ledger, audit, and idempotency state across software/configuration rollback.

Restart requires corrected health checks, complete reconciliation, an impact preview, explicit authorization, and one still-valid canary occurrence before normal flow resumes.

Monitor:

- Reconciliation freshness, completeness, and duration.
- Due, blocked, expired, and backlogged work.
- Duplicate-prevention conflicts.
- Submission latency and failure classes.
- Webhook delay, authentication failures, and uncorrelated events.
- Connection/template health and circuit state.
- Queue depth, tenant fairness, and rate controls.
- Authorization failures and possible cross-tenant access.
- Retention protections and unresolved delivery history.

Platform operational views contain aggregate infrastructure information without tenant message content.

Initial internal objectives are:

| Measure | Objective |
|---|---|
| Evaluation/orchestration availability | 99.9% monthly |
| Timely submission with healthy dependencies | At least 99% within ten minutes of configured eligible time |
| Ledger coverage | Every accepted occurrence represented |
| Cross-tenant or wrong-recipient sending | Zero |
| Recovery-point objective | 15 minutes |
| Recovery-time objective | Four hours |

Blocked, suppressed, paused, and expired work must be reported separately. It must not be silently removed from operational reporting to improve the latency measure.

Use PostgreSQL recovery and current source reconciliation to reconstruct execution. Database restore does not prove that an external message was never sent; uncertain restored work must not be blindly submitted.

These are internal objectives until production evidence supports any contractual promise. Provider delivery is measured separately.

### 20. Usage, feature availability, and rollout gates

Record tenant-attributed logical occurrences, submissions, retries, outcomes, and available provider usage/cost references.

Tenants initially pay their WhatsApp provider charges directly. Platform orchestration or retention pricing is a separate commercial decision; this specification sets no new prices.

A workspace feature gate controls availability during rollout. Enabling it exposes the Skill and capabilities without activating policies.

Rollout stages are:

| Stage | Entry and required evidence |
|---|---|
| Shadow reconciliation | Real source reads and evaluations; no recipient submissions |
| Dry run and controlled testing | Validated policy/directory plus explicitly authorized test recipients |
| Limited live pilot | One designated tenant; approved policies and recipients; all pilot-entry gates passed |
| Broader availability | Pilot-exit criteria passed and dual approval recorded |

Before real POC delivery, require:

- Authenticated, tenant-bound gateway and verified read-only source access.
- Successful complete reconciliation and reliable `Found`/`NotFound`/`Error` behavior.
- Valid active Recipient Directory and exact POC resolution.
- Healthy tenant-owned sender, approved language/template, authenticated delivery webhooks, and completed onboarding.
- Successful policy dry run, impact preview, and controlled real-provider delivery.
- Negative-path evidence covering missing date/phone, terminal stop, date/POC changes, duplicate events, uncertainty, outages, tenant isolation, notifications, and emergency stop.

Broader rollout requires all mandatory scenarios to pass, followed by at least **14 consecutive days of stable live pilot operation**, with:

- Complete occurrence-ledger coverage.
- Every provider outcome resolved, correctly finalized, or attached to an actionable incident.
- Zero cross-tenant or wrong-recipient sends.
- Zero unexplained duplicate sends.
- At least 99% timely submission under healthy dependencies.
- No unresolved P0 or P1 defect.
- Demonstrated incident ownership and recovery procedures.
- Explicit approval from the tenant pilot owner and platform release owner.

Failed criteria extend or roll back the pilot. They cannot be silently waived. Mocks and static checks alone do not pass a real-provider gate.

## Testing Decisions

### Test boundaries proposed for review

The primary business test boundary is the authenticated Reminder Service interface used by both Skill tools and workers.

Tests should exercise real policy, directory, occurrence, and attempt persistence with production business logic. Inject only external boundaries such as the clock, gateway transport, WhatsApp transport, and notification delivery.

Assert externally observable outcomes: persisted states, authorized actions, submissions, cancellations, audit records, and incident behavior. Avoid tests that merely reproduce private helper logic.

Additional focused coverage is required at:

| Boundary | Required coverage |
|---|---|
| HTTP and Skill tools | Authentication, tenant scope, permissions, confirmations, validation, sanitized failures |
| Gateway adapter | Metadata, stable pagination, complete enumeration, revisions, and authoritative absence versus error |
| WhatsApp adapter/webhooks | Submission classification, signature verification, account binding, event normalization, and deduplication |
| Temporal execution | Worker restart, replay, retry, and recovery around durable submission boundaries |
| Conversational experience | Accurate previews, explicit confirmation, masked presentation, discovery, and remediation |
| Live integration | Actual gateway, sender, approved templates, authenticated provider events, and operational drills |

Existing repository prior art includes global Skill permission tests, resource/factory-based API tests, structured table-upload tests, webhook route tests, Temporal trigger activity tests, and notification filtering/deduplication tests.

Those patterns are reusable; their existence does not prove this feature’s behavior. In particular, a webhook test with mocked signature validation does not establish provider authenticity.

### Acceptance criteria

Each case requires observable persisted state and submission evidence. “No send” means no provider submission was made, rather than merely no message being seen in a UI.

#### Configuration and access

| ID | Scenario | Required result |
|---|---|---|
| AC-01 | Authorized user describes a policy | Skill produces typed configuration covering all required fields and surfaced defaults |
| AC-02 | Required field or date semantics are unclear | Activation is blocked with a precise explanation |
| AC-03 | User requests arbitrary runtime SQL or recipient inference | Configuration is rejected; no executable expression or inferred recipient is stored |
| AC-04 | Exact tested policy is explicitly activated | Immutable approved version becomes active and is represented in audit history |
| AC-05 | Stale or reused confirmation is submitted | No additional mutation or sending occurs |
| AC-06 | Two conversations edit the same draft | Stale edit is rejected with the current version and differences |
| AC-07 | Conversation disconnects after mutation commits | Retry returns the existing result without duplicating the action |
| AC-08 | Original conversation is deleted | Authorized user can still retrieve the policy through the Skill |
| AC-09 | User lacks policy, directory, connection, or sensitive-data permission | Access/action is rejected without exposing protected data |
| AC-10 | Cross-workspace IDs are supplied through tools, APIs, or jobs | Request fails closed in production behavior |
| AC-11 | Workspace feature gate is enabled | Skill becomes available; no policy activates automatically |

#### Source and directory

| ID | Scenario | Required result |
|---|---|---|
| AC-12 | Gateway returns a valid LOA | Correct stable identity, calendar date, POC reference, and lifecycle are normalized |
| AC-13 | Gateway errors or returns an incomplete enumeration | No deletion is inferred; affected work blocks |
| AC-14 | Authoritative fetch returns `NotFound` | Pending work cancels with recorded reason |
| AC-15 | Records share update timestamps or span pagination | Stable traversal does not silently skip records; checkpoint advances only after success |
| AC-16 | Required date, POC, number, or template field is missing | Occurrence blocks, no send occurs, and owner notification is generated |
| AC-17 | New complete directory snapshot is uploaded | Candidate is created without changing active routing |
| AC-18 | Duplicate IDs, conflicting numbers, invalid E.164, or malformed required values exist | Candidate cannot activate |
| AC-19 | Different POCs share one valid number | Warning and explicit confirmation are required |
| AC-20 | Candidate intentionally removes a required POC | Impact preview identifies affected work; confirmed activation blocks that work without fallback |
| AC-21 | Concurrent directory activations occur | One wins; the other confirmation becomes stale |
| AC-22 | Preview is under 15 minutes old but source evidence exceeds ten minutes | Activation is rejected pending refreshed evidence |
| AC-23 | A bound policy/version/watermark changes | Existing preview cannot authorize activation |
| AC-24 | Uploaded canonical content matches the active version | No duplicate version and no automatic validity extension |
| AC-25 | Authorized re-attestation succeeds | New immutable attestation extends validity; directory content remains unchanged |
| AC-26 | Directory expires | New submissions block; warning/incident state is correct |
| AC-27 | Valid replacement resolves expiry | Still-valid blocked occurrences reevaluate; expired work remains unsent |
| AC-28 | Directory is deliberately deactivated and later reactivated | Policies remain paused until explicitly resumed |
| AC-29 | POC or number changes before `SUBMITTING` | Current exact mapping is used; stale preparation does not send |
| AC-30 | Directory changes after `SUBMITTING` | Existing attempt remains immutable and no extra attempt is created |
| AC-31 | Generic AI/table tools attempt runtime-directory access | Access is unavailable or rejected |
| AC-32 | Original source file is moved/deleted | Materialized active routing remains governed by its own lifecycle; warning is raised |

#### Scheduling, lifecycle, and delivery

| ID | Scenario | Required result |
|---|---|---|
| AC-33 | Before/on/after-date and overdue schedules are previewed | Correct local dates, UTC instants, calendar adjustments, and validity boundaries are shown |
| AC-34 | Quiet hours delay work beyond validity | Occurrence becomes `EXPIRED_UNSENT`; no late submission |
| AC-35 | Policy activates against already-overdue LOAs | Only prospective steps are planned unless explicit catch-up was confirmed |
| AC-36 | ERP due date changes | Old pending occurrences are superseded; submitted history is preserved |
| AC-37 | LOA enters any accepted terminal status | Pending work cancels and terminal latch is recorded |
| AC-38 | ERP later moves the LOA back to an eligible status | Reminders remain stopped until explicit authorized record-level resume |
| AC-39 | Policy or POC changes after an occurrence was delivered | No automatic replay of that logical reminder |
| AC-40 | Several workers claim the same occurrence | Database-backed coordination prevents ordinary duplicate submission |
| AC-41 | Worker crashes before or around provider submission | Recovery preserves the attempt and handles possible submission without blind retry |
| AC-42 | Definitive transient non-acceptance occurs | Bounded retry is allowed only inside `validUntil` |
| AC-43 | Permanent recipient/template/suppression failure occurs | No blind retries or email fallback; reason and incident are visible |
| AC-44 | Duplicate or out-of-order provider events arrive | Valid history converges idempotently without extra attempts |
| AC-45 | Invalid signature or mismatched provider account arrives | Event is rejected/isolated and cannot alter another tenant’s state |
| AC-46 | Digest contains multiple LOAs | Submitted membership, count, secure destination, and per-member delivery linkage are accurate |
| AC-47 | Digest member becomes terminal or blocked before submission | It is excluded from the submitted representation and is not marked delivered |
| AC-48 | Very large policy is activated | No business-volume cap or volume-only pause is imposed; fairness and validity remain enforced |

#### Uncertainty and late evidence

| ID | Scenario | Required result |
|---|---|---|
| AC-49 | An attempt remains `UNKNOWN` past 24 hours or 30 days | Time alone does not finalize it or authorize resend |
| AC-50 | Later occurrence for the same scope becomes `DELIVERED` or `READ` | Earlier matching uncertainty becomes `FINAL_UNKNOWN` exactly once |
| AC-51 | Later occurrence is only accepted, sent, failed, expired, or uncertain | Earlier attempt remains `UNKNOWN` |
| AC-52 | Several later occurrences are uncertain, then one is delivered | All matching preceding unknown attempts finalize without resending |
| AC-53 | Later delivery was persisted before the earlier unknown result | Persistence/reconciliation still discovers the qualifying event |
| AC-54 | Earlier occurrence’s callback arrives late | Arrival order does not make it a qualifying later reminder |
| AC-55 | Later qualifying reminder uses a new policy version or POC | It still finalizes earlier matching uncertainty |
| AC-56 | Delivery belongs to another policy, workspace, source namespace, or LOA | It does not finalize the original attempt |
| AC-57 | Qualifying delivery is a digest | Only included LOAs with qualifying later occurrences are affected |
| AC-58 | Temporary pause, outage, expiry, disconnection, or open circuit occurs | Uncertainty remains unresolved |
| AC-59 | Authoritative terminal/deletion, archival, or permanent suppression occurs | Matching uncertainty becomes `FINAL_UNKNOWN` |
| AC-60 | User requests resend while occurrence is `UNKNOWN` | Request is rejected without submission |
| AC-61 | Authorized resend follows `FINAL_UNKNOWN` | Current eligibility, directory, suppression, timing, and duplicate confirmation are enforced |
| AC-62 | Original delivery arrives before replacement submission | Pending replacement is cancelled |
| AC-63 | Original delivery arrives after replacement enters `SUBMITTING` | Both timelines remain; possible duplicate is reported; no third send |
| AC-64 | Late authenticated evidence arrives after eligible recipient-data purge | History is corrected using retained linkage without recreating deleted data |

#### Operations, retention, and recovery

| ID | Scenario | Required result |
|---|---|---|
| AC-65 | Three ambiguous submissions occur consecutively within ten minutes | Connection circuit opens and prevents ordinary new submissions |
| AC-66 | Half-open probe succeeds unambiguously | Circuit follows its rule; independent health blocks and incident criteria remain enforced |
| AC-67 | One dependency failure affects many LOAs | One aggregated incident is updated; per-occurrence notification flooding does not occur |
| AC-68 | Incident remains unacknowledged for four business hours | Administrator escalation occurs with deduplicated routing |
| AC-69 | User acknowledges or snoozes an incident | Execution remains blocked; required summaries/escalations remain effective |
| AC-70 | Dependency passes recovery checks | Incident closes only after two healthy checks and complete successful reconciliation |
| AC-71 | Same failure recurs within 24 hours | Existing incident reopens; later recurrence creates a linked incident |
| AC-72 | Policy owner leaves | Immediate `Paused / owner_missing`; reassignment alone does not silently resume |
| AC-73 | Directory uploader leaves but stewardship remains | Valid directory remains usable |
| AC-74 | Directory steward and fallback both disappear | Dependent policies pause with the agreed reason |
| AC-75 | Source or WhatsApp connection is deliberately removed | Dependency preview, credential handling, paused policies, preserved in-flight history, and explicit recovery are enforced |
| AC-76 | Batch resume includes healthy and unhealthy policies | Only passing policies resume; failures retain precise reasons |
| AC-77 | Protected directory version reaches normal retention age | Purge remains blocked while active or required by unresolved attempts |
| AC-78 | Last protecting unknown attempt becomes `FINAL_UNKNOWN` | Its lock is removed; all other protections are still checked |
| AC-79 | Eligible directory purge succeeds | Recoverable execution numbers are removed; permitted audit linkage remains |
| AC-80 | Source file remains after execution-data purge | Result explicitly reports the remaining copy |
| AC-81 | Unactivated draft reaches 30 days | Its materialized data is purged without affecting active versions or source files |
| AC-82 | Authorized sensitive reveal occurs | Access is audited without copying the full number into audit/log output |
| AC-83 | Emergency stop occurs at any supported scope | No new attempt crosses `SUBMITTING`; submitted work remains reconciled |
| AC-84 | Restart follows an emergency stop | Health, reconciliation, preview, authorization, and valid canary are required |
| AC-85 | Database/worker recovery or software rollback occurs | Ledger/idempotency history is preserved or reconciled; no blind external replay |
| AC-86 | Tenant offboards | Future sending stops, access is revoked, and retained execution/data obligations are accounted for |
| AC-87 | Another entity mapping is exercised through contract fixtures | Shared runtime operates without adding client-specific branches or schemas |

Pilot entry and exit must additionally satisfy the rollout gates above. Unavailable live dependencies are recorded as blocked evidence, never as passed acceptance.

## Out of Scope

The initial release excludes:

- Email reminders and email fallback.
- SMS, voice, Slack, Teams, and other delivery channels.
- Client-specific code, schemas, or deployments inside the shared platform.
- ERP write-back and platform overrides of LOA dates, POC assignments, or business status.
- PO-header date/status changes previously proposed during discovery.
- Vendor-phone, free-text, fuzzy, semantic, or LLM-selected recipient routing.
- Live Google Sheet synchronization; the initial input is an uploaded snapshot.
- A general-purpose automation builder.
- Personal one-off reminders, case management, or task-management workflows.
- Separate reminder/policy dashboards and sidebar sections.
- Public document portals and message attachments.
- Runtime-generated or runtime-translated message wording.
- Ordinary-user consent/opt-out controls inside policy setup.
- Two-way WhatsApp conversations, AI replies, interactive reply experiences, media sending, inboxes, and human handoff.
- WhatsApp marketing campaigns, bulk prospecting, and authentication/OTP.
- A promise of mathematically exactly-once provider delivery.
- Universal ERP compatibility or production readiness without integration evidence.
- Time-based finalization of uncertain deliveries.

Future capabilities must preserve the shared contracts and tenant boundary but require their own product scope before exposure.

## Further Notes

**Decision precedence.** This draft consolidates Q1–Q191. The following supersessions are explicit:

| Earlier recommendation | Controlling requirement |
|---|---|
| Email plus WhatsApp and email fallback | WhatsApp-only initial release |
| PO-header date and new PO delivery status | Existing LOA due date, POC, and lifecycle |
| Vendor phone as first recipient | Exact current LOA POC-directory mapping |
| Automatic collapse of duplicate POC rows | Later hard validation failure for duplicate POC IDs |
| Owner-reassignment grace period | Immediate `Paused / owner_missing` |
| Volume-based policy caps or automatic digest conversion | No policy business cap; explicit delivery mode and operational fairness |
| Manual resend while unresolved | No resend while `UNKNOWN` |
| 24-hour unresolved transition and 30-day finalization | Event-based `UNKNOWN → FINAL_UNKNOWN` |

**Review status.** Product decisions are drawn from the confirmed conversation. Logical data contracts, test boundaries, and acceptance criteria express those decisions in a form suitable for implementation review. Exact physical table layout, endpoint names, and internal helper structure remain implementation details.

**Evidence status.** Historical discovery notes were used for continuity and checked against the recovered decision rounds. Current repository inspection confirmed reusable platform patterns and the LOA source fields. No live gateway, WhatsApp sender, delivery, or rollout acceptance test was performed while preparing this draft.

**Skill application.** `to-spec` supplied the specification structure and emphasis on observable behavior at shared test boundaries. Publication and ticket creation were omitted as requested.
