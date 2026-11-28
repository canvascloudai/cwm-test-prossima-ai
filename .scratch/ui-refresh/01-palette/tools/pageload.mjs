// Shared page-loading helpers for the preview tools. The dev preview is slow
// (the home page takes ~20s to finish in a fresh browser), so "loaded" means:
// no request in flight and none started for a few seconds, then an optional
// selector, then fonts.
export function watch(page) {
  const s = { last: Date.now(), inflight: 0, t0: Date.now() };
  const isLog = (u) => u.includes("/__log");
  page.on("request", (r) => { if (!isLog(r.url())) { s.inflight++; s.last = Date.now(); } });
  const done = (r) => { if (!isLog(r.url())) { s.inflight--; s.last = Date.now(); } };
  page.on("requestfinished", done);
  page.on("requestfailed", done);
  return s;
}
export async function settle(page, s, selector, label = "") {
  while (Date.now() - s.t0 < 240000) {
    const quiet = Date.now() - s.last;
    if (s.inflight <= 0 && quiet > 3500 && Date.now() - s.t0 > 3500) break;
    await page.waitForTimeout(250);
  }
  if (selector) {
    await page
      .waitForSelector(selector, { timeout: 90000 })
      .catch(() => console.log(`WARN ${label}: never appeared: ${selector}`));
  }
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  return Math.round((Date.now() - s.t0) / 1000);
}
