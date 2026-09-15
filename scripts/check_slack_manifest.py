#!/usr/bin/env python3
"""Validate the Slack app manifest for the deploy-notification bot.

Checks .github/configs/slack/app-manifest.{yaml,json} against the Slack app
manifest constraints (docs.slack.dev/reference/app-manifest) and against the
scopes the CI workflows actually use. Run before editing the manifest; a
manifest rejected at app-creation time wastes an operator round-trip.

Usage: python3 scripts/check_slack_manifest.py
"""

import json
import re
import sys
from pathlib import Path

import yaml

REPO = Path(__file__).resolve().parent.parent
YAML_PATH = REPO / ".github/configs/slack/app-manifest.yaml"
JSON_PATH = REPO / ".github/configs/slack/app-manifest.json"

# Every Slack Web API method the deploy workflows call, mapped to the scope
# it requires. Update alongside .github/actions/slack-notify and
# .github/actions/slack-check-deployment-blocked.
METHOD_TO_SCOPE = {
    "chat.postMessage": "chat:write",
    "users.lookupByEmail": "users:read.email",
    "conversations.info": "channels:read",  # groups:read for private channels
}


def fail(msg: str) -> None:
    print(f"FAIL: {msg}")
    sys.exit(1)


def main() -> None:
    manifest = yaml.safe_load(YAML_PATH.read_text())
    manifest_json = json.loads(JSON_PATH.read_text())

    if manifest != manifest_json:
        fail("YAML and JSON manifests differ — keep them byte-equivalent in meaning")

    name = manifest["display_information"]["name"]
    if len(name) > 35:
        fail(f"display_information.name exceeds 35 chars: {name!r} ({len(name)})")

    display_name = manifest["features"]["bot_user"]["display_name"]
    if len(display_name) > 80 or not re.fullmatch(r"[a-z0-9._-]+", display_name):
        fail(f"bot_user.display_name invalid (max 80 chars, [a-z0-9._-]): {display_name!r}")

    bg = manifest["display_information"].get("background_color", "")
    if not re.fullmatch(r"#[0-9A-Fa-f]{3}|#[0-9A-Fa-f]{6}", bg):
        fail(f"background_color must be 3- or 6-digit hex: {bg!r}")

    scopes = manifest["oauth_config"]["scopes"]["bot"]
    for method, scope in METHOD_TO_SCOPE.items():
        if scope not in scopes:
            fail(f"scope {scope!r} (for {method}) missing from oauth_config.scopes.bot")

    settings = manifest["settings"]
    if settings.get("token_rotation_enabled"):
        fail("token_rotation_enabled must be false — the xoxb token is the "
             "SLACK_BOT_TOKEN GitHub secret; rotation breaks every deploy workflow")
    if settings.get("socket_mode_enabled"):
        fail("socket_mode_enabled must be false — no app tokens exist to connect with")
    if settings.get("event_subscriptions"):
        fail("event_subscriptions must be absent — the bot only calls Web API methods")

    print(
        f"OK: manifest valid ({name}, bot scopes: {', '.join(scopes)}); "
        "YAML and JSON in sync"
    )


if __name__ == "__main__":
    main()
