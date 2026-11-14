const STATIC_ALLOWED_ORIGINS = [
  // Front edge.
  "https://uday.prossimatech.com",
  "https://uday.prossimatech.com",
  // Marketing edge.
  "https://marketing-edge.uday.prossimatech.com",
  // Front extension.
  "https://front-ext.uday.prossimatech.com",
  // Chrome extension.
  "chrome-extension://okjldflokifdjecnhbmkdanjjbnmlihg",
  "chrome-extension://fnkfcndbgingjcbdhaofkcnhcjpljhdn",
  // Documentation website.
  "https://uday.prossimatech.com/docs",
  // Microsoft Power Automate.
  "https://make.powerautomate.com",
  "https://office-addins.uday.prossimatech.com",
  // Poke SPA (backoffice).
  "https://poke.uday.prossimatech.com",
  // Main app (front-spa).
  "https://uday.prossimatech.com",
  // Next.js server (landing page, OAuth, API routes).
  "https://uday.prossimatech.com",
  "https://uday.prossimatech.com",
  "https://eu2.uday.prossimatech.com",
  // Marketing edge (standalone marketing Next.js app).
  "https://marketing-edge.uday.prossimatech.com",
] as const;

const ALLOWED_ORIGIN_PATTERNS = [
  // Zendesk domains
  new RegExp("^https://.+\\.zendesk\\.com$"),
  // Staging apps - allow all builds from *.preview.uday.prossimatech.com .
  new RegExp("^https://.*\\.preview\\.uday\\.tt$"),
  // Firefox Internal UUID is not stable, allow all moz-extension origins.
  new RegExp("^moz-extension://"),
] as const;

type StaticAllowedOriginType = (typeof STATIC_ALLOWED_ORIGINS)[number];

export function isAllowedOrigin(origin: string): boolean {
  return (
    STATIC_ALLOWED_ORIGINS.includes(origin as StaticAllowedOriginType) ||
    ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin))
  );
}

/**
 * @cc [owner:flvndvd,label:api] conditional-file-write-preflight
 * Browser preflights MUST allow X-Uday-If-Revision-Match for revision-checked file saves.
 */
export const ALLOWED_HEADERS = [
  "authorization",
  "content-type",
  "mcp-protocol-version",
  "mcp-session-id",
  "x-commit-hash",
  "x-uday-extension-version",
  "x-uday-if-revision-match",
  "x-build-date",
  "x-hackerone-research",
  "x-request-origin",
  // Marketing site (academy quiz/progress endpoints).
  "x-academy-browser-id",
  "x-csrf-token",
  // Datadog RUM tracing headers (injected automatically by the browser SDK).
  "traceparent",
  "tracestate",
  "x-datadog-origin",
  "x-datadog-parent-id",
  "x-datadog-sampling-priority",
  "x-datadog-trace-id",
] as const;
type AllowedHeaderType = (typeof ALLOWED_HEADERS)[number];

export function isAllowedHeader(header: string): header is AllowedHeaderType {
  return ALLOWED_HEADERS.includes(header as AllowedHeaderType);
}
