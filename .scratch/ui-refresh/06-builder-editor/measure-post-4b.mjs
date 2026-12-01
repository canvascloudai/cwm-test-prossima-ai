import { chromium } from "playwright-core";

const OUT = "/home/dust/dust/.scratch/ui-refresh-s4b";
const BASE = "http://127.0.0.1:3097";
const W = "txF19TxDsq";

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "Asia/Kolkata" });
const page = await ctx.newPage();

const errs = [];
page.on("pageerror", (e) => errs.push(`PAGEERROR: ${e.message.slice(0, 180)}`));
page.on("console", (m) => { if (m.type() === "error") errs.push(`CONSOLE: ${m.text().slice(0, 180)}`); });

await page.goto(`${BASE}/w/${W}/builder/agents/irepsScout6?__theme=light`, { timeout: 180000, waitUntil: "load" });
await page.waitForFunction(() => document.body.innerText.includes("tender scout for Avadhrail"), null, { timeout: 60000 });
await page.waitForTimeout(2000);

// Switch to Preview tab for screenshot comparison vs deck
await page.locator("[role='tab']", { hasText: "Preview" }).first().click();
await page.waitForTimeout(1000);
await page.screenshot({ path: `${OUT}/post-editor-top-light.png` });

const metrics = await page.evaluate(() => {
  const pick = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), fs: cs.fontSize, fw: cs.fontWeight, lh: cs.lineHeight, br: cs.borderRadius, pad: cs.padding, minH: cs.minHeight };
  };
  const topBar = document.querySelector("[data-editor-topbar]");
  const formWrap = document.querySelector("[data-editor-form]");
  const h1 = formWrap?.querySelector("h1");
  const secH2 = [...document.querySelectorAll("section h2")].find(h => h.textContent?.includes("Instructions"));
  const secDesc = secH2?.nextElementSibling;
  const promptContainer = document.querySelector(".ProseMirror")?.closest(".rounded-xl");
  const proseMirror = document.querySelector(".ProseMirror");
  const capChip = document.querySelector("[data-cap-chip]");
  const settingRow = document.querySelector("[data-setting-row]");
  const fieldLabel = document.querySelector("[data-field-label]");
  const previewTab = document.querySelector("[role='tab']");
  const unsavedBefore = !!document.querySelector("[data-unsaved-indicator]");
  const hasErrorToast = document.body.innerText.includes("Unable to start") || document.body.innerText.includes("could not be sent");
  return {
    hasErrorToast,
    unsavedBefore,
    topBar: pick(topBar),
    formWrap: pick(formWrap),
    h1: pick(h1),
    secH2: pick(secH2),
    secDesc: pick(secDesc),
    promptContainer: pick(promptContainer),
    proseMirror: pick(proseMirror),
    capChip: pick(capChip),
    settingRow: pick(settingRow),
    fieldLabel: pick(fieldLabel),
    previewTab: pick(previewTab),
  };
});

// Scroll left panel to bottom so we visually inspect Triggers & Settings too
await page.evaluate(() => {
  const scroller = [...document.querySelectorAll("[data-radix-scroll-area-viewport]")][0];
  if (scroller) scroller.scrollTop = scroller.scrollHeight;
});
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/post-editor-bottom-light.png` });

// Type into instruction editor -> check Unsaved changes appears!
await page.evaluate(() => {
  const scroller = [...document.querySelectorAll("[data-radix-scroll-area-viewport]")][0];
  if (scroller) scroller.scrollTop = 0;
});
await page.locator(".ProseMirror").first().click();
await page.keyboard.type(" Verify tender closing dates.");
await page.waitForTimeout(800);
const unsavedAfterType = await page.locator("[data-unsaved-indicator]").isVisible().catch(() => false);
await page.screenshot({ path: `${OUT}/post-editor-dirty-light.png` });

console.log(JSON.stringify({ metrics, unsavedAfterType, errs: [...new Set(errs)].slice(0, 8) }, null, 2));
await browser.close();
