import { chromium } from "playwright-core";

const PORT = process.argv[2] || "3097";
const OUT = "/home/dust/dust/.scratch/ui-refresh-s4a";
const BASE = `http://127.0.0.1:${PORT}`;
const W = "txF19TxDsq";

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "Asia/Kolkata" });
const page = await ctx.newPage();

const misses = [];
const errors = [];
page.on("pageerror", (e) => errors.push(`PAGEERROR: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`CONSOLE: ${m.text().slice(0, 200)}`); });
page.on("response", (r) => {
  if (r.status() === 404 && r.url().includes("/api/")) {
    misses.push(`${r.request().method()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`);
  }
});

async function gotoSettled(path, theme = "light") {
  await page.goto(`${BASE}${path}?__theme=${theme}`, { timeout: 180000, waitUntil: "load" });
  await page.waitForFunction(() => document.body.innerText.trim().length > 100, null, { timeout: 60000 });
  await page.waitForTimeout(4500);
}

const metrics = {};

// 1. Agents (panel open)
await gotoSettled(`/w/${W}/builder/agents`, "light");
await page.screenshot({ path: `${OUT}/post2-agents-light.png` });
metrics.agents = await page.evaluate(() => {
  const pick = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), fs: cs.fontSize, fw: cs.fontWeight, br: cs.borderRadius, pad: cs.padding, maxW: cs.maxWidth, tt: cs.textTransform };
  };
  const h = document.querySelector("h3");
  const main = h?.closest(".max-w-page");
  const searchField = main?.querySelector("[data-input-field]");
  const batchBtn = [...(main?.querySelectorAll("button") ?? [])].find(b => b.textContent?.includes("Batch edit"));
  const createBtn = [...(main?.querySelectorAll("button") ?? [])].find(b => b.textContent?.trim().startsWith("Create"));
  const tab = main?.querySelector("[role='tab']");
  const ths = [...(main?.querySelectorAll("table thead th") ?? [])].map(th => ({ text: th.innerText.trim(), tt: getComputedStyle(th).textTransform, h: Math.round(th.getBoundingClientRect().height), fs: getComputedStyle(th).fontSize }));
  const td = main?.querySelector("table tbody td");
  const tableWrap = main?.querySelector("table")?.parentElement;
  const nameTitle = main?.querySelector("table tbody tr td:first-child .truncate");
  const nameDesc = nameTitle?.nextElementSibling;
  return {
    h: pick(h),
    sub: pick(h?.nextElementSibling),
    mainOpen: pick(main),
    outerPad: pick(main?.parentElement),
    searchField: pick(searchField),
    batchBtn: pick(batchBtn),
    createBtn: pick(createBtn),
    tab: pick(tab),
    tableCard: pick(tableWrap),
    ths,
    td: pick(td),
    nameTitle: pick(nameTitle),
    nameDesc: pick(nameDesc),
  };
});

// Toggle panel CLOSED to verify 1120px / 64px gutters and capture panel-closed screenshot!
await page.locator('button[aria-label*="sidebar" i], button[aria-label*="Sidebar" i]').first().click();
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/post2-agents-nopanel-light.png` });
metrics.agentsNoPanel = await page.evaluate(() => {
  const main = document.querySelector(".max-w-page");
  if (!main) return null;
  const cs = getComputedStyle(main);
  const r = main.getBoundingClientRect();
  return { w: Math.round(r.width), maxW: cs.maxWidth, pad: cs.padding };
});
// Re-open panel
await page.locator('button[aria-label*="sidebar" i], button[aria-label*="Sidebar" i]').first().click();
await page.waitForTimeout(600);

// 2. Agent Details Sheet
await page.locator("table tbody tr", { hasText: "ireps-scout" }).first().click();
await page.waitForTimeout(2000);
await page.screenshot({ path: `${OUT}/post2-agentsheet-light.png` });
metrics.agentsheet = await page.evaluate(() => {
  const pick = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), fs: cs.fontSize, br: cs.borderRadius, pad: cs.padding };
  };
  const sheet = document.querySelector("[role='dialog'].sheet, .sheet[role='dialog']");
  const visibleH2 = [...(sheet?.querySelectorAll("h2") ?? [])].find(e => e.getBoundingClientRect().height > 0);
  const instrBox = sheet?.querySelector(".dd-privacy-mask > div");
  const kv = sheet?.querySelector("dl");
  const head = visibleH2?.closest(".z-50");
  const body = sheet?.querySelector(".gap-5.px-6");
  return {
    sheet: pick(sheet),
    head: pick(head),
    body: pick(body),
    title: pick(visibleH2),
    tab: pick(sheet?.querySelector("[role='tab']")),
    instrBox: pick(instrBox),
    kvCols: kv ? getComputedStyle(kv).gridTemplateColumns : null,
  };
});
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

// 3. Spaces Managed (Source Cards!) + Folder Table
await gotoSettled(`/w/${W}/spaces/spcAvadh01/categories/managed`, "light");
await page.screenshot({ path: `${OUT}/post2-spaces-managed-light.png` });
metrics.spacesManaged = await page.evaluate(() => {
  const pick = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), br: cs.borderRadius, pad: cs.padding, gap: cs.gap };
  };
  const grid = document.querySelector(".dd-privacy-mask.grid");
  const card = grid?.children[0];
  const logo = card?.querySelector("span.h-10");
  return {
    cardCount: grid?.children.length ?? 0,
    grid: pick(grid),
    card: pick(card),
    logo: pick(logo),
  };
});

await gotoSettled(`/w/${W}/spaces/spcAvadh01/categories/folder`, "light");
await page.screenshot({ path: `${OUT}/post2-spaces-folder-light.png` });
metrics.spacesFolder = await page.evaluate(() => ({
  rows: document.querySelectorAll("table tbody tr").length,
  thH: Math.round(document.querySelector("table thead th")?.getBoundingClientRect().height ?? 0),
  tdH: Math.round(document.querySelector("table tbody td")?.getBoundingClientRect().height ?? 0),
}));

console.log(JSON.stringify({ metrics, misses: [...new Set(misses)], errors }, null, 2));
await browser.close();
