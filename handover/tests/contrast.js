/* WCAG contrast for the pairs that actually carry text, in both themes. */
const fs = require("fs");
/* Resolve the source tree: the bundle's src/ by default, or KONA_SRC if you point it
   at a live checkout. Run from anywhere. */
const path = require("path");
const ROOT = process.env.KONA_SRC || path.join(__dirname, "..", "src");
const F = (rel) => path.join(ROOT, rel);
const css = fs.readFileSync(F("web/styles.css"), "utf8");

function tokens(block) {
  const start = css.indexOf(block);
  const end = css.indexOf("}", start);
  const out = {};
  css.slice(start, end).replace(/(--[a-z0-9-]+):\s*([^;]+);/g, (_, k, v) => { out[k] = v.trim(); });
  return out;
}

function toRgb(value) {
  let v = value.trim();
  const m = v.match(/^rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b] = m[1].split(",").map((x) => parseFloat(x));
    return [r, g, b];
  }
  if (v[0] !== "#") return null;
  v = v.slice(1);
  if (v.length === 3) v = v.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
}

function lum(rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const la = lum(toRgb(a)), lb = lum(toRgb(b));
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS = [
  ["--text", "--bg", "body text"],
  ["--text", "--surface", "text on a card"],
  ["--text-soft", "--surface", "secondary text"],
  ["--muted", "--surface", "muted text"],
  ["--muted", "--surface-2", "muted on a panel"],
  ["--accent", "--surface", "accent text / links"],
  ["--accent-ink", "--surface-2", "code text"],
  ["--on-accent", "--accent-fill", "button label"],
  ["--teal-text", "--teal-bg", "teal badge"],
  ["--ok", "--ok-bg", "success badge"],
  ["--bad", "--bad-bg", "failure badge"],
  ["--text-soft", "--surface-2", "form labels"],
];

[":root{", '[data-theme="dark"]{'].forEach((block) => {
  const t = tokens(block);
  console.log("\n" + (block === ":root{" ? "LIGHT" : "DARK"));
  let worst = 99, fails = 0;
  PAIRS.forEach(([fg, bg, what]) => {
    if (!t[fg] || !t[bg]) return;
    const r = ratio(t[fg], t[bg]);
    worst = Math.min(worst, r);
    const ok = r >= 4.5;
    if (!ok) fails += 1;
    console.log("  " + (ok ? "ok  " : "FAIL") + " " + r.toFixed(2).padStart(5) + "  "
      + what.padEnd(20) + t[fg] + " on " + t[bg]);
  });
  console.log("  worst:", worst.toFixed(2), "| below AA:", fails);
});
