import config from "@app/lib/api/config";
import {
  connectionPayloadForOpener,
  isTrustedUdayOpenerOrigin,
  resolveOAuthPostMessageTargetOrigin,
} from "@app/lib/oauth/opener_origin";
import type { OAuthConnectionType } from "@app/types/oauth/lib";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("isTrustedUdayOpenerOrigin", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    "https://uday.prossimatech.com",
    "https://uday.prossimatech.com",
    "https://uday.prossimatech.com",
    "https://uday.prossimatech.com",
    "https://uday.prossimatech.com",
    "https://front-ext.uday.prossimatech.com",
    "https://pr-123.preview.uday.prossimatech.com",
  ])("accepts trusted Uday origin %s", (origin) => {
    expect(isTrustedUdayOpenerOrigin(origin)).toBe(true);
  });

  it.each([
    "https://attacker.example",
    "https://evil.com",
    "https://uday.prossimatech.com.evil.com",
    "https://preview.uday.prossimatech.com.evil.com",
    "https://uday.prossimatech.com/path",
    "https://uday.prossimatech.com?x=1",
    "https://user:pass@uday.prossimatech.com",
    "https://uday.prossimatech.com/docs",
    "https://make.powerautomate.com",
    "chrome-extension://fnkfcndbgingjcbdhaofkcnhcjpljhdn",
    "not-a-url",
    "",
  ])("rejects attacker-controlled or non-Uday origin %s", (origin) => {
    expect(isTrustedUdayOpenerOrigin(origin)).toBe(false);
  });

  it("accepts the configured app URL origin even when not in the static list", () => {
    vi.spyOn(config, "getAppUrl").mockReturnValue(
      "https://custom-cell.uday.example"
    );
    expect(isTrustedUdayOpenerOrigin("https://custom-cell.uday.example")).toBe(
      true
    );
  });
});

describe("resolveOAuthPostMessageTargetOrigin", () => {
  it("uses a trusted stored opener origin", () => {
    expect(
      resolveOAuthPostMessageTargetOrigin(
        "https://uday.prossimatech.com",
        "https://uday.prossimatech.com"
      )
    ).toBe("https://uday.prossimatech.com");
  });

  it("falls back to the page origin when stored opener is attacker-controlled", () => {
    expect(
      resolveOAuthPostMessageTargetOrigin(
        "https://attacker.example",
        "https://uday.prossimatech.com"
      )
    ).toBe("https://uday.prossimatech.com");
  });

  it("returns null when neither stored nor fallback origin is trusted", () => {
    expect(
      resolveOAuthPostMessageTargetOrigin(
        "https://attacker.example",
        "https://also-evil.example"
      )
    ).toBeNull();
  });
});

describe("connectionPayloadForOpener", () => {
  it("keeps connection_id for the opener handshake but strips metadata", () => {
    const connection: OAuthConnectionType = {
      connection_id: "con_secret_bearer",
      created: 1,
      provider: "github",
      status: "finalized",
      related_credential_id: "cred_1",
      redirect_uri: "https://uday.prossimatech.com/oauth/github/finalize",
      metadata: {
        opener_origin: "https://uday.prossimatech.com",
        workspace_id: "w_victim",
        user_id: "user_victim",
        client_secret: "should-not-leak",
      },
    };

    expect(connectionPayloadForOpener(connection)).toEqual({
      connection_id: "con_secret_bearer",
      created: 1,
      provider: "github",
      status: "finalized",
      related_credential_id: "cred_1",
      metadata: {},
    });
  });
});
