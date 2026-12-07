/* Render the two diagrams without a browser, to check they are valid SVG. */
const fs = require("fs");
/* Resolve the source tree: the bundle's src/ by default, or KONA_SRC if you point it
   at a live checkout. Run from anywhere. */
const path = require("path");
const ROOT = process.env.KONA_SRC || path.join(__dirname, "..", "src");
const F = (rel) => path.join(ROOT, rel);
const os = require("os");

const src = fs.readFileSync(F("web/flowchart.js"), "utf8");

/* take everything from the content block down to the end of buildArch, and run it */
const from = src.indexOf("const STAGES = [");
const to = src.indexOf("/* ------------------------------------------------------------- director */");
const body = src.slice(from, to);

const sandbox = {};
const run = new Function(body + "\nreturn { buildChain, STAGES, nodeX, W };");
const api = run();

const out = path.join(os.tmpdir(), "kona_flow");
fs.mkdirSync(out, { recursive: true });

[["chain", api.buildChain()]].forEach(([name, svg]) => {
  fs.writeFileSync(path.join(out, name + ".svg"), svg);
  console.log(name.padEnd(6), svg.length + " chars");
});
console.log("last node right edge:", api.nodeX(5) + 160, "of", api.W);
console.log("stages:", api.STAGES.length, api.STAGES.map(s => s.n).join(""));
console.log("written to:", out);
