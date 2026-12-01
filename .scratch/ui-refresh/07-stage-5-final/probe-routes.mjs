import { chromium } from "/home/dust/dust/node_modules/playwright-core/index.mjs";

const BASE = "http://127.0.0.1:3097";
const W = "txF19TxDsq";

const browser = await chromium.launch({ args: ["--no-sandbox"] });

async function checkRoute(name, path, opts = {}) {
  const ctx = await browser.newContext({
    viewport: opts.viewport ?? { width: 1440, height: 900 },
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
  });
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
  if (opts.after) await opts.after(page);
  const text = await page.evaluate(() => document.body.innerText.slice(0, 400).replace(/\s+/g, " "));
  console.log(`\n=== ${name} (${path}) ===`);
  console.log("TEXT:", text);
  if (errors.length) console.log("ERRORS:", errors.slice(0, 5));
  else console.log("ERRORS: none");
  await ctx.close();
}

await checkRoute("people", `/w/${W}/members`);
await checkRoute("usage", `/w/${W}/usage`);
await checkRoute("welcome", `/w/${W}/welcome`);
await checkRoute("palette", `/w/${W}/conversation/new`, {
  after: async (page) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(600);
  },
});
await checkRoute("mobile-home", `/w/${W}/conversation/new`, {
  viewport: { width: 390, height: 844 },
});

await browser.close();
