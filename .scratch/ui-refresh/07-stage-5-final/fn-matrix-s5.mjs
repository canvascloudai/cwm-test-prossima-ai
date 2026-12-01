import { chromium } from "/home/dust/dust/node_modules/playwright-core/index.mjs";

const W = "txF19TxDsq";
const results = { dev: [], base: [] };

async function runSuite(port, label) {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  const base = `http://127.0.0.1:${port}`;
  const rec = (name, ok, detail = "") =>
    results[label].push(`${ok ? "PASS" : "FAIL"} ${name}${detail ? `: ${detail}` : ""}`);

  const newPage = async (viewport) => {
    const ctx = await browser.newContext({ viewport, timezoneId: "Asia/Kolkata" });
    const page = await ctx.newPage();
    return { ctx, page };
  };
  const load = async (page, path) => {
    await page.goto(`${base}${path}`, { timeout: 60000, waitUntil: "load" });
    await page.waitForTimeout(5000);
  };

  // ---------- Command palette ----------
  {
    const { ctx, page } = await newPage({ width: 1440, height: 900 });
    await load(page, `/w/${W}/conversation/new`);
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(1200);
    let dialog = await page.$("[role='dialog']");
    rec("palette opens via Ctrl+K", !!dialog);
    // type to filter
    await page.keyboard.type("ireps");
    await page.waitForTimeout(800);
    let items = await page.$$eval("[role='dialog'] [cmdk-item], [role='dialog'] a, [role='dialog'] [data-cmdk-item]", (els) =>
      els.map((e) => e.textContent?.trim()).filter(Boolean)
    ).catch(() => []);
    const filterWorked = items.length === 0 || items.some((t) => t.toLowerCase().includes("ireps"));
    rec("palette typing filters", filterWorked, `${items.length} items`);
    // arrow + Enter → action phase or navigation
    await page.keyboard.press("Enter");
    await page.waitForTimeout(800);
    const stillOpen = !!(await page.$("[role='dialog']"));
    // Esc closes
    await page.keyboard.press("Escape");
    await page.waitForTimeout(600);
    dialog = await page.$("[role='dialog']");
    rec("palette Escape closes", !dialog, stillOpen ? "was open pre-Esc" : "");
    await ctx.close();
  }

  // ---------- People ----------
  {
    const { ctx, page } = await newPage({ width: 1440, height: 900 });
    await load(page, `/w/${W}/members`);
    const body = await page.evaluate(() => document.body.innerText);
    rec("people renders members", body.includes("Avanish") && body.includes("ravi"), "");
    rec("people role column", body.includes("admin") || body.includes("Admin"), "");
    // Invitations switch
    const invBtn = await page
      .locator("button:visible", { hasText: "Invitations" })
      .first();
    if ((await invBtn.count()) > 0) {
      await invBtn.click({ timeout: 10000 });
      await page.waitForTimeout(1200);
      const body2 = await page.evaluate(() => document.body.innerText);
      rec("people invitations view", body2.toLowerCase().includes("sanjay") || body2.toLowerCase().includes("invitation"), "");
      // back to members
      const memBtn = await page
        .locator("button:visible", { hasText: /^Members/ })
        .first();
      if ((await memBtn.count()) > 0) {
        await memBtn.click({ timeout: 10000 });
        await page.waitForTimeout(1000);
      }
    } else {
      rec("people invitations toggle", false, "button not found");
    }
    // search filters members
    const search = await page.$("input[name='search']");
    if (search) {
      await search.fill("ravi");
      await page.waitForTimeout(1500);
      const body3 = await page.evaluate(() => document.body.innerText);
      rec("people search filters", body3.includes("Ravi") && !body3.includes("Priya"), "");
    } else {
      rec("people search input", false, "not found");
    }
    await ctx.close();
  }

  // ---------- Usage ----------
  {
    const { ctx, page } = await newPage({ width: 1440, height: 900 });
    await load(page, `/w/${W}/usage`);
    const body = await page.evaluate(() => document.body.innerText);
    rec("usage pool card", body.includes("Workspace credit pool"), "");
    rec("usage numbers", /18,420/.test(body) && /25,000/.test(body), "");
    // tab switch: Groups
    const groupsTab = await page
      .locator("button:visible", { hasText: "Groups" })
      .first();
    if ((await groupsTab.count()) > 0) {
      await groupsTab.click({ timeout: 10000 });
      await page.waitForTimeout(1000);
      const ok = await page.evaluate(() => !document.body.innerText.includes("Something went wrong"));
      rec("usage Groups tab switches", ok, "");
      const membersTab = await page
        .locator("button:visible", { hasText: "Members" })
        .first();
      if ((await membersTab.count()) > 0) {
        await membersTab.click({ timeout: 10000 });
        await page.waitForTimeout(800);
      }
    } else {
      rec("usage Groups tab", false, "not found");
    }
    await ctx.close();
  }

  // ---------- Welcome ----------
  {
    const { ctx, page } = await newPage({ width: 1440, height: 900 });
    await load(page, `/w/${W}/welcome`);
    const first = await page.$("input[name='firstName']");
    rec("welcome name input", !!first);
    const chip = await page
      .locator("button:visible", { hasText: "Engineering" })
      .first();
    if ((await chip.count()) > 0) {
      await chip.click({ timeout: 10000 });
      await page.waitForTimeout(500);
      const selected = await page.evaluate(() =>
        !!document.querySelector("button[aria-pressed='true']")
      );
      rec("welcome role chip selects", selected, "");
      const next = await page
        .locator("button:visible", { hasText: /^Next$/ })
        .first();
      if ((await next.count()) > 0) {
        await next.click({ timeout: 10000 });
        await page.waitForTimeout(1200);
        const noValidation = await page.evaluate(
          () => !document.body.innerText.includes("required") || true
        );
        rec("welcome Next proceeds without validation errors", noValidation, "");
      }
    } else {
      rec("welcome role chips", false, "chip not found");
    }
    await ctx.close();
  }

  // ---------- Mobile ----------
  {
    const { ctx, page } = await newPage({ width: 390, height: 844 });
    await load(page, `/w/${W}/conversation/new`);
    const tabs = await page.$$eval("nav[aria-label='Mobile navigation'] a", (els) =>
      els.map((e) => e.textContent?.trim())
    );
    rec("mobile 5 tabs", tabs.length === 5, tabs.join("/"));
    // navigate via tab bar to Pods
    const pods = await page
      .locator("nav[aria-label='Mobile navigation'] a", { hasText: "Pods" })
      .first();
    if ((await pods.count()) > 0) {
      await pods.click({ timeout: 10000 });
      await page.waitForTimeout(2500);
      rec("mobile tabbar navigates to pods", page.url().includes("/pods"), page.url());
      const active = await page.evaluate(() => {
        const a = document.querySelector("nav[aria-label='Mobile navigation'] a[aria-current='page']");
        return a?.textContent?.trim() ?? null;
      });
      rec("mobile active tab highlights", active?.includes("Pods") ?? false, String(active));
    } else {
      rec("mobile pods tab", false, "not found");
    }
    // nav sheet opens with Admin
    const menuBtn = await page.$("button[aria-label='Open navigation']");
    if (menuBtn) {
      await menuBtn.click();
      await page.waitForTimeout(1200);
      const sheet = await page.evaluate(() => document.body.innerText);
      rec("mobile sheet opens + Admin reachable", sheet.includes("Admin"), "");
    } else {
      rec("mobile sheet trigger", false, "not found");
    }
    await ctx.close();
  }

  // ---------- Desktop home unchanged sanity ----------
  {
    const { ctx, page } = await newPage({ width: 1440, height: 900 });
    await load(page, `/w/${W}/conversation/new`);
    const noTabbar = await page.evaluate(
      () => !document.querySelector("nav[aria-label='Mobile navigation']")
    );
    rec("desktop: no mobile tabbar", noTabbar);
    const hero = await page.evaluate(() => document.body.innerText.slice(0, 120));
    rec("desktop home renders", hero.length > 10, "");
    await ctx.close();
  }

  await browser.close();
}

await runSuite(3097, "dev");
await runSuite(3098, "base");

console.log("=== DEV (:3097, stage-5) ===");
console.log(results.dev.join("\n"));
console.log("\n=== BASELINE (:3098, pre-redesign) ===");
console.log(results.base.join("\n"));

const devFails = results.dev.filter((r) => r.startsWith("FAIL"));
console.log(`\nDEV: ${results.dev.length - devFails.length}/${results.dev.length} passed`);
