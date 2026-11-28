// Lists visible text whose contrast against what is painted behind it is
// below WCAG AA (4.5:1, or 3:1 for large text). Works on flat surfaces,
// translucent layers and gradients (worst stop); anything in front of an
// image is flagged for the eye instead. Emoji are skipped (they ignore the
// text colour) and elements hidden by a near-zero opacity are not audited.
// usage: node audit-contrast.mjs <out.json> [--set key=value] <label|selector|url> ...
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
import { settle, watch } from "./pageload.mjs";

const args = process.argv.slice(2);
const out = args.shift();
let ls = null;
if (args[0] === "--set") {
  ls = args[1].split("=");
  args.splice(0, 2);
}
// each page is "label|selector|url" (selector may be empty: "label||url")
const pages = args.map((a) => {
  const [label, selector, url] = a.split("|");
  return { label, selector: selector || null, url };
});

function audit() {
  const parse = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    return (str) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000";
      ctx.fillStyle = str.trim();
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
  })();
  const COLOR = /oklch\([^)]+\)|oklab\([^)]+\)|color\([^)]+\)|rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}\b/g;
  const lin = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  // composites `top` (rgba) over `under` (rgb)
  const over = ([r, g, b, a], u) => [r * a + u[0] * (1 - a), g * a + u[1] * (1 - a), b * a + u[2] * (1 - a)];

  const results = [];
  let audited = 0;
  let skippedEmoji = 0;
  let skippedHidden = 0;
  for (const el of document.body.querySelectorAll("*")) {
    if (["SCRIPT", "STYLE", "svg", "SVG", "PATH"].includes(el.tagName)) continue;
    const text = [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) continue;
    if (!/[\p{L}\p{N}]/u.test(text.replace(/\p{Extended_Pictographic}/gu, ""))) {
      skippedEmoji++;
      continue;
    }
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") continue;
    if (el.getClientRects().length === 0) continue;

    // What is painted behind this element: nearest background layer(s) first.
    const layers = [];
    let node = el;
    let overImage = false;
    let worstStop = null;
    for (; node && node !== document.documentElement; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (s.backgroundImage && s.backgroundImage !== "none") {
        if (s.backgroundImage.includes("gradient(")) {
          const stops = (s.backgroundImage.match(COLOR) || []).map(parse).filter((c) => c[3] > 0);
          if (stops.length > 0) worstStop = stops; // nearest gradient wins
          if (parse(s.backgroundColor)[3] === 0 && !worstStop) continue;
        } else {
          overImage = true; // a real image behind the text: cannot measure
        }
      }
      const bg = parse(s.backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (bg[3] >= 1) break;
    }
    // start from the opaque layer (or white) and composite the rest, farthest first
    let under = [255, 255, 255];
    if (layers.length > 0 && layers[layers.length - 1][3] >= 0.999) under = layers.pop();
    for (let i = layers.length - 1; i >= 0; i--) under = over(layers[i], under);

    // A half-transparent subtree fades text toward whatever is behind it.
    let opacity = 1;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      opacity *= Number(getComputedStyle(n).opacity);
    }
    if (opacity < 0.1) {
      skippedHidden++;
      continue;
    }
    const faded = opacity < 0.98;
    let fg = parse(cs.color);
    if (faded) {
      const page = parse(getComputedStyle(document.body).backgroundColor);
      const pageUnder = page[3] > 0 ? page : [255, 255, 255];
      if (fg[3] < 1) fg = [...over(fg, under), 1];
      fg = [...over([fg[0], fg[1], fg[2], opacity], pageUnder), 1];
      under = under.map((v, i) => v * opacity + pageUnder[i] * (1 - opacity));
    } else if (fg[3] < 1) fg = [...over(fg, under), 1];

    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const min = large ? 3 : 4.5;
    const bgs = worstStop && worstStop.length > 0 ? worstStop.map((s) => over(s, under)) : [under];
    let r = Infinity;
    for (const b of bgs) r = Math.min(r, ratio(fg, b));
    audited++;
    if (r < min) {
      results.push({
        text: text.slice(0, 48),
        tag: el.tagName.toLowerCase() + (el.getAttribute("href") !== null ? "[href]" : ""),
        cls: String(el.className?.baseVal ?? el.className ?? "")
          .split(/\s+/)
          .filter((c) => /^(text|bg|from|to|dark|placeholder|opacity|text-)/.test(c))
          .slice(0, 6)
          .join(" "),
        size,
        weight,
        ratio: Math.round(r * 100) / 100,
        fg: cs.color,
        bg: bgs.map((b) => `rgb(${b.slice(0, 3).map(Math.round).join(",")})`).join(" > "),
        min,
        faded,
        overImage,
      });
    }
  }
  return { audited, skippedEmoji, skippedHidden, results };
}

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const report = {};
try {
  for (const p of pages) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "Asia/Kolkata" });
    if (ls) await ctx.addInitScript(([k, v]) => localStorage.setItem(k, v), ls);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log(`PAGEERROR ${p.label}: ${String(e.message).slice(0, 160)}`));
    const watched = watch(page);
    await page.goto(p.url, { timeout: 180000, waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => [...document.querySelectorAll("#root > *")].some((e) => e.tagName !== "SCRIPT"),
      null,
      { timeout: 60000 }
    );
    // The playground can drop its hash on a fresh load (a race in that dev
    // tool); re-apply it and wait for the story to replace the story list.
    const hash = p.url.includes("#") ? p.url.slice(p.url.indexOf("#") + 1) : "";
    if (hash) {
      await page.evaluate((h) => {
        if (location.hash.slice(1) !== h) location.hash = h;
      }, hash);
      await page
        .waitForFunction(() => !document.body.innerText.includes("Select a playground"), null, { timeout: 60000 })
        .catch(() => console.log(`WARN ${p.label}: story list still showing`));
    }
    const secs = await settle(page, watched, p.selector, p.label);
    // walk the page so lazily-mounted rows exist
    await page.evaluate(async () => {
      for (const s of document.querySelectorAll("*")) {
        if (s.scrollHeight > s.clientHeight + 40 && getComputedStyle(s).overflowY !== "visible") {
          s.scrollTop = s.scrollHeight;
          await new Promise((r) => setTimeout(r, 120));
          s.scrollTop = 0;
        }
      }
    });
    await page.waitForTimeout(1500);
    const res = await page.evaluate(audit);
    const { audited, skippedEmoji, skippedHidden, results } = res;
    // same text + same colours counted once
    const seen = new Set();
    const unique = results.filter((r) => {
      const k = `${r.text}|${r.fg}|${r.bg}|${r.ratio}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    report[p.label] = { loadedAfterSec: secs, audited, skippedEmoji, skippedHidden, failing: results.length, unique };
    console.log(
      `\n== ${p.label}: ${audited} text elements, ${unique.length} under AA (${results.length} incl. repeats); skipped ${skippedEmoji} emoji-only, ${skippedHidden} hidden`
    );
    for (const r of unique.slice(0, 40)) {
      console.log(
        `  ${String(r.ratio).padStart(5)} (min ${r.min})  ${String(r.size).padStart(4)}px/${r.weight}  "${r.text}"  <${r.tag} ${r.cls}>${r.faded ? " [faded]" : ""}${r.overImage ? " [over image]" : ""}`
      );
    }
    if (unique.length > 40) console.log(`  … ${unique.length - 40} more`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
writeFileSync(out, JSON.stringify(report, null, 1));
console.log(`\nsaved ${out}`);
