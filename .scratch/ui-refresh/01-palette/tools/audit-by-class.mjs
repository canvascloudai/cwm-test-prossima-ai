// Like-for-like view of two audit reports: every failing item grouped by the
// colour classes + size that produce it (text is ignored, so randomised sample
// content cannot create false differences). usage: node audit-by-class.mjs before.json after.json
import { readFileSync } from "node:fs";
const [before, after] = process.argv.slice(2);
const load = (f) => JSON.parse(readFileSync(f, "utf8"));
const collect = (r) => {
  const m = new Map();
  for (const [page, v] of Object.entries(r)) {
    for (const x of v.unique) {
      const cls = x.cls.split(/\s+/).filter((c) => /(^|:)(text|bg|from|to)-/.test(c)).sort().join(" ") || "(inherited colour)";
      const k = `${cls}  ${x.size}px/${x.weight}`;
      if (!m.has(k)) m.set(k, { pages: new Set(), ratios: new Set() });
      m.get(k).pages.add(page);
      m.get(k).ratios.add(x.ratio);
    }
  }
  return m;
};
const B = collect(load(before)), A = collect(load(after));
const keys = [...new Set([...B.keys(), ...A.keys()])].sort();
const show = (e) => (e ? `${[...e.ratios].sort((a, b) => a - b).join(",")}  (${e.pages.size} pages)` : "—");
console.log("colour classes + size                         before ratios              after ratios");
for (const k of keys) {
  const b = B.get(k), a = A.get(k);
  const bmin = b ? Math.min(...b.ratios) : null, amin = a ? Math.min(...a.ratios) : null;
  const tag = !b ? "only-after " : !a ? "only-before" : amin < bmin - 0.25 ? "WORSE     " : amin > bmin + 0.25 ? "better    " : "same      ";
  console.log(`${tag} ${k.padEnd(44)} ${show(b).padEnd(26)} ${show(a)}`);
}
