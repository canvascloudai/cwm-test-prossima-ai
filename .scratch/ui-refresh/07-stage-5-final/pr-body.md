## Description

Stage 5 (final) of the approved staged UI redesign: command palette, People & Usage admin pages, Welcome/onboarding, and the mobile bottom tab bar — styled to the approved deck (`.cmd*`, `.stat`/`.pool`, `.welcome*`, `.m-tabbar` targets). Re-style only: every existing control, tab, permission gate, shortcut, and behaviour survives (function matrix 19/19 on the redesigned build vs pre-redesign baseline; only the new tab bar differs).

- **Command palette** (`front/components/command_palette/`): `660px` `r18` dialog (`border-border-dark bg-overlay-background`), `60px`/`17px` search input, `46px` `r10` items with active `bg-selected text-highlight`, `11.5px` uppercase tracked group headers, `44px` keyboard-hint footer advertising only actually-bound keys (search: ↑↓/↵/Esc; action phase adds ⌫ Back). Search/action phases, keyboard nav, and all triggers untouched.
- **People & Usage** (`AdminLayout`, `WorkspaceMembersSection`, `UsagePage`): admin content column now uses the single-source Stage 4a width (`--container-page: 1120px`); People toolbar unified (search + Members/Invitations switch + Invite in one row); Usage credit pool restyled to the deck card (`rounded-2xl`, `22px 24px` padding, `28px` tabular-nums figure, `8px` progress bar). Admin tables already ride Stage 4a's card-framed `DataTable`.
- **Welcome** (`OnboardingLayout`, `ProfileOnboardingSteps`): deck two-column split on `md+` — left `#0B66C3` radial-glow brand panel (44px 48px padding, 30px headline), right `max-w-[440px]` form column with `26px` `h1` and `38px` `r10` selectable role chips (Check icon on active). Single-column on mobile. Form fields, validation, submit mutation, and post-onboarding navigation 100% untouched.
- **Mobile tab bar** (`MobileTabBar.tsx` new, `Navigation.tsx`, `AppContentLayout.tsx`): 5-column fixed bottom bar at `390×844` — Conversations / Pods / Agents / Skills / Spaces, `64px` tall, `9.5px` labels, active `text-highlight`, `pb-2` safe-area inset. Admin + UserMenu remain reachable via the existing mobile nav sheet (nothing becomes unreachable). Bar is absent on desktop; desktop layout byte-identical.

## Deliberate divergences from the deck

1. **People**: deck shows "Import CSV" (no such feature exists — not invented); deck's Members/Groups tab counts and "All roles" filter dropdown not added (app's permission-gated Groups tab and role management in the member modal stay as-is); deck's seg-control is the app's existing Members/Invitations `ButtonsSwitch`, restyled in place.
2. **Usage**: only real metrics render — no invented "+18% vs October" trend, "Resets on 1 December" date, "Active members / Requests" stat cards (data sources for those exact stats don't exist on this page), or "Billing" button (already present in the admin sidebar). The app's real tab set (Members / Groups / Top-ups history / Settings, permission-gated) and period controls are unchanged.
3. **Welcome**: no 3-step stepper bars (the app flow is 2 steps; a stepper would be new UI, not a re-style); the app's real 13 job-type options are kept (deck shows 5); the favorite-platforms step (deck doesn't depict it) inherits the new layout unchanged.
4. **Mobile**: 5th tab is **Spaces**, not the deck's "You" (no user-profile route exists; user menu stays in the mobile header/sheet). Skills keeps its slot as a top-level section. Palette footer omits the deck's user-avatar chip (deck-only affordance).

## Open questions

1. Mobile 5th tab: **Skills vs Spaces vs a "You" entry** — currently Spaces (first five real sections, Admin filtered out). Alternative: drop Skills to the sheet and surface the user menu. Owner's call.
2. Carried-over Stage 3 leftovers remain untouched (conversation message internals: 40px thread gap, 15.5px/1.7 answers, 15px bubbles; panel's two search rows; non-Mac `Ctrl+K` label) — out of scope per handoff; nothing further remains from Stage 5 itself.

## Tests

- `vitest`: tokens_contrast **28/28** (no colour-token changes), `MobileTabBar` **2/2** new (5-tab cap + admin exclusion; `aria-current` active marking), `NavigationRail` + `PanelSearchRow` suites pass — **34/34** total.
- Computed-style probe (playwright, `:3097`): **16/16** targets — palette 660/18/60/17, pool 22px 24px/16/28 tabular, welcome 26/2-col/#0B66C3/38/10, tabbar 5×/64/9.5/fixed/hidden-on-desktop.
- Function matrix `:3097` (stage 5) vs `:3098` (pre-redesign baseline): **19/19** on dev — palette open/filter/arrow-nav/Esc, People members+invitations+search, Usage pool+tabs, Welcome form+chip+Next, mobile tab nav + active highlight + nav sheet with Admin + UserMenu, desktop unaffected. Baseline fails only the checks that assert the new features.
- `biome check` clean on all changed files; `tsgo --noEmit` **0 errors on all changed files** (`front` + `front-spa`); the only local errors are the known `@anthropic-ai/sdk` 0.110-vs-0.131 symlink artifact on untouched `front/lib/model_constructors/` files (CI tsgo ×5 is the authoritative check).
- Zero NEW console/page errors vs baseline (palette's DialogTitle + SVG stroke-width warnings pre-exist on the baseline build).

## Risk

Low-medium. Pure presentational changes plus one new navigation affordance (mobile tab bar) that only renders at mobile widths and cannot hide any route (Admin/UserMenu remain in the sheet). Welcome layout is the most-changed surface but the form contract (fields, validation, `PATCH /api/user` + onboarding-complete, redirect) is untouched. Admin pages keep all gates/tabs/actions. Worst case is visual, not functional, and fully revertable per-commit.

## Deploy Plan

SPA-only deploy, same recipe as stages 3–4 (build from merged `main`, flat tarball to Hostinger `public_html`, verify `assets/main-<hash>.js` fingerprint + `/api/healthz` 200). No API roll, no migrations, no sparkle package change. Deploy only after owner review & merge.
