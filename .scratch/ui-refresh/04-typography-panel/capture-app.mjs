// Screenshots real-app pages from a running app harness.
// usage: node capture-app.mjs <outDir> <prefix> <label[@WxH]|selector|url> ...   (use ?__theme=dark|light)
//        add  @<width>x<height>  after a label to change the viewport for that page.
import { chromium } from "playwright-core";
import { mkdirSync, appendFileSync } from "node:fs";
import { settle, watch } from "./pageload.mjs";
const [out, prefix = "", ...items] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const LOG = "/home/dust/dust/.scratch/uday-impl/requests.log";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
let errors = 0;
try {
  for (const item of items) {
    // each page is "label[@WxH]|selector|url" (selector may be empty)
    const [head, selector, url] = item.split("|");
    const [label, vp] = head.split("@");
    const [w, h] = vp ? vp.split("x").map(Number) : [1440, 900];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, timezoneId: "Asia/Kolkata" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => { errors++; console.log(`PAGEERROR ${label}: ${String(e.message).slice(0, 200)}`); });
    page.on("console", (m) => { if (m.type() === "error") { errors++; console.log(`CONSOLE ${label}: ${m.text().slice(0, 200)}`); } });
    const watched = watch(page);
    await page.goto(url, { timeout: 180000, waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => [...document.querySelectorAll("#root > *")].some((e) => e.tagName !== "SCRIPT"), null, { timeout: 60000 });
    const secs = await settle(page, watched, selector || null, label);
    const file = `${out}/${prefix}${label}.png`;
    await page.screenshot({ path: file });
    console.log(`saved ${file} (loaded in ${secs}s)`);
    await ctx.close();
  }
} finally { await browser.close(); }
if (errors) appendFileSync(LOG, `capture-app ${prefix}: ${errors} page errors\n`);
console.log(errors ? `${errors} page error(s)` : "no page errors");
