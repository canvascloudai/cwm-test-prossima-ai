// Compares two audit-contrast reports (before, after) page by page.
// usage: node audit-diff.mjs <before.json> <after.json> [theme]
import { readFileSync } from "node:fs";
const [before, after, theme = ""] = process.argv.slice(2);
const load = (f) => JSON.parse(readFileSync(f, "utf8"));
const B = load(before), A = load(after);
const key = (p, x) => `${p}|${x.text}|${x.size}|${x.weight}|${x.tag}`;
let totB = 0, totA = 0, regress = 0, fixed = 0, worse = 0, better = 0;
for (const page of Object.keys(A)) {
  const b = B[page], a = A[page];
  if (!b) { console.log(`no baseline for ${page}`); continue; }
  const bm = new Map(), am = new Map();
  for (const x of b.unique) bm.set(key(page, x), x);
  for (const x of a.unique) am.set(key(page, x), x);
  totB += bm.size; totA += am.size;
  const reg = [...am].filter(([k]) => !bm.has(k)).map(([, v]) => v);
  const fix = [...bm].filter(([k]) => !am.has(k)).map(([, v]) => v);
  const both = [...am].filter(([k]) => bm.has(k)).map(([k, v]) => [bm.get(k), v]);
  const worseBoth = both.filter(([x, y]) => y.ratio < x.ratio - 0.25);
  const betterBoth = both.filter(([x, y]) => y.ratio > x.ratio + 0.25);
  regress += reg.length; fixed += fix.length; worse += worseBoth.length; better += betterBoth.length;
  const worstBoth = both.length ? Math.min(...both.map(([, y]) => y.ratio)) : "-";
  console.log(`\n== ${page} (${theme})  audited ${b.audited} -> ${a.audited}   under AA ${bm.size} -> ${am.size}   (of which lowest now: ${worstBoth})`);
  const line = (tag, x, was) => `  ${tag} ${String(x.ratio).padStart(5)}${was ? ` (was ${was})` : ""}  ${String(x.size).padStart(3)}px/${x.weight}  "${x.text}"  <${x.tag} ${x.cls}>${x.faded ? " [faded]" : ""}${x.overImage ? " [over image]" : ""}`;
  for (const x of reg) console.log(line("REGRESSION", x));
  for (const [x, y] of worseBoth) console.log(line("worse     ", y, x.ratio));
  for (const [x, y] of betterBoth) console.log(line("better    ", y, x.ratio));
  for (const x of fix) console.log(line("fixed     ", { ...x, ratio: "pass" }));
  const unchanged = both.filter(([x, y]) => Math.abs(y.ratio - x.ratio) <= 0.25);
  for (const [, y] of unchanged) console.log(line("pre-existing", y));
}
console.log(`\nTOTAL ${theme}: under AA ${totB} -> ${totA}; new failures ${regress}, fixed ${fixed}, made worse ${worse}, made better ${better}`);
