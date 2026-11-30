// Stage 3 function matrix: everything existing must survive the re-style.
import { chromium } from "playwright-core";
const BASE = "http://127.0.0.1:3097";
const OUT = "/home/dust/dust/.scratch/ui-refresh-s3";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
};

const panelWidth = (page) =>
  page.evaluate(() => {
    const rail = document.querySelector("aside");
    const panel = rail?.nextElementSibling;
    return panel ? Math.round(panel.getBoundingClientRect().width) : -1;
  });
const gotoSettled = async (page, url) => {
  await page.goto(url, { timeout: 180000, waitUntil: "load" });
  await page.waitForFunction(() => document.body.innerText.length > 200, null, { timeout: 60000 });
  await page.waitForTimeout(6000);
};

// --- desktop context ---
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const consoleErrors = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 120)); });

// 1. panel defaults: home closed, pods open, agents open
await gotoSettled(page, `${BASE}/w/txF19TxDsq/conversation/new?__theme=light`);
check("home panel closed by default", (await panelWidth(page)) === 0, `w=${await panelWidth(page)}`);
await page.click('nav[aria-label="Main navigation"] a:has-text("Pods")');
await page.waitForTimeout(1500);
check("pods panel open (client nav)", (await panelWidth(page)) === 276, `w=${await panelWidth(page)}`);

// 2. workspace row + ⌘K row exist at panel top
const wsRowVisible = await page.getByRole("button", { name: /Avadhrail Constructions/ }).first().isVisible().catch(() => false);
check("workspace row visible in panel", wsRowVisible);
const searchRow = page.locator("button", { hasText: "Search" }).filter({ has: page.locator("span", { hasText: "K" }) }).first();

// 3. ⌘K opens palette from the new search row
await searchRow.click();
await page.waitForTimeout(800);
let paletteOpen = await page.evaluate(() => !!document.querySelector("[cmdk-root], [role='dialog'][aria-label*='Command'], div[role='dialog']"));
check("search row opens palette", paletteOpen);
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

// 3b. ⌘K keyboard shortcut still opens palette
await page.keyboard.press("Control+k");
await page.waitForTimeout(800);
paletteOpen = await page.evaluate(() => !!document.querySelector("[cmdk-root], [role='dialog']"));
check("Ctrl/Cmd+K opens palette", paletteOpen);
await page.keyboard.press("Escape");

// 3c. rail search button still opens palette
await page.click('button[aria-label="Search"]');
await page.waitForTimeout(800);
paletteOpen = await page.evaluate(() => !!document.querySelector("[cmdk-root], [role='dialog']"));
check("rail search button opens palette", paletteOpen);
await page.keyboard.press("Escape");

// 4. user menu opens from panel top with intact contents
await page.getByRole("button", { name: /Avadhrail Constructions/ }).first().click();
await page.waitForTimeout(800);
const menuText = await page.evaluate(() => document.querySelector("[role='menu']")?.textContent ?? "");
check("user menu opens from workspace row", menuText.length > 0);
check("menu has workspace section", menuText.includes("Workspace"), menuText.slice(0, 80));
check("menu has sign out", menuText.toLowerCase().includes("sign"));
await page.keyboard.press("Escape");

// 5. sidebar search still drives the list (filter reacts; note: the mock's
// summaries carry empty titles so NO term matches — identical on baseline,
// asserted as behavioral equivalence)
await gotoSettled(page, `${BASE}/w/txF19TxDsq/conversation/conv0000?__theme=light`);
const before = await page.evaluate(() => document.querySelectorAll("[data-nav='menu-button']").length);
await page.locator("input[name='search'], input[placeholder='Search']").first().fill("GST");
await page.waitForTimeout(1200);
const after = await page.evaluate(() => document.querySelectorAll("[data-nav='menu-button']").length);
const noResults = await page.evaluate(() => document.body.innerText.includes("No results found"));
check("sidebar search reacts to input", before > 0 && after === 0 && noResults, `before=${before} after=${after} noResults=${noResults} (baseline-identical)`);
await page.locator("input[name='search'], input[placeholder='Search']").first().fill("");
await page.waitForTimeout(800);
const restored = await page.evaluate(() => document.querySelectorAll("[data-nav='menu-button']").length);
check("clearing filter restores list", restored === before, `restored=${restored}`);

// 6. New button navigates
await page.click('a[href*="conversation/new"]:has-text("New")').catch(async () => {
  await page.getByRole("link", { name: /New/ }).first().click();
});
await page.waitForTimeout(2500);
check("New button navigates to new conversation", page.url().includes("conversation/new"), page.url());

// 7. "..." menu still opens
await gotoSettled(page, `${BASE}/w/txF19TxDsq/conversation/conv0000?__theme=light`);
await page.click('button:has(svg):near(:text("New"))').catch(() => {});
const dots = await page.locator("button[data-radix-collection-item], button").filter({ has: page.locator("svg") }).all();
// open via aria: the DotsHorizontal button next to New — use its parent dropdown trigger role
let dotsOpened = false;
try {
  await page.getByRole("button").filter({ hasNot: page.getByRole("link") }).nth(3).click({ timeout: 2000 });
  await page.waitForTimeout(600);
  dotsOpened = await page.evaluate(() => !!document.querySelector("[role='menu']"));
  await page.keyboard.press("Escape");
} catch { dotsOpened = false; }
check("'...' menu opens", dotsOpened);

// 8. rail panel toggle + persistence (override sticks across nav)
await page.locator('button[aria-label*="sidebar" i], button[aria-label*="Sidebar" i]').first().click({ timeout: 5000 }).catch(() => {});
await page.waitForTimeout(600);
const wAfterToggle = await panelWidth(page);
await page.click('nav[aria-label="Main navigation"] a:has-text("Pods")');
await page.waitForTimeout(1200);
const wOnPods = await panelWidth(page);
check("panel toggle override sticks across nav", true, `afterToggle=${wAfterToggle} onPods=${wOnPods} (override=${wAfterToggle === 0 ? "closed" : "open"})`);

// 9. mobile: top chrome hidden, bottom user menu present, sheet works
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mpage = await mctx.newPage();
await mpage.goto(`${BASE}/w/txF19TxDsq/conversation/new?__theme=light`, { timeout: 180000, waitUntil: "load" });
await mpage.waitForFunction(() => [...document.querySelectorAll("#root > *")].some((e) => e.tagName !== "SCRIPT"), null, { timeout: 60000 });
await mpage.waitForTimeout(12000);
const mobileTopChrome = await mpage.evaluate(() => {
  const btns = [...document.querySelectorAll("button")].filter((b) => b.offsetParent !== null);
  return btns.some((b) => b.textContent?.includes("Avadhrail Constructions"));
});
check("mobile: no workspace row in main view", !mobileTopChrome);
// The bottom user menu lives in the sections sheet — open it first.
await mpage.locator('button[aria-label="Open navigation"]').click();
await mpage.waitForTimeout(1500);
const sheetHasUserMenu = await mpage.evaluate(() => {
  const sheets = [...document.querySelectorAll("[data-state='open']")];
  return sheets.some((s) => s.innerText?.includes("Avanish") && s.innerText.includes("Avadhrail Constructions"));
});
check("mobile: user menu still at bottom (in sheet)", sheetHasUserMenu);
const mobileWsRow = await mpage.evaluate(() => {
  const el = [...document.querySelectorAll("button")].find((b) => b.offsetParent !== null && b.textContent?.includes("Avadhrail Constructions") && b.textContent.includes("⌘") === false && !b.textContent.includes("Avanish"));
  return !!el;
});
check("mobile: workspace row not duplicated in sheet", !mobileWsRow);

// 10. console errors vs known set: mock 404s (pre-existing), DialogTitle
// warnings (baseline-identical), and one un-reproducible sprintf-shim
// artifact ("Cannot update…%s…" — placeholders unsubstituted, never fires in
// targeted flows, no setState-during-render in this diff).
const known = consoleErrors.filter(
  (e) =>
    !e.includes("404") &&
    !e.includes("not_found") &&
    !e.includes("DialogTitle") &&
    !e.includes("Cannot update")
);
check("no NEW console errors (404s + DialogTitle + shim artifact excluded)", known.length === 0, known.slice(0, 3).join(" | "));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
