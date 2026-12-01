import { chromium } from "/home/dust/dust/node_modules/playwright-core/index.mjs";
import { execSync } from "node:child_process";
import fs from "node:fs";

const BASE = "http://127.0.0.1:3097";
const W = "txF19TxDsq";
const OUT = "/home/dust/dust/.scratch/ui-refresh-s5/shots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ["--no-sandbox"] });

async function shot(name, path, { theme, viewport, press, after }) {
  const ctx = await browser.newContext({ viewport, timezoneId: "Asia/Kolkata" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}${path}?__theme=${theme}`, { timeout: 60000, waitUntil: "load" });
  await page.waitForTimeout(5000);
  if (press) {
    await page.keyboard.press(press);
    await page.waitForTimeout(1200);
  }
  if (after) await after(page);
  await page.screenshot({ path: `${OUT}/${name}-${theme}.png` });
  await ctx.close();
}

const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };

for (const theme of ["light", "dark"]) {
  await shot("palette", `/w/${W}/conversation/new`, { theme, viewport: desktop, press: "Control+k" });
  await shot("people", `/w/${W}/members`, { theme, viewport: desktop });
  await shot("usage", `/w/${W}/usage`, { theme, viewport: desktop });
  await shot("welcome", `/w/${W}/welcome`, { theme, viewport: desktop });
  await shot("mobile-home", `/w/${W}/conversation/new`, { theme, viewport: mobile });
  await shot("mobile-pods", `/w/${W}/pods`, { theme, viewport: mobile });
  await shot("mobile-agents", `/w/${W}/builder/agents`, { theme, viewport: mobile });
}

await browser.close();

// Side-by-side vs deck shots
const DECK = "/home/dust/dust/.scratch/uday-design/shots/final";
const pairs = [
  ["palette", "palette"],
  ["people", "people"],
  ["usage", "usage"],
  ["welcome", "welcome"],
  ["mobile-home", "mobile"],
];
for (const theme of ["light", "dark"]) {
  for (const [app, deck] of pairs) {
    const appF = `${OUT}/${app}-${theme}.png`;
    const deckF = `${DECK}/${deck}-${theme}.png`;
    if (fs.existsSync(appF) && fs.existsSync(deckF)) {
      execSync(
        `python3 -c "
from PIL import Image
a = Image.open('${appF}'); b = Image.open('${deckF}')
h = max(a.height, b.height)
a = a.resize((int(a.width * h / a.height), h)); b = b.resize((int(b.width * h / b.height), h))
c = Image.new('RGB', (a.width + b.width + 8, h), '#888')
c.paste(a, (0, 0)); c.paste(b, (a.width + 8, 0))
c.save('${OUT}/s5-vs-deck-${app}-${theme}.png')
"`
      );
    }
  }
}
console.log("SHOTS DONE:", fs.readdirSync(OUT).length, "files in", OUT);
