/* Boot assistant.js against a stub DOM, so a runtime error like an undeclared variable is
   caught here instead of by a blank corner in the browser. */
const fs = require("fs");
/* Resolve the source tree: the bundle's src/ by default, or KONA_SRC if you point it
   at a live checkout. Run from anywhere. */
const path = require("path");
const ROOT = process.env.KONA_SRC || path.join(__dirname, "..", "src");
const F = (rel) => path.join(ROOT, rel);

const registry = {};

function makeEl(tag) {
  const el = {
    tagName: (tag || "div").toUpperCase(),
    children: [],
    style: {
      _v: {},
      setProperty(k, v) { this._v[k] = v; },
      getPropertyValue(k) { return this._v[k] || ""; },
    },
    dataset: {},
    classList: {
      _s: new Set(),
      add(...c) { c.forEach((x) => this._s.add(x)); },
      remove(...c) { c.forEach((x) => this._s.delete(x)); },
      contains(c) { return this._s.has(c); },
      toggle(c, on) {
        const want = on === undefined ? !this._s.has(c) : !!on;
        if (want) this._s.add(c); else this._s.delete(c);
        return want;
      },
    },
    appendChild(child) { this.children.push(child); child.parentNode = this; return child; },
    insertBefore(child) { this.children.push(child); child.parentNode = this; return child; },
    removeChild(child) { return child; },
    remove() {},
    setAttribute() {},
    addEventListener() {},
    removeEventListener() {},
    focus() {},
    setPointerCapture() {},
    releasePointerCapture() {},
    hasPointerCapture() { return false; },
    querySelector(sel) { return registry[String(sel).replace(/^[.#]/, "")] || makeEl("div"); },
    querySelectorAll() { return []; },
    scrollTop: 0,
    scrollHeight: 0,
    value: "",
    hidden: false,
  };
  let html = "";
  Object.defineProperty(el, "innerHTML", {
    get() { return html; },
    set(v) {
      html = String(v);
      /* register anything the markup declares, so $("#id") finds it */
      const ids = html.match(/id="([A-Za-z0-9_-]+)"/g) || [];
      ids.forEach((m) => {
        const id = m.slice(4, -1);
        if (!registry[id]) registry[id] = makeEl("div");
      });
    },
  });
  let id = "";
  Object.defineProperty(el, "id", {
    get() { return id; },
    set(v) { id = v; registry[v] = el; },
  });
  return el;
}

const body = makeEl("body");
global.document = {
  readyState: "complete",
  body: body,
  documentElement: makeEl("html"),
  createElement: makeEl,
  addEventListener() {},
  querySelector(sel) { return registry[String(sel).replace(/^[.#]/, "")] || null; },
  querySelectorAll() { return []; },
};
global.window = {
  addEventListener() {},
  matchMedia() { return { matches: false, addEventListener() {} }; },
  localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  requestAnimationFrame(fn) { fn(); },
  innerHeight: 900,
  getComputedStyle() { return { getPropertyValue() { return ""; } }; },
};
global.localStorage = global.window.localStorage;
global.requestAnimationFrame = global.window.requestAnimationFrame;
global.getComputedStyle = global.window.getComputedStyle;
global.MediaRecorder = undefined;

const src = fs.readFileSync(process.argv[2]
  || F("web/assistant.js"), "utf8");
try {
  new Function(src)();
  console.log("assistant.js booted with no runtime error");
} catch (error) {
  console.log("BOOT FAILED:", error.message);
  process.exitCode = 1;
}

const need = ["chipDock", "chipChat", "chipBody", "chipInput", "chipMate", "chipClose",
              "chipBig", "chipReset", "chipAsk"];
const missing = need.filter((id) => !registry[id]);
console.log("elements created :", need.length - missing.length + "/" + need.length,
  missing.length ? "| missing: " + missing.join(", ") : "");
console.log("mounted on body  :", body.children.length, "node(s)");
console.log("window.KonaRelay :", typeof (global.window.KonaRelay || {}).open === "function"
  ? "ready" : "MISSING");
