import { normalizeHref } from "@app/components/editor/document/DocumentSelectionToolbar";
import { describe, expect, it } from "vitest";

describe("normalizeHref", () => {
  it.each([
    [
      "https://uday.prossimatech.com/docs",
      "https://uday.prossimatech.com/docs",
    ],
    ["  http://uday.prossimatech.com  ", "http://uday.prossimatech.com/"],
    ["uday.prossimatech.com/docs", "https://uday.prossimatech.com/docs"],
    ["localhost:3000", "https://localhost:3000/"],
    ["mailto:team@prossimatech.com", "mailto:team@prossimatech.com"],
  ])("keeps %s as a link to %s", (value, href) => {
    expect(normalizeHref(value)).toBe(href);
  });

  it.each([
    "",
    "   ",
    "javascript:alert(1)",
    "data:text/html,hi",
    "ftp://uday.prossimatech.com",
    "https://",
    "hello world",
    "#heading",
    "mailto:",
  ])("refuses %j", (value) => {
    expect(normalizeHref(value)).toBeNull();
  });
});
