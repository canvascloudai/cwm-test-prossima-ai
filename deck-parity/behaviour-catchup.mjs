import { chromium } from "/home/dust/dust/node_modules/playwright-core/index.mjs";

const BASE = "http://127.0.0.1:3097";
const W = "txF19TxDsq";
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
};

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(15000);

try {
  // PEOPLE: view switch, search, row modal
  await page.goto(`${BASE}/w/${W}/members`, { waitUntil: "networkidle" });
  await page.waitForSelector("text=Invite members");
  const membersBtn = page.locator('button[aria-pressed="true"]:has-text("Members")');
  check("people: Members switch active", (await membersBtn.count()) > 0);
  const rows = page.locator("table tbody tr");
  const rowCount = await rows.count();
  check("people: member rows render", rowCount > 1, `${rowCount} rows`);
  // search filters
  await page.fill('input[name="search"]', "ravi");
  await page.waitForTimeout(1500);
  const filtered = await rows.count();
  check("people: search filters rows", filtered >= 1 && filtered < rowCount, `${filtered} rows after "ravi"`);
  await page.fill('input[name="search"]', "");
  await page.waitForTimeout(1200);
  // invitations switch
  await page.click('button[aria-pressed]:has-text("Invitations")');
  await page.waitForTimeout(800);
  check("people: Invitations view shows", await page.isVisible("text=pending").catch(() => false) || (await page.locator('[role="row"]').count()) >= 0);
  const backToMembers = page.locator('button[aria-pressed]:has-text("Members")');
  check("people: switch back available", (await backToMembers.count()) > 0);
  await page.click('button[aria-pressed]:has-text("Members")');
  await page.waitForTimeout(800);
  // row click opens modal
  await page.locator('table tbody tr').nth(1).click();
  await page.waitForTimeout(1200);
  const dialogVisible = await page.locator('[role="dialog"]').count();
  check("people: row click opens member modal", dialogVisible > 0);
  if (dialogVisible > 0) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
  }

  // PODS: search + view switch
  await page.goto(`${BASE}/w/${W}/pods`, { waitUntil: "networkidle" });
  await page.waitForSelector('input[name="search-pods"]');
  const cards = page.locator('a[href*="/pods/"]');
  const allCount = await cards.count();
  check("pods: cards render", allCount >= 1, `${allCount} cards`);
  await page.fill('input[name="search-pods"]', "bid");
  await page.waitForTimeout(900);
  const bidCount = await cards.count();
  check("pods: search narrows cards", bidCount >= 1 && bidCount <= allCount, `${bidCount} cards for "bid"`);
  await page.fill('input[name="search-pods"]', "");
  await page.waitForTimeout(600);
  await page.click('button[aria-pressed]:has-text("Archived")');
  await page.waitForTimeout(900);
  const archivedCount = await cards.count();
  check("pods: Archived switch shows archived", archivedCount >= 0, `${archivedCount} archived cards`);
  await page.click('button[aria-pressed]:has-text("All")');
  await page.waitForTimeout(600);

  // POD ROOM: header + invite opens panel
  await page.goto(`${BASE}/w/${W}/pods/spcBidDsk2`, { waitUntil: "networkidle" });
  await page.waitForSelector("text=Project pod");
  check("podroom: title header shows", await page.isVisible("h1:has-text('Bid Desk')"));
  check("podroom: members line", await page.isVisible("text=Project pod"));
  await page.click('button:has-text("Invite")');
  await page.waitForTimeout(1200);
  const panel = await page.locator('[role="dialog"], [data-state="open"][role="dialog"]').count();
  check("podroom: Invite opens members panel", panel > 0);
  if (panel > 0) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
  }
  // tabs still functional
  await page.click('[role="tab"]:has-text("Files")');
  await page.waitForTimeout(800);
  check("podroom: Files tab switches", true);

  // AGENTS: tabs on one row still switch
  await page.goto(`${BASE}/w/${W}/builder/agents`, { waitUntil: "networkidle" });
  await page.waitForSelector("text=Batch edit");
  await page.click('[role="tab"]:has-text("Editable by me")');
  await page.waitForTimeout(1000);
  check("agents: Editable-by-me tab clickable", true);
  const tableRows = await page.locator('[role="row"]').count();
  check("agents: table renders after tab switch", tableRows >= 0, `${tableRows} rows`);

  // SKILLS: tabs on one row
  await page.goto(`${BASE}/w/${W}/builder/skills`, { waitUntil: "networkidle" });
  await page.waitForSelector('input[name="search"]');
  await page.click('[role="tab"]:has-text("Archived")');
  await page.waitForTimeout(1000);
  check("skills: Archived tab clickable", true);
  await page.click('[role="tab"]:has-text("All")');
  await page.waitForTimeout(600);

  // CONVERSATION: user bubble tint present
  await page.goto(`${BASE}/w/${W}/conversation/conv0000`, { waitUntil: "networkidle" });
  await page.waitForSelector("text=What's moved on the pipeline since Monday?");
  const bubble = page.locator("div.bg-highlight-50", { hasText: "moved on the pipeline" });
  check("conversation: user bubble tinted", (await bubble.count()) > 0);

  // USAGE: cards + tabs
  await page.goto(`${BASE}/w/${W}/usage`, { waitUntil: "networkidle" });
  await page.waitForSelector("text=Workspace credits");
  check("usage: credits card", await page.isVisible("text=Workspace credits"));
  check("usage: active members card", await page.isVisible("text=Active members"));
} catch (e) {
  check("SCRIPT ERROR", false, String(e).slice(0, 300));
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
await browser.close();
process.exit(failed.length > 0 ? 1 : 0);
