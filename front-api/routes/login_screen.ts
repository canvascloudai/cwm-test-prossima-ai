import config from "@app/lib/api/config";
import { createHono } from "@front-api/lib/hono";

// Mounted at /api/login-screen. Public (no session): the SPA's sign-in
// screen consults it at runtime so ONE server flag (LOGIN_SCREEN_ENABLED)
// decides whether /signin renders or bounces to the WorkOS-hosted login —
// toggling never requires an SPA re-upload. Returns 200 always; on
// transport failure the screen renders (availability-first).
// Re-ported from origin/main by the upstream-absorb tooling close-out
// (the T8 merge base predated the kill-switch mechanism; T8P4 flag 2).
export const loginScreenApp = createHono();

/** @ignoreswagger */
loginScreenApp.get("/", (ctx) => {
  return ctx.json({ enabled: config.isLoginScreenEnabled() });
});

export default loginScreenApp;
