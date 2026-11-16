// front-api tests reuse front's vitest setup, then register a shared config mock
// so honoApp can load MCP routes and tests get stable config values.
import { vi } from "vitest";

import "../front/vite.setup.ts";

// Front-api tests exercise server behavior and do not enable browser development mode.
vi.mock("@app/components/dev/devModeConstants", () => {
  return {
    DEV_MODE_ACTIVE: false,
    DEV_MODE_STORAGE_KEY: "uday_dev_mode",
  };
});

vi.mock("@app/lib/api/config", async (importOriginal) => {
  const { createAppConfigMock } = await import(
    "@app/tests/utils/mocks/app_config"
  );
  return createAppConfigMock(importOriginal, {
    getAcademyJwtSecret: () => "test-academy-jwt-secret",
    getApiBaseUrl: () => "http://localhost:3000",
    getAppUrl: () => "http://localhost:3000",
    getCoreAPIConfig: () => ({
      url: "http://localhost:9999",
      apiKey: "foo",
    }),
    getConnectorsAPIConfig: () => ({
      url: "http://localhost:0",
      secret: "test",
      webhookSecret: "test",
    }),
    getDocumentRendererUrl: () => "http://localhost:3100",
    getEgressPolicyBucket: () => "test-egress-policy-bucket",
    getUdayInviteTokenSecret: () => "test-invite-secret-32chars!!!!!",
    getInvitationEmailTemplate: () => "d-test",
    getOAuthAPIConfig: () => ({
      url: "https://oauth-api.example.com",
      apiKey: "test-api-key",
    }),
    getPokeAppUrl: () => "http://localhost:3000/poke",
    getSendgridApiKey: () => "SG.test",
    // Stripe is exercised through a client-seam fake in route tests; the key
    // getter must not throw while modules load.
    getStripeSecretKey: () => "sk_test_front_api_setup",
    // Razorpay is exercised through the client seam; key getters must not
    // throw while modules load.
    getRazorpayKeyId: () => "rzp_test_front_api_setup",
    getRazorpayKeySecret: () => "key_secret_test_front_api_setup",
    getRazorpayWebhookSecret: () => "webhook_secret_test_front_api_setup",
    getSupportEmailAddress: () => ({
      name: "Uday team",
      email: "test@prossimatech.com",
    }),
    getVizJwtSecret: () => "test-secret",
    getVizPublicUrl: () => "https://viz.uday.prossimatech.com",
  });
});

vi.mock("@app/lib/api/mcp_server/urls", async (importOriginal) => {
  return {
    ...(await importOriginal()),
    getMcpResourceServerUrl: () => "http://localhost:3000/mcp",
  };
});
