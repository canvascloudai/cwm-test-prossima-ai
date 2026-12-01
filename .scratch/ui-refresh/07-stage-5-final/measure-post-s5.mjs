import { chromium } from "/home/dust/dust/node_modules/playwright-core/index.mjs";

const BASE = "http://127.0.0.1:3097";
const W = "txF19TxDsq";
const browser = await chromium.launch({ args: ["--no-sandbox"] });

const results = [];
const record = (name, ok, detail) =>
  results.push(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`);

async function newPage(viewport) {
  const ctx = await browser.newContext({ viewport, timezoneId: "Asia/Kolkata" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/w/${W}/conversation/new`, {
    timeout: 60000,
    waitUntil: "load",
  });
  await page.waitForTimeout(6000);
  return { ctx, page };
}

// ---------- Command palette ----------
{
  const { ctx, page } = await newPage({ width: 1440, height: 900 });
  await page.keyboard.press("Control+k");
  await page.waitForTimeout(1500);
  const m = await page.evaluate(() => {
    const dialog = document.querySelector("[role='dialog']");
    if (!dialog) return null;
    const input = dialog.querySelector("input");
    const item = dialog.querySelector("[cmdk-item], [data-cmdk-item]") ?? dialog;
    const gs = (el, ...ps) => ps.map((p) => getComputedStyle(el)[p]);
    return {
      w: dialog.getBoundingClientRect().width,
      r: getComputedStyle(dialog).borderRadius,
      inputH: input?.getBoundingClientRect().height,
      inputFS: input && getComputedStyle(input).fontSize,
    };
  });
  if (m) {
    record("cmd width ~660", Math.abs(m.w - 660) < 3, `${m.w}px`);
    record("cmd radius 18", m.r === "18px", m.r);
    record("cmd-input height ~60", Math.abs(m.inputH - 60) < 4, `${m.inputH}px`);
    record("cmd-input font 17", m.inputFS === "17px", m.inputFS);
  } else {
    record("cmd dialog", false, "not found");
  }
  await ctx.close();
}

// ---------- Usage pool card ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/w/${W}/usage`, { timeout: 60000, waitUntil: "load" });
  await page.waitForTimeout(6000);
  const m = await page.evaluate(() => {
    const header = [...document.querySelectorAll("div")].find(
      (d) => d.textContent === "Workspace credit pool" && d.children.length === 0
    );
    if (!header) return null;
    const card = header.closest("div.rounded-2xl");
    if (!card) return null;
    const cs = getComputedStyle(card);
    const big = [...card.querySelectorAll("span")].find(
      (s) => parseFloat(getComputedStyle(s).fontSize) > 24
    );
    return {
      pad: `${cs.paddingTop} ${cs.paddingLeft}`,
      r: cs.borderRadius,
      bigFS: big && getComputedStyle(big).fontSize,
      bigNum: big && getComputedStyle(big).fontVariantNumeric,
    };
  });
  if (m) {
    record(
      "pool padding 22/24",
      m.pad === "22px 24px" || m.pad === "22.5px 24px",
      m.pad
    );
    record("pool radius 16", m.r === "16px", m.r);
    record("pool big 28 tabular", m.bigFS === "28px" && m.bigNum.includes("tabular"), `${m.bigFS} ${m.bigNum}`);
  } else {
    record("pool card", false, "not found");
  }
  await ctx.close();
}

// ---------- Welcome ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/w/${W}/welcome`, { timeout: 60000, waitUntil: "load" });
  await page.waitForTimeout(6000);
  const m = await page.evaluate(() => {
    const h1 = [...document.querySelectorAll("h1")].find((h) =>
      h.textContent?.startsWith("Hello")
    );
    if (!h1) return null;
    const grid = h1.closest(".grid");
    const brand = grid?.querySelector("aside");
    const chip = [...document.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Customer Success")
    );
    return {
      h1FS: getComputedStyle(h1).fontSize,
      gridCols: grid && getComputedStyle(grid).gridTemplateColumns.split(" ").length,
      gridFirst: grid && getComputedStyle(grid).gridTemplateColumns.split(" ")[0],
      brandBg: brand && getComputedStyle(brand).backgroundColor,
      chipH: chip && chip.getBoundingClientRect().height,
      chipR: chip && getComputedStyle(chip).borderRadius,
    };
  });
  if (m) {
    record("welcome h1 26", m.h1FS === "26px", m.h1FS);
    record("welcome 2-col grid", m.gridCols === 2, `${m.gridCols} cols`);
    record("welcome brand #0B66C3", m.brandBg?.includes("11, 102, 195") || m.brandBg === "rgb(11, 102, 195)", m.brandBg);
    record("chip h 38 r 10", Math.abs((m.chipH ?? 0) - 38) < 2 && m.chipR === "10px", `${m.chipH}px ${m.chipR}`);
  } else {
    record("welcome", false, "h1 not found");
  }
  await ctx.close();
}

// ---------- Mobile tab bar ----------
{
  const { ctx, page } = await newPage({ width: 390, height: 844 });
  const m = await page.evaluate(() => {
    const nav = document.querySelector("nav[aria-label='Mobile navigation']");
    if (!nav) return null;
    const links = [...nav.querySelectorAll("a")];
    return {
      h: nav.getBoundingClientRect().height,
      cols: getComputedStyle(nav).gridTemplateColumns.split(" ").length,
      count: links.length,
      labelFS: links[0] && getComputedStyle(links[0].querySelector("span")).fontSize,
      pos: getComputedStyle(nav).position,
    };
  });
  if (m) {
    record("tabbar 5 cols", m.cols === 5 && m.count === 5, `${m.cols}/${m.count}`);
    record("tabbar h 64", Math.abs(m.h - 64) < 2, `${m.h}px`);
    record("tabbar labels 9.5", m.labelFS === "9.5px", m.labelFS);
    record("tabbar fixed", m.pos === "fixed", m.pos);
  } else {
    record("tabbar", false, "not found on mobile");
  }
  // Desktop: tab bar must be absent
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dp = await desktopCtx.newPage();
  await dp.goto(`${BASE}/w/${W}/conversation/new`, { timeout: 60000, waitUntil: "load" });
  await dp.waitForTimeout(4000);
  const desk = await dp.evaluate(
    () => !document.querySelector("nav[aria-label='Mobile navigation']")
  );
  record("tabbar hidden on desktop", desk, String(desk));
  await desktopCtx.close();
  await ctx.close();
}

await browser.close();
console.log(results.join("\n"));
const fails = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${fails === 0 ? "ALL PASS" : `${fails} FAILURES`}`);
process.exit(fails === 0 ? 0 : 1);
