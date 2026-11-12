# WhatsApp Integration Research for Uday (Phases 1 & 2)

**Research date:** 2026-11-12
**Method:** Primary sources only — Meta developer docs (developers.facebook.com), WhatsApp Business (whatsappbusiness.com / business.whatsapp.com), WhatsApp FAQ, Meta Business Help Center — except Section 11 (BSPs), where vendor pages are primary for vendor claims. Every claim carries its source URL. Ambiguities are flagged explicitly.

**Important doc-structure note (as of Nov 2026):** Meta restructured its developer docs. The old canonical path `developers.facebook.com/docs/whatsapp/**` now redirects to (or 404s into) `developers.facebook.com/documentation/business-messaging/whatsapp/**`. Both forms appear below; where a `/docs/whatsapp/...` URL was fetched successfully it still resolves. Meta also renamed concepts: the "WhatsApp Business Account (WABA)" is splitting into a **WhatsApp Account (WAAC)** + **Messaging account** (templates, billing), and the "Business Manager / Business Portfolio" terminology is in transition. Existing `waba_id`s remain valid. (Source: https://developers.facebook.com/docs/whatsapp/embedded-signup, fetched 2026-11-12.)

---

## 1. Product landscape & decision frame

**The four options:**

| Option | Status (2026-11) | Fit for Uday |
|---|---|---|
| **WhatsApp Business Platform — Cloud API** | The only first-party API going forward. Hosted by Meta, Graph-API-based, JSON. Default throughput 80 msgs/sec/number. | **This is the integration target.** |
| **On-Premises API** | **Dead.** New features stopped after v2.53 (Jan 9, 2024); number registration for On-Prem blocked since Jul 1, 2024 (error 1005); final client v2.63 expired **October 23, 2025** — messages to/from On-Prem numbers "will not be delivered." (Source: https://developers.facebook.com/docs/whatsapp/on-premises/sunset) | None. |
| **WhatsApp Business mobile / desktop app** | The consumer-grade app for SMEs. Not an API; not multi-tenant; can't be automated by a SaaS. Numbers on the app CAN coexist ("app coexistence") when onboarded via Embedded Signup. | Not for product integration. |
| **BSPs (Twilio, 360dialog, Gupshup, Wati, AiSensy...)** | Resellers/wrappers over the same Cloud API. See §11. | Alternative delivery rail, same underlying rules. |

**Adjacent Meta products found while researching (do not confuse with Cloud API):** Marketing Messages (MM) API (optimized marketing sends, "up to 9% higher delivery"), Meta Business Agent (Meta-hosted AI agents, live since Jul 1, 2026, token-priced — see §5). (Source: https://developers.facebook.com/docs/whatsapp/overview)

**What a direct Cloud API integration requires** (all four assets): a **business portfolio** (mandatory container), a **WhatsApp account** (phone numbers, display name), a **Messaging account** (templates, billing), and a **business app** with access tokens/permissions. (Sources: https://developers.facebook.com/docs/whatsapp/cloud-api/overview, https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started)

**Groups API — status changed:** the Cloud API now has a full **Groups API** (create groups, invite links, send/receive group messages). Open to businesses with an **Official Business Account (OBA)**. Details in §8 — this changes the historical "no groups" answer.

---

## 2. Accounts & onboarding

### 2.1 Phone number registration & constraints
(Source unless noted: https://developers.facebook.com/docs/whatsapp/cloud-api/phone-numbers — fetched 2026-11-12)

- **A number with an active consumer/business WhatsApp account cannot be registered** until that account is deleted (banned numbers must appeal first).
- Eligibility: you must own the number; it needs a country + area code (no short codes); it **must be able to receive voice calls or SMS** for the verification OTP.
- **Landlines and VoIP numbers ARE usable**: SMS OTP "Not Recommended" for both, **Voice OTP "Standard"**. Mobile is the recommended type. Pager numbers unsupported. Numbers behind IVR (e.g. toll-free) can register only if they accept international calls and can redirect the registration call to a human/mailbox (Meta provides 1–2 calling numbers to allow-list).
- Verification via API: `POST /{PHONE_NUMBER_ID}/request_code` (`code_method`: `SMS`|`VOICE`, 2-char `language`) → `POST /{PHONE_NUMBER_ID}/verify_code`. Already-verified → HTTP 400 error 136024. A **two-step verification PIN** must be set at registration.
- **Critically:** adding a number via App Dashboard / WhatsApp Manager / Embedded Signup does NOT finish registration — you must call the **register endpoint** (Cloud API) to complete it.
- **Meta-revided numbers:** No official Meta number rental program exists in current docs. What exists is the **free auto-generated test number** (country not documented; community consensus: a US +1 number) created when you complete Get Started. For production you bring your own number (carrier/VoIP). (Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers)
- **Limits:** new business portfolios capped at **2 registered numbers**; raised to 20 when the business is verified or reaches the 2,000 messaging limit. Numbers can't be deleted via API (WhatsApp Manager only; not within 30 days of sending paid messages).
- **Number format:** E.164 with `+` is best practice. **Without `+`, your business number's country code is prepended** — the docs' own example: an India-based business sending `(631) 555-1234` without `+` reaches `+916315551234` ("potentially wrong number"). For Uday: always store/send as `+91XXXXXXXXXX`.

### 2.2 Display names & business verification
- Display name required at registration; statuses via `fields=name_status` (beta): APPROVED, AVAILABLE_WITHOUT_REVIEW, DECLINED, EXPIRED, PENDING_REVIEW, NONE. (Source: phone-numbers doc above)
- **Business verification** (Meta Business Suite → Security Center) is required to: scale messaging limits beyond the base path, raise the number cap (2→20), raise template limits (250→6,000), take WhatsApp permissions to Advanced Access / app Live mode, and onboard >10 customers via Embedded Signup. (Sources: https://developers.facebook.com/docs/whatsapp/messaging-limits, https://developers.facebook.com/docs/whatsapp/message-templates/guidelines, https://developers.facebook.com/docs/whatsapp/embedded-signup, https://www.facebook.com/business/help/2058515294227817)

### 2.3 Embedded Signup (the multi-tenant path)
(Source: https://developers.facebook.com/docs/whatsapp/embedded-signup — fetched 2026-11-12)

- **What it is:** a Facebook-Login-for-Business flow (JS SDK button on your site) that lets a SaaS (Uday) onboard **its customers' own WhatsApp numbers**. Customer authenticates with Meta credentials, accepts terms, picks/creates a business portfolio + WhatsApp account, enters + verifies their phone number, chooses a display name.
- **What you get:** `waba_id`, `phone_number_id`, and a `code` in the `FB.login` callback — then **server-side** you must: exchange the code for a customer-scoped **business token**, **register the number for Cloud API** (skipped for WhatsApp Business app coexistence), **subscribe your app to webhooks** on the customer's Messaging account, and (Solution Partners only) share your credit line.
- **Customer ownership stays with the customer** — they keep unrestricted WhatsApp Manager access; you "cannot restrict this access in any way."
- **Eligibility:** Tech Provider or Solution Partner. Requires `whatsapp_business_management` + `whatsapp_business_messaging` permissions and **App Review (Advanced Access)** before onboarding real customers. Business Verification + App Review + Access Verification raises the onboarding cap from **10 to 200 new customers per rolling 7 days**.
- Non-partner-attached customers must add a **payment method** before messaging.
- **Deprecation:** Embedded Signup **v2/v3 deprecated October 15, 2026** — migrate to v4. (This matters for implementation timing: build on v4 only.)

### 2.4 Dev mode vs live mode
- In development mode the app can message only the **test number's allow-listed recipients**: up to **5 recipient phone numbers**, managed via API Setup → "Manage phone number list". This 5-recipient cap is documented in community/third-party sources and in Meta's API Setup UI; **I could not find it stated on a current official docs page** — treat as "well-established behavior, verify in dashboard". (Sources: https://leadnotifi.com/articles/whatsapp-test-number-add-recipients, https://stackoverflow.com/questions/72628983)
- Production messaging limits (unique customers business-initiated per rolling 24h, **portfolio-level**, shared across all numbers): **250 (new portfolios) → 2,000 → 10,000 → 100,000 → Unlimited**. Note: the old 1,000 tier no longer exists in the current doc. Path to 2,000: business verification (self, partner) OR 2,000 delivered messages to unique users in 30 days with high-quality templates. Above 2,000: automatic scaling when quality is high across all templates AND ≥50% of limit used in last 7 days (raise within 6 hours). Check via WhatsApp Manager (Account tools → Messaging limits) or `fields=whatsapp_business_manager_messaging_limit` (old `messaging_limit_tier` deprecated). (Source: https://developers.facebook.com/docs/whatsapp/messaging-limits)
- Some webhooks are not delivered in dev mode — app must be **Live** for full webhook delivery. (Source: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks)

---

## 3. Auth & access

### 3.1 Addressing model
- **Send messages:** `POST /{PHONE_NUMBER_ID}/messages` — addressed by the **phone number ID** (not the raw number, not the WABA id).
- **Manage assets** (templates, phone numbers, subscriptions): `/{WABA_ID}/...` (Business Management API).
- Business portfolio id governs limits/billing level.
- New wrinkle: if the token covers multiple Messaging accounts on one number, include `messaging_account_id`. Recipients can also be addressed by **BSUID** (`recipient` field) instead of a phone number — authentication templates can't go to a BSUID (error 131062). If the user adopted a username, webhooks may omit `wa_id`/`from` in favor of the BSUID. (Sources: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages, https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks)

### 3.2 Tokens
- **Temporary token** from App Dashboard: "expires quickly" (~24h) — unsuitable for production.
- **System user token** (Business Settings → create system user, assign app + WhatsApp account with full control, generate token): permanent, used in production. (Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started)
- Embedded Signup additionally yields **business tokens** (customer-scoped) via code exchange.

### 3.3 Permissions/scopes
- `whatsapp_business_messaging` — sending + `messages`/`calls` webhooks.
- `whatsapp_business_management` — template/asset management + other webhooks.
- `business_management` — for system users / credit management.
- Advanced Access via **App Review** (+ business verification) needed for Live/production and for Embedded Signup onboarding of customers. (Sources: get-started + embedded-signup docs above)

---

## 4. Outbound messaging — Phase 1 core

### 4.1 The template requirement & 24h window semantics
(Sources: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages, https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages)

- **Business-initiated (outbound-first) messages MUST use an approved template.** Free-form (non-template) messages are only allowed **within the 24-hour customer service window**.
- **Window semantics:** opens and **resets with each inbound user message** (and user call). Non-template messages "can only be used to respond — not reach out — to users."
- **Templates can be sent at any time** — inside or outside the window. (Pricing differs by context — see §5.) A user reply to a template re-opens/resets the window (this is how Phase 2 conversations keep free-form replies alive).
- Outside the window without a template → error **131047** ("More than 24 hours have passed since the recipient last replied to the sender number") — see §10.

### 4.2 Template categories & auto-categorization
(Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-categorization — fetched 2026-11-12)

- **Utility:** "Enable businesses to follow up on user actions or requests, since these messages are typically triggered by user actions." Requires BOTH non-promotional content AND (user-specific/requested OR "essential or critical"). Documented examples: order confirmations, shipping updates, refunds, balance updates, payment/billing reminders for an existing service, **asking a user to upload a photo/document to finish profile setup** (→ Uday's document-collection nudges fit), opt-in/opt-out confirmations.
- **Marketing:** "generate awareness... drive sales and retarget."
- **Authentication:** identity verification / OTP (strict structure; one-tap/zero-tap autofill on Android).
- **Reminders:** appointment/task reminders are not explicitly enumerated; they qualify as utility when tied to a specific user action/request and non-promotional. **Risk:** utility templates that read promotional get reclassified.
- **You pick a category; Meta's AI validates it.** Since **April 9, 2025**, a utility submission that should be marketing is **approved AS MARKETING** (auto-recategorization is now default; old `allow_category_change` toggle gone). Status outcomes: APPROVED / PENDING / REJECTED (`INCORRECT_CATEGORY`).
- **In-production auto-reclassification:** utility→marketing with 1-day notice (email/webhook/Manager); **since April 16, 2025** businesses previously warned for misuse get **instant** flips with no notice — status stays APPROVED, **pricing silently shifts to marketing** (~7.5x the utility rate in India). Marketing/utility→should-be-auth: rejected on the 1st of the following month, no review. Compare `category` vs `correct_category` fields via API to detect drift.
- **Appeals:** WhatsApp Manager → Business Support → Template Category Updates → Request Review, within 60 days.
- **Misuse enforcement ladder:** warning → utility rate-limiting (7+ days) → utility restriction (7–30 days, utility templates recategorized to marketing) → portfolio-level restriction (30 days).

### 4.3 Template structure, languages, lifecycle
(Sources: https://developers.facebook.com/docs/whatsapp/message-templates/guidelines, https://developers.facebook.com/docs/whatsapp/business-management-api/message-templates, https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-features-and-limits, https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/supported-languages)

- Components: **header** (text 60 chars / media), **body** (text **1,024 chars**), **footer** (60 chars), **buttons**.
- Buttons: **quick reply up to 10** (20-char labels per the direct-send limits table; 25-char per several BSP mirrors — the official page's two tables differ slightly; plan for 20), **CTA (URL / phone) up to 2**, **voice-call 1**, **copy-code** (25-char label), **Flow button**. Quick replies and CTAs cannot be mixed in one template. (In-session interactive messages: only **3** buttons / **10-item** lists — §7.)
- Variables: `{{1}}..{{n}}` positional (default) or **named** `{{var_name}}` (`parameter_format: named`); **example values required at creation**; send-time values must match count/order (else error 132000).
- Name: lowercase alphanumeric + underscores, ≤512 chars; **not unique across languages** (same name + different `language` is the pattern for translations).
- **Languages:** one `language` code per template instance; Meta does not translate — you supply each translation. **Hindi = `hi` (there is no `hi_IN` in Meta's list)**; English = `en` / `en_US` etc. Create the same template in `en` + `hi` as two instances. A message can be sent in any approved language variant regardless of user's app locale. (Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/supported-languages)
- **Creation rate limit: 100 templates/hour/Messaging account.** Review: automatic on create/edit, **up to 24 hours**. Statuses: In-Review / Rejected / Active (Quality pending|High|Medium|Low) / Paused / Disabled / Appeal Requested. Medium/Low quality still sendable; **Paused & Disabled cannot be sent**. Edits trigger re-review. Inactive 12+ months → auto-archived → deleted after 28 days unless unarchived.
- **Counts:** 250 templates/Messaging account (unverified portfolio) → **6,000** (verified + approved display name).
- Track via `message_template_status_update` webhook; query `GET /{TEMPLATE_ID}?fields=status` anytime.
- Quality/pacing: delivery order between sequential messages is NOT guaranteed — wait for the `delivered` webhook before sending the next in a sequence. Default TTL 30 days (auth templates 10 min).

### 4.4 Template creation via API
```
POST /v23.0/{WABA_ID}/message_templates
{ "name": "doc_collection_nudge", "language": "en",
  "category": "utility", "components": [ {"type":"body",
  "text":"Hi {{1}}, please share {{2}} for tender {{3}} by {{4}}.",
  "example": {"body_text": [["Ravi","the GST certificate","IREPS/2026/041","5 PM today"]]} } ] }
```
(Source: business-management-api/message-templates above.) Management (edit/pause/delete) endpoints live in the separate Template Management reference; media headers need a Resumable-Upload-API asset handle.

### 4.5 Opt-in policy (policy requirement BEFORE business-initiated messaging)
(Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in — fetched 2026-11-12)

Requirements (quoted):
- "Businesses must clearly state that a person is opting in to receive communication from the business."
- "Businesses must clearly state the business's name that the person is opting in to receive messages from."
- "Businesses must comply with applicable law."

- **November 2024 policy change:** opt-in "can be general and not specifically for WhatsApp" IF (a) the person gave their mobile number AND (b) the business got opt-in permission confirming they want messages from that business. (Channel-specific consent no longer mandatory at policy level — but a WhatsApp-scoped consent is still cleaner for quality rating.)
- Acceptable collection methods are up to the business: SMS, website, phone/IVR, in person/on paper — any method that satisfies the three requirements + law. (wa.me/QR "click to chat" as an opt-in UX: see §11 note on entry points; the getting-opt-in page itself doesn't mention them.)
- Guidance: scope opt-in by message category, provide clear opt-out and honor it; users can block/report; sustained low quality → rate limiting. **Proof-of-opt-in retention is not addressed in current docs** (older policy required keeping proof; treat as best practice + Indian law DPDP Act consent records).

### 4.6 Send API (payload shapes)
(Source: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages)

```
POST /{PHONE_NUMBER_ID}/messages
{ "messaging_product": "whatsapp",
  "recipient_type": "individual" | "group",
  "to": "+919876543210",            // or recipient: BSUID
  "type": "text",                    // template|text|image|video|audio|document|sticker|location|contacts|interactive|reaction
  "text": { "preview_url": true, "body": "..." } }
```
- Types: **text, template, image/video/audio/sticker (captions optional), document, location + location-request, contacts, interactive (reply buttons, lists, CTA URL, voice-call button, Flow), reaction (emoji)**. Address request also exists.
- **Reply/threading:** include `"context": { "message_id": "<inbound wamid>" }` to quote-reply (official Message API reference: https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/whatsapp-business-phone-number/message-api).
- Text limit **4,096 chars** (community-confirmed both directions; official message-api reference is the canonical home: https://developers.facebook.com/community/threads/1817852071912139).
- Success ≠ delivery — delivery comes via webhooks. Media sent by `link` is cached 10 min.
- Interactive in-session limits: **3 reply buttons (20-char labels), lists up to 10 options** across sections; list button 20 chars. (Sources: https://developers.facebook.com/docs/whatsapp/guides/interactive-messages, https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/interactive-list-messages)

---

## 5. Pricing (current per-message model)

### 5.1 Model & timeline
(Sources: https://developers.facebook.com/docs/whatsapp/pricing (= /documentation/business-messaging/whatsapp/pricing), .../pricing/deprecated, .../pricing/non-template-messages — all fetched 2026-11-12)

- **Jul 1, 2025:** conversation-based → **per-message pricing**. Charged **only for delivered business→user messages**, by **category × recipient's market (country calling code)**. 47 markets on the rate card as of Oct 1, 2026.
- **Nov 1, 2024 → Oct 1, 2026:** service messages (non-template, in-window replies) were **free**; **as of October 1, 2026 they are CHARGED again** at the same rate as utility/authentication. Payment method must be on file (by Sep 30, 2026) or **service messages stop being delivered**.
- **Free tier (Oct 1, 2026):** **1,000 free service messages per business phone number per month** (no rollover; charging starts at message 1,001; reactions stay free; eligible gov/non-profits free beyond tier through Dec 31, 2027).
- **Utility templates inside an open window** were free Jul 1, 2025 → Sep 30, 2026; **charged (regular rate) from Oct 1, 2026**.
- **Volume tiers** (utility + authentication + service only): portfolio-level per market×category, monthly reset, tier discounts unlock automatically (`VOLUME_BASED_PRICING_TIER_UPDATE` webhook since Oct 1, 2025).
- **Free entry point (FEP):** user messages you via **click-to-WhatsApp ad (Android/iOS), Facebook Page CTA, or WhatsApp Flows** → all categories free within the FEP window. Deprecated docs: **72 hours**; the **current pricing page says up to 7 days** (a 2026 extension; one secondary source dates it Sep 28, 2026 — treat "7 days" as current per the live pricing page, with the caveat that Meta's marketing page still says 3 days in places). FEP windows are shared across Messaging accounts on the same phone number.
- **Meta Business Agent** (Meta's hosted AI agents, live **Jul 1/Aug 1, 2026**): one global rate **$2.00 / 1M tokens**, ~20–25k tokens ≈ **4–5 US cents per message**, no free tier; token charge replaces (not adds to) the service-message charge. Relevant only if Uday ever considered Meta's agent instead of its own — Uday's agents run on Uday, so Cloud API service-message pricing is the comparison.
- **Where to check live rates:** WhatsApp Manager → account insights, and the **rate-card CSVs (16 currencies incl. INR)** linked from the pricing page ("Rate cards ... effective October 1, 2026"). The CSV links are rotating scontent.fbcdn.net URLs behind JS — not scrapable here; verify inside WhatsApp Manager. Interactive selector: https://whatsappbusiness.com/products/platform-pricing (its static text still claims service messages are free — stale vs the dev docs).

### 5.2 India rates (market = +91)
The official numbers live in the INR rate card CSV behind the interactive page. Multiple independent trackers + Indian press (citing Meta's card) converge:

| Category | INR / delivered message | Notes |
|---|---|---|
| **Utility** | **₹0.1150** | Volume-tier discounts from 25M+/month (₹0.1081 at tier 2 per one tracker) |
| **Authentication** | **₹0.1150** | Auth-international rate higher (raised Apr 1, 2026) |
| **Service** | **₹0.115** after 1,000 free/number/month | Same as utility since Oct 1, 2026 (India Today, GadgetsNow Sep 2026) |
| **Marketing** | **₹0.8631** effective Oct 1, 2026 (was ₹0.7858) | One vendor (AiSensy) lists ₹1.09 — likely their markup or a Jan 2026 card revision; **flag as unverified against the official CSV** |

Corroborating sources (all secondary, citing Meta's card): https://chatmitra.com/blog/whatsapp-business-cost-per-message, https://gadgetsnow.indiatimes.com/tech-news/whatsapp-business-messages-to-cost-more-in-india-from-october-1-revised-prices-explained/articleshow/134568280.cms, https://www.indiatoday.in/technology/news/story/business-whatsapp-messages-to-cost-more-from-october-1-in-india-pricing-revised-3005605-2026-09-29, https://www.flowcall.co/blog/whatsapp-business-api-pricing. **Action item: confirm utility ₹0.1150 and current marketing rate in WhatsApp Manager before modeling costs.**

### 5.3 Billing localization (India)
INR billing launched **Jan 1, 2026**; **mandatory migration by Dec 31, 2026** (delivery stops Jan 1, 2027 otherwise); Currency Migration API available since Jun 1, 2026. India marketing rate raised Jan 1, 2026; auth-international raised Apr 1, 2026. (Source: pricing/deprecated page above.) → Uday should provision the WABA with INR billing from day one.

### 5.4 Cost envelope for Uday (illustrative, at utility ₹0.115)
- Phase 1 reminder/doc-nudge to 20 teammates = 20 utility template sends = **₹2.30** (before any GST Meta applies; Indian press notes GST on top).
- Phase 2: each teammate's chat = free while inbound flow keeps the window open, minus the 1,000-free/month allowance per number... but note the free allowance is **per sending number**, not per teammate. 100 service replies/month beyond the free tier ≈ ₹11.5. Service tokens are cheap; the real cost driver is template volume.

---

## 6. Webhooks — Phase 2 core

(Source: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks + https://developers.facebook.com/docs/graph-api/webhooks/getting-started — fetched 2026-11-12)

### 6.1 Subscription & handshake
- Subscribe the app to the WABA's webhook fields in App Dashboard → WhatsApp → Configuration. `messages` + `calls` need `whatsapp_business_messaging`; other fields need `whatsapp_business_management`. (Embedded Signup: you do this programmatically per customer WABA.)
- **GET verification handshake:** Meta sends `hub.mode=subscribe`, `hub.verify_token` (must equal your app's Verify Token), `hub.challenge` — you validate the token and **echo `hub.challenge`**.
- Endpoint must be **HTTPS with a valid TLS cert** (self-signed unsupported). Optional **mTLS** (verify Meta client cert CN `client.webhooks.fbclientcerts.com`) or Meta-IP allowlisting (AS32934 RADB/geo-feed — IPs change; mTLS preferred).

### 6.2 Payload integrity
- Every POST carries **`X-Hub-Signature-256`** = `sha256=` + **HMAC-SHA256 of the raw request body with the App Secret**. "You don't have to validate the payload, but you should."
- Respond **200 OK** to everything, fast; do processing async.

### 6.3 Payload shapes (abbreviated)
```json
{ "object": "whatsapp_business_account",
  "entry": [{ "id": "<WABA_ID>", "changes": [{
    "field": "messages",
    "value": {
      "messaging_product": "whatsapp",
      "metadata": { "display_phone_number": "...", "phone_number_id": "..." },
      "contacts": [{ "profile": { "name": "Ravi" }, "wa_id": "919876543210" }],
      "messages": [{ "from": "919876543210", "id": "wamid.HBgL...",
        "timestamp": "1749416383", "type": "text",
        "text": { "body": "sent the GST cert" } }] } }] }] }
```
- **`from`/`wa_id` = the sender's phone number** (no `+`). Inbound media arrives as `messages[].audio|image|document|...` with a `media.id` (see §7.3). Statuses come as `statuses[]` with `status`: **sent → delivered → read | failed** (+ `errors[]`, `recipient_id`, timestamp, pricing metadata `pricing_category` / billable flag). Template events on `message_template_status_update`; account/limit events on `account_update`, `business_capability_update`, `account_alerts`.
- **Payload size up to 3 MB.**
- **Retries:** WhatsApp webhooks retry **up to 7 days with decreasing frequency** on non-200 (the generic Graph webhooks doc says 36 hours — the WhatsApp-specific 7-day figure governs WhatsApp payloads; handle duplicates/idempotency either way; batching up to 1,000 updates possible on the generic pipeline).

---

## 7. Two-way agent chat — Phase 2

### 7.1 Window mechanics
Free-form replies only within 24h of the **user's last inbound message** (each inbound resets it). Agent replies can chain freely while the user keeps writing; after 24h silence the agent must fall back to a utility template to re-open. (Sources: §4.1.)

### 7.2 Read receipts & typing indicator
(Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/typing-indicators)
```
POST /{PHONE_NUMBER_ID}/messages
{ "messaging_product": "whatsapp", "status": "read",
  "message_id": "<inbound wamid>", "typing_indicator": { "type": "text" } }
```
One call marks the inbound as read **and** shows a typing indicator; indicator ends when you reply **or after ~25 seconds** (re-issue while a long agent run streams; Gupshup docs corroborate the 25s duration).

### 7.3 Inbound media & voice notes
(Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/media)
- Inbound voice note = `messages[].audio` with `.id` + `.mime_type` (OGG/Opus is what WhatsApp voice notes are; audio ingest must handle `audio/ogg; codecs=opus`).
- **Media retrieval:** `GET /{MEDIA_ID}` → `{ url, mime_type, sha256, file_size }`; the URL **expires after 5 minutes** (re-query for fresh); download `GET <url>` **requires the access token header** (404 → refresh URL → refresh token). **Inbound media IDs expire after 7 days**; API-returned (uploaded) media lasts 30 days. For Uday: download and persist to storage immediately on webhook receipt (files into the conversation, mirroring the gmail `get_attachment` pattern).
- Upload limits (outbound): audio **16 MB** (AAC/AMR/MP3/M4A/OGG-OPUS-mono), video **16 MB** (H.264+AAC, MP4/3GPP), documents **100 MB**, images **5 MB**, stickers 100 KB static / 500 KB animated. Inbound >100 MB → error 131052.
- Errors 131052 (download failed) / 131053 (MIME mismatch) are the common inbound-media failure modes.

### 7.4 Identity: who is writing
- **There is NO login/identity layer.** The webhook gives `wa_id` (= phone number, no `+`) and `contacts[].profile.name` (self-set, unreliable). **Uday must map phone numbers → workspace users itself** (collect + verify teammates' numbers in-product at opt-in time; the phone number IS the identity key). New: **BSUID** (business-scoped user id) is appearing as a phone-independent identifier; if a user adopts a WhatsApp username, `wa_id` may be omitted — long-term, store both. (Sources: webhooks doc, send-messages doc.)

### 7.5 Length & interaction limits (for agent UX)
- Text: **4,096 chars** both directions; template body 1,024. (§4.6.)
- In-session interactive: **3 quick-reply buttons** (20-char labels) or a **list with up to 10 options**; templates: up to **10 quick replies**. Buttons are the natural "reply Yes / Snooze / Done" UX for reminders; note **groups don't support interactive messages** (§8).
- **Rate limits / throughput:** 80 msgs/sec/number default (upgradeable); **1 message / 6 seconds to the same recipient** (bursts to 45 by borrowing quota — do NOT hammer a single teammate); app-level Cloud API calls 200/hour default → **5,000/hour once a number is registered**; retry with exponential backoff on 130429/131056. (Source: https://developers.facebook.com/docs/whatsapp/cloud-api/overview)

### 7.6 Routing implication (documented facts, Uday decision)
One webhook endpoint receives ALL inbound messages for ALL WABAs the app is subscribed to (payload's `metadata.phone_number_id` tells you which number was messaged; `from` tells you which human). With a single platform number, routing = `from` → (phone→user map) → workspace/pod + agent. With per-workspace numbers (Embedded Signup), routing = `phone_number_id` → workspace, then `from` → user. No native conversation-threading API beyond message ids — Uday maintains its own conversation state. (Sources: webhooks + send-messages docs.)

---

## 8. Groups & broadcast reality check

**The historical "Cloud API cannot touch groups" answer is OUTDATED.** Current state:

(Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/groups + .../groups/reference — fetched 2026-11-12)

- **Groups API exists and is open to all businesses with an Official Business Account (OBA)** (OBA status itself requires business verification + Meta Verified branding step — an extra hurdle beyond plain Cloud API use).
- Model: **business creates the group; groups are invite-only** — the business CANNOT add participants directly; it sends each user a **"Group invite link" utility template** (copied unmodified from the Template Library; the group_id body param auto-translates to the invite link on delivery). Users opt in by clicking. Join approval can be `auto_approve` (default) or `approval_required`.
- Limits: **max 8 participants per group** (small collaboration groups by design), **10,000 groups per business number**, one Cloud API business per group. Allowed in groups: **text, media, text/media templates only** — NO interactive messages, no calls, no auth, no view-once/disappearing, no edit/delete of messages.
- Pricing: per-message pricing with webhook categories **`group_marketing` / `group_utility` / `group_service`** (per-participant billing is NOT explicitly documented — flag as open question; assume per-recipient charging until confirmed).
- **Broadcast lists:** no Cloud API API for consumer "broadcast lists". **"Message N teammates" = N individual 1:1 template sends** orchestrated by Uday, each charged per message, each gated by opt-in + template rules. The Groups API (if OBA is obtained) offers a real-group alternative for pod/task-team spaces (≤8 people fits a tender pod).
- There is also "Multi-solution Conversations" numbers where multiple BSPs share one number — Groups API unavailable for those.

---

## 9. Error codes that matter (compact table)

(Source: https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes — fetched 2026-11-12; titles/messages condensed)

| Code | Meaning | Handling |
|---|---|---|
| **131047** | "More than 24 hours have passed since the recipient last replied" — free-form sent outside window | Fall back to a (utility) template send; core Phase 2 edge |
| **131026** | "Unable to deliver message" — recipient not on WhatsApp / ToS not accepted / ancient client | Flag contact in-product; don't auto-retry |
| **130429** | "Cloud API message throughput has been reached" | Backoff + retry (4^x seconds per overview doc); reduce rate |
| **131056** | Too many messages to the SAME recipient in a short period (per-user ~1/6s) | Queue per-teammate sends; space them out |
| **80007** | WABA-level rate limit reached | Retry later; reduce query volume |
| 131048 | Sending blocked — prior messages flagged spam | Check quality status in WhatsApp Manager |
| 131064 | Messaging limit reached due to template-classification violations | Wait out automatic restriction |
| 131050 | Recipient opted out of marketing messages | Suppress marketing to that user |
| 130403 | Business has blocked the end user | Don't retry |
| **132000** | Template variable count mismatch | Validate params against template before send |
| **132001** | Template doesn't exist in that language / not approved | Check name + `language` + status |
| 132005/132012 | Translated text too long / param format wrong | Fix template or params |
| 132015/132016 | Template paused (quality) / permanently disabled | Edit + re-approve; or create new template |
| 2388019 | Template limit exceeded (250 unverified) | Get business verification (→6,000) |
| 131051 | Unsupported message type (e.g., interactive in groups) | Use a supported type |
| **131052 / 131053** | Inbound media download failed / outbound media MIME mismatch | Refresh media URL (5-min expiry); verify MIME |
| 131055 | MM API: only marketing templates supported | n/a unless Marketing Messages API |
| 131062 | Authentication template to BSUID | Use `to` for auth templates |
| 190 / 0 / 10 / (200–299) | Token expired / auth failed / permission missing | Token refresh; debugger |
| 4 | App-level API-call rate limit | Check dashboard; slow down |
| 136024 | Number already verified (request_code) | Skip straight to register |
| 1005 | (Historic) On-Prem registration blocked | n/a post-sunset |

---

## 10. India-specific notes

- **Rates:** utility/authentication ₹0.1150, marketing ₹0.8631 (Oct 1, 2026 card; see §5.2 caveats); INR billing mandatory by **Dec 31, 2026** for Indian Messaging accounts (delivery stops Jan 1, 2027 otherwise). Indian press notes GST applies on top of Meta's rates (₹0.115 → ~₹0.1357 incl. 18% GST, per India Today's worked example).
- **Hindi templates:** language code **`hi`** (no `hi_IN`); create parallel template instances per language; mixing languages inside one template is possible textually but each instance declares one `language`. (Source: supported-languages doc.)
- **TRAI/DLT:** DLT registration governs commercial **SMS/voice headers and content templates in India — it does not apply to WhatsApp (OTT) messaging**. Meta's own template approval replaces it. ⚠️ **Unverified against a primary TRAI/Meta statement** — consistent across every BSP/industry source found (e.g., wabacrm.com, botsense.io), and Meta docs never mention DLT; but no official Meta page explicitly says "DLT not required." Treat as near-certain, low residual risk. If Uday later adds SMS fallback, DLT registration becomes mandatory for that channel.
- **Phone normalization:** store teammates' numbers as E.164 (`91XXXXXXXXXX`, digits, no spaces/hyphens; always send with `+` to Cloud API, `wa.me` links WITHOUT `+`). Webhook `from`/`wa_id` arrive without `+` (e.g., `919876543210`).
- **wa.me / QR opt-in UX:** official click-to-chat link format `https://wa.me/<international number without +, brackets, or dashes>` + optional `?text=` pre-filled message; QR codes encode the same URL. (Source: https://faq.whatsapp.com/5913398998672934 "How to use click to chat"; the FAQ pages are JS-heavy — format corroborated by the FAQ search snippet.) A teammate tapping a wa.me link to the Uday number opens the 24h window AND (per current pricing page) a messaging-the-business entry point — but note: plain wa.me chats are NOT a free FEP (FEP covers CTWA ads / FB Page CTA / Flows entry); inbound itself is always free, and replies are service messages (free up to 1,000/number/month, then ₹0.115).
- **Timezone:** rate-card volume tiers reset at "12am by Messaging account timezone" — set the Messaging account timezone to Asia/Kolkata at setup (WhatsApp Manager). (Source: pricing doc.)

---

## 11. BSP alternatives (secondary-source section; vendor pages are primary for vendor prices)

All BSPs ride the same Cloud API underneath — **every Meta rule in §§2–10 (templates, windows, opt-in, per-message charges) still applies**; what you buy is onboarding, tooling, inbox, and billing simplification.

| Provider | Model (official page, as fetched/searched 2026-11) | What they add | Rough delta for India |
|---|---|---|---|
| **Direct Cloud API** | Meta per-message rates only (INR card); free test number | Nothing managed; full control; Embedded Signup for multi-tenant | Baseline: ₹0.115 utility / ₹0.115 service-after-free |
| **Twilio** | **$0.005/message** Twilio fee on top of Meta's rates (twilio.com/en-us/whatsapp/pricing, "current as of September 2026"; Oct 2026 Meta change notice: help.twilio.com/articles/53100480177819) | Global APIs, ISO-grade reliability, one bill | ~₹0.42/message platform fee — 4x Meta's utility rate; poor fit for high-volume reminders |
| **360dialog** | **€49/number/month** (€99 Premium), no markup on Meta fees (360dialog.com/pricing; docs.360dialog.com) | Managed onboarding, partner dashboard | Flat fee ≈ ₹4,500/mo/number — fine at scale, costly per-workspace in multi-tenant |
| **Gupshup** (India HQ) | Self-serve API **$0.001/message** + Meta fees (support.gupshup.io/hc/en-us/articles/360012075779); India-first tooling | DLT/SMS cross-channel, local support, India templates knowhow | ~₹0.08/msg fee — cheap; total ≈ ₹0.20/msg utility |
| **Wati** (India-focused) | SaaS plans **₹2,999–₹18,499/month** (Growth: 3 users; extra users ~₹1,299/mo) + Meta pass-through (wati.io/pricing) | Shared-team inbox, no-code flows | Platform-heavy for an API product; built for CRM use, not agent infrastructure |
| **AiSensy** (India-focused) | ₹1,500/mo Basic (unlimited users) → ₹45,000/mo; per-message India rates listed as ₹1.09 marketing / ₹0.145 utility (aisensy.com/pricing) — **their utility rate exceeds Meta's ₹0.115 card → markup** | Campaign tools, live dashboard, Google Sheets etc. | Convenient but marked-up messaging; lock-in |

**Read for Uday:** BSP markups/fixed fees buy onboarding + inbox UX that Uday doesn't need (Uday IS the agent platform). Direct Cloud API + Embedded Signup keeps per-reminder cost at the Meta card price (₹0.115) and keeps customer numbers owned by customers. Gupshup is the fallback if Meta app-review/business-verification friction blocks direct.

---

## 12. Open questions this research surfaces for the grilling session

1. **Direct Cloud API vs BSP.** Docs imply: identical template/window/opt-in rules either way; BSP adds cost (Twilio ~4x utility rate per message; 360dialog ₹4.5k/number/mo) or markup (AiSensy ₹0.145 vs ₹0.115). Direct requires: Meta app + business verification + app review for Advanced Access. Trade-off: engineering + Meta-bureaucracy vs per-message margin. (§3, §11)
2. **Platform-managed single number vs per-workspace WABA (Embedded Signup v4).** Single number: one number cap (2→20), one 1,000-free service tier, one quality rating for ALL tenants — a misbehaving workspace's spam can throttle everyone; inbound routing = phone→user map. Embedded Signup: customer owns number/billing (Uday avoids passing message costs through Meta), per-tenant quality isolation; but requires Tech Provider status, App Review, and Business Verification, onboarding cap 10→200/week, and v2/v3 deprecated Oct 15 2026 (build on v4). For Phase 1 (Uday sends to teammates from Uday's own number), single platform number is simpler; Embedded Signup matters only if customers message THEIR customers. (§2.3, §7.6)
3. **Opt-in capture UX.** Policy floor is low (name the business + state opting-in + lawful; general opt-in OK since Nov 2024). Options: in-product checkbox at invite/teammate-onboarding (cleanest, auditable), wa.me/QR link (opens window, good onboarding UX but NOT a free FEP), CTWA ads/Flows (free FEP — irrelevant internally). Also decide opt-out ("STOP" handling is ours to build; honoring is policy-required). (§4.5, §10)
4. **Template inventory & language mix.** Which templates in `en` vs `hi` vs both? Same name per language; auto-recategorization (utility→marketing flips pricing 7.5x, sometimes instantly since Apr 16 2025) argues for conservative, clearly transactional template copy: "task {{1}} due {{2}}" style; document-collection nudges have a documented utility precedent. Who owns template creation — platform-level (shared inventory across workspaces) or per-workspace templates? 250-template cap until verified. (§4.2, §4.3)
5. **Phone→user identity binding.** No native identity: wa_id is just the phone. Teammates' numbers must be collected AND verified in-product (e.g., send verification code via WhatsApp itself — which needs an authentication template — or trust the workspace member directory). Decide what happens when a teammate's WhatsApp number changes / is shared. (§7.4)
6. **Groups limitation → 1:1 fan-out.** No broadcast-list API; "notify the pod" = N 1:1 utility sends (₹0.115 each, each needs opt-in). Groups API exists now but needs OBA (verification + branding) and caps at 8 participants, no interactive messages — viable for tender-pod team rooms later, not for v1 notifications. (§8)
7. **Cost envelope per reminder at Indian rates.** Utility ₹0.115/delivered (+GST), service ₹0.115 after 1,000 free/number/month (since Oct 1 2026 — service is NO LONGER FREE; this changes Phase 2 unit economics vs everything written before Oct 2026), marketing ₹0.8631 if any template gets reclassified. Model both categories + a reclassification-contingency. Payment method must be on file or delivery stops outright. (§5)
8. **Inbound routing to the right agent/workspace.** Single number: route on `from` after phone→user lookup; decide fallback for unknown numbers (auto-onboard flow? ignore?). Per-workspace numbers: route on `phone_number_id`. 24h window per user×number — how do scheduled agent follow-ups survive window expiry (template re-opener cadence)? (§7.6, §4.1)
9. **Notification frequency / user preferences.** Policy punishes spam via quality rating → tier downgrades (limits are portfolio-level!), template pausing, and per-user blocks. Need per-teammate digests/quiet hours/kill-switch in-product; Meta gives no native preference API. (§2.4, §4.3)
10. **Ops/compliance leftovers.** INR billing election before Dec 31 2026; Messaging-account timezone → Asia/Kolkata; webhook idempotency (7-day retries, duplicates); media download within 5-minute URL expiry / 7-day inbound-id expiry; typing-indicator 25s loop for long agent runs; rate shaping 1 msg/6s/user. (§5.3, §6.3, §7.2, §7.3, §7.5)

---

## Sources (primary unless marked)

**Meta developer docs (developers.facebook.com):**
- WhatsApp overview: https://developers.facebook.com/docs/whatsapp/overview
- On-Premises sunset: https://developers.facebook.com/docs/whatsapp/on-premises/sunset
- Get started (new path): https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started
- Cloud API overview: https://developers.facebook.com/docs/whatsapp/cloud-api/overview
- Phone numbers: https://developers.facebook.com/docs/whatsapp/cloud-api/phone-numbers · https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers · .../business-phone-numbers/media · .../business-phone-numbers/registration
- Embedded Signup: https://developers.facebook.com/docs/whatsapp/embedded-signup
- Messaging limits: https://developers.facebook.com/docs/whatsapp/messaging-limits
- Pricing: https://developers.facebook.com/docs/whatsapp/pricing (= /documentation/business-messaging/whatsapp/pricing) · .../pricing/deprecated · .../pricing/non-template-messages · .../pricing/conversation-based-pricing · .../pricing/authentication-international-rates
- Templates: guidelines https://developers.facebook.com/docs/whatsapp/message-templates/guidelines · creation https://developers.facebook.com/docs/whatsapp/business-management-api/message-templates · categorization https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-categorization · overview https://.../templates/overview · review https://.../templates/template-review · languages https://.../templates/supported-languages
- Opt-in: https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in
- Send messages: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages · Message API reference https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/whatsapp-business-phone-number/message-api
- Interactive: https://developers.facebook.com/docs/whatsapp/guides/interactive-messages · https://.../whatsapp/messages/interactive-list-messages
- Typing indicators: https://developers.facebook.com/documentation/business-messaging/whatsapp/typing-indicators
- Webhooks: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks · https://developers.facebook.com/docs/graph-api/webhooks/getting-started
- Groups: https://developers.facebook.com/documentation/business-messaging/whatsapp/groups · .../groups/reference
- Error codes: https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes
- Features & limits: https://developers.facebook.com/documentation/business-messaging/whatsapp/direct-send/supported-features-and-limits

**WhatsApp Business / Meta Business:**
- Platform pricing (interactive): https://business.whatsapp.com/products/platform-pricing (redirects to whatsappbusiness.com)
- Messaging policy: https://whatsappbusiness.com/policy
- Click to chat (wa.me): https://faq.whatsapp.com/5913398998672934
- Business verification: https://www.facebook.com/business/help/2058515294227817
- WABA billing: https://www.facebook.com/business/help/2225184664363779

**BSP official pages (§11):** twilio.com/en-us/whatsapp/pricing · help.twilio.com/articles/53100480177819 · 360dialog.com/pricing · docs.360dialog.com/docs/get-started/pricing · support.gupshup.io/hc/en-us/articles/360012075779 · wati.io/pricing · aisensy.com/pricing

**Secondary corroboration (flagged in-text):** chatmitra.com, gadgetsnow.indiatimes.com, indiatoday.in, flowcall.co, amomic.in, leadnotifi.com, stackoverflow.com/questions/72628983, reddit/r/n8n + r/WhatsAppApiPlatform, wabacrm.com, botsense.io (DLT).

**Explicitly unverified / caveats:**
- India marketing rate (₹0.8631 vs ₹1.09 discrepancy across sources; official CSV not machine-readable here) — confirm in WhatsApp Manager.
- Dev-mode "5 recipients" limit — not found on a current official page; UI + community only.
- FEP window "7 days" (current pricing page) vs "72 hours" (deprecated pages, Business Help Center, marketing site) — a 2026 extension appears underway; verify at implementation time.
- DLT non-applicability to WhatsApp — universal industry consensus, no primary Meta/TRAI statement located.
- Groups per-participant billing — not documented; assume per-recipient until confirmed.
