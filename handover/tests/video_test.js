/* Run the video renderer's draw loop without a browser, against a mock 2D context.
   Catches undefined references, bad arithmetic and NaN coordinates across the whole clip. */
const fs = require("fs");
/* Resolve the source tree: the bundle's src/ by default, or KONA_SRC if you point it
   at a live checkout. Run from anywhere. */
const path = require("path");
const ROOT = process.env.KONA_SRC || path.join(__dirname, "..", "src");
const F = (rel) => path.join(ROOT, rel);

const chartSrc = fs.readFileSync(F("web/flowchart.js"), "utf8");
const videoSrc = fs.readFileSync(F("web/flowvideo.js"), "utf8");

function slice(src, from, to) {
  const a = src.indexOf(from), b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error("cannot slice " + from);
  return src.slice(a, b);
}

/* the diagram data and geometry, exactly as the page shares it */
const chartPart = slice(chartSrc, "const STAGES = [",
  "/* ------------------------------------------------------------- director */");
const chart = new Function(chartPart
  + "\nreturn { STAGES, SESSION_CHIPS, layout: { W, NODE_W, NODE_H, GAP, NODE_Y, MID_Y,"
  + " BAR_Y, BAR_H, nodeX, twoLines, pathLines } };")();

/* the drawing half of the recorder */
const videoPart = "const SANS = \"sans\";\n"
  + slice(videoSrc, "function roundRect(",
      "/* ------------------------------------------------------------ recording */");
const video = new Function(videoPart + "\nreturn { drawFrame, timeline, TITLE_MS };")();

let calls = 0;
const bad = [];
const ctx = new Proxy({}, {
  get(target, prop) {
    if (prop === "measureText") return (text) => ({ width: String(text).length * 6 });
    if (prop === "canvas") return { width: 1704, height: 572 };
    return (...args) => {
      calls += 1;
      args.forEach((value, i) => {
        if (typeof value === "number" && !isFinite(value)) {
          bad.push(String(prop) + " arg " + i + " = " + value);
        }
      });
    };
  },
  set(target, prop, value) {
    if (value === undefined || (typeof value === "string" && value.indexOf("undefined") >= 0)) {
      bad.push("ctx." + String(prop) + " = " + value);
    }
    return true;
  },
});

const colours = {
  bg: "#eee", card: "#fff", card2: "#eee", line: "#ccc", text: "#000", soft: "#333",
  muted: "#666", accent: "#6D28D9", accentText: "#6D28D9", onAccent: "#fff",
  teal: "#0D9488", tealText: "#0B7A70", tealBg: "#DCF5F1", mono: "monospace",
};
const plan = video.timeline(chart.STAGES.length);
const size = { w: 1704, h: 816 };

const frames = Math.ceil(plan.total / 1000 * 30);
for (let f = 0; f <= frames; f += 1) {
  video.drawFrame(ctx, (f / 30) * 1000, chart, plan, colours, size);
}

console.log("clip length   :", (plan.total / 1000).toFixed(1) + "s");
console.log("timeline marks:", plan.marks.length,
  "(" + plan.marks.map((m) => m.phase[0]).join("") + ")");
console.log("frames drawn  :", frames + 1, "| canvas calls:", calls);
console.log("bad values    :", bad.length ? bad.slice(0, 8) : "none");
console.log("canvas size   :", size.w + "x" + size.h,
  "| even dimensions:", size.w % 2 === 0 && size.h % 2 === 0);
console.log("aspect vs svg :", (size.w / size.h).toFixed(2),
  "vs", (chart.layout.W / 432).toFixed(2));
console.log("content bottom :", (54 + 592) * (size.w / chart.layout.W), "of", size.h);
