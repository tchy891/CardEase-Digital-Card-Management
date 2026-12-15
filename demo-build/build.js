#!/usr/bin/env node
/* ============================================================================
   Generates demo/ from web/ + demo-build/mock/.

   It is a generator, not a fork: web/, server.py, core/ and config.json are
   only ever READ. Everything it writes lands in demo/, which it rebuilds from
   scratch on every run.

       node demo-build/build.js            (or: npm run build:demo)

   The last step scans the whole output for real data and exits non-zero on any
   hit, so a leak cannot be published by accident.
   ========================================================================== */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const WEB = path.join(ROOT, "web");
const OUT = path.join(ROOT, "demo");
const MOCK_SRC = path.join(__dirname, "mock");
const CONFIG = path.join(ROOT, "config.json");

const TEXT_EXT = new Set([".html", ".js", ".css", ".json", ".md", ".txt", ".svg", ".webmanifest"]);

/* Files not copied into the demo at all. The tour clip and its poster are screen
   captures of the real console - they show real project names, card numbers and
   the private API host, and no text filter can redact a video. */
const EXCLUDE = [
  "media/KONA-WebView-Console-demo.mp4",
  "media/demo-poster.jpg",
  "vercel.json"                       /* the demo writes its own */
];

/* ------------------------------------------------------------- sanitiser */
/* Applied to the COPIES in demo/ only. web/ is never written to.
   Order matters: longer literals first, so a short one cannot eat them. */
const REPLACEMENTS = [
  ["Revamped-P1 to P2-iKuka", "Contoso-Revamp-P1-P2"],
  ["Revamped-P1-P2-BK", "Demo-P1-P2-NW"],
  ["Revamped-P3-P4-BK", "Demo-P3-P4-NW"],
  ["P1-P2-Tim Hortons-V1", "Demo-P3-P4-NW"],
  ["10.30.210.153", "webview.demo.invalid"],
  ["dev-qa.konapay.net:10444", "portal.demo.invalid"],
  ["000187000000000", "900001000000000"],
  ["000163000000000", "900002000000000"],
  ["000187000010000", "900001000010000"],
  ["000163000013000", "900002000013000"],
  ["000163000042000", "900002000042000"],
  ["000187", "900001"],
  ["000163", "900002"],
  ["BURGER_KING", "NORTHWIND"],
  ["Burger King", "Northwind Foods"],
  ["iKuka", "Contoso Retail"],
  ["Tim Hortons", "Northwind Foods"],
  ["664156", "900101"],
  ["664160", "900102"],
  ["668151", "900201"],
  ["\\bbk\\b", "\\bnw\\b"],           /* assistant.js's "bk" shorthand regex */
  ["konaplate-webview-web.vercel.app", "kona-webview-demo.example"],
  /* a real userId and a real cardApplyNo sit in explanatory comments in web/ */
  [/\b500\d{8}\b/g, "90000012345"],
  [/\bCA20\d{18}\b/g, "CA20261201090101123456"],
  [/\b1110\d{12}\b/g, "9999000000000001"]
];

/* The sign-in page carries a tour of the console. It is served from demo/media/
   under a URL-safe name, and uses the page's own .gate__demo markup and styling
   so it sits exactly where the original clip did. */
const VIDEO_SRC = path.join(ROOT, "video", "Demo API CONSOLE.mp4");
const VIDEO_AS = "media/demo-api-console.mp4";

const TOUR = `<figure class="gate__demo">
      <video class="gate__video" controls preload="metadata" playsinline
             aria-label="A tour of the KONA PLATE WebView Console">
        <source src="${VIDEO_AS}" type="video/mp4">
        <p class="gate__demo-fallback">
          This browser cannot play the tour.
          <a href="${VIDEO_AS}" download>Download it instead</a>.
        </p>
      </video>
      <figcaption class="gate__demo-cap">
        <b>A tour of the console</b> — the ten modules, end to end.
      </figcaption>
    </figure>`;

/* Shown instead when there is no clip to serve, so the page is never left with a
   player pointing at nothing. */
const TOUR_MISSING = `<figure class="gate__demo">
      <p class="gate__demo-fallback">
        The tour clip is not in this build.
      </p>
    </figure>`;

/* ------------------------------------------------------------- utilities */
function walk(dir, base) {
  base = base || dir;
  const out = [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full, base));
    } else if (entry.isFile()) {
      out.push(path.relative(base, full).split(path.sep).join("/"));
    }
  });
  return out;
}

function sanitise(text) {
  let out = text;
  REPLACEMENTS.forEach(([from, to]) => {
    out = from instanceof RegExp ? out.replace(from, to) : out.split(from).join(to);
  });
  return out;
}

function injectHead(html) {
  const tags = [
    '<script src="mock/mock-api.js"></script>',
    '<link rel="stylesheet" href="mock/demo-badge.css">',
    '<script src="mock/demo-badge.js" defer></script>'
  ].map((tag) => "\n" + tag).join("");
  const at = html.indexOf("<head>");
  if (at === -1) throw new Error("no <head> to inject into");
  return html.slice(0, at + "<head>".length)
    + "\n<!-- demo build: the mock layer goes in before any application script -->"
    + tags + html.slice(at + "<head>".length);
}

function luhnOk(number) {
  let sum = 0, flip = false;
  for (let i = number.length - 1; i >= 0; i -= 1) {
    let digit = number.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) return false;
    if (flip) { digit *= 2; if (digit > 9) digit -= 9; }
    sum += digit;
    flip = !flip;
  }
  return sum % 10 === 0;
}

/* --------------------------------------------- what counts as a leak */
/* Needles come from the real config.json itself, read at build time, so a key,
   project or account added there later is picked up without editing this file.
   The walk is PATH-precise rather than key-name guesswork: a module label such
   as "Apply Card" is not a secret, and treating it as one buries the real hits.

   Request-body fields that identify a person, an account or a card: */
const SENSITIVE_BODY_KEYS = new Set(["ci", "loginId", "email", "mobileNumber", "userName",
  "bankAccount", "bankName", "physicalCardNo", "physicalCardExpDate", "extMobileCardPar",
  "serviceId", "address", "addressDetail"]);

function hangul(text) { return /[\u3130-\u318F\uAC00-\uD7AF]/.test(text); }

/* A value worth looking for: long enough to mean something, or Korean text
   (a 3-character Korean name is short and still identifies a person). */
function keep(value, into, minimum) {
  if (value === null || value === undefined) return;
  const text = String(value).trim();
  if (!text || text === "CHANGE_ME") return;
  if (hangul(text)) { into.add(text); return; }
  if (text.length >= (minimum || 6)) into.add(text);
}

/* Every leaf under features[*].body / overrides whose KEY is sensitive. */
function keepBody(node, keyName, into) {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) {
    if (keyName === "tcIdList") node.forEach((item) => keep(item, into, 5));
    else node.forEach((item) => keepBody(item, keyName, into));
    return;
  }
  if (typeof node === "object") {
    Object.keys(node).forEach((key) => {
      if (!key.startsWith("_")) keepBody(node[key], key, into);
    });
    return;
  }
  if (SENSITIVE_BODY_KEYS.has(keyName)) keep(node, into);
}

function configNeedles() {
  const needles = new Set();
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(CONFIG, "utf8"));
  } catch (error) {
    console.warn("  ! config.json unreadable (" + error.message + ") - scanning with the "
      + "static needle list only");
    return needles;
  }

  /* affiliates: keys, labels, hosts, ASP ids, access keys */
  const targets = raw.targets || {};
  Object.keys(targets).forEach((key) => {
    keep(key, needles, 4);
    keep((targets[key] || {}).label, needles, 4);
    const versions = (targets[key] || {}).versions || {};
    Object.keys(versions).forEach((version) => {
      const conn = versions[version] || {};
      keep(conn.aspId, needles);
      keep(conn.accessKey, needles);
      keep(conn.baseUrl, needles);
      try { keep(new URL(conn.baseUrl).hostname, needles, 4); } catch (error) { /* not a URL */ }
    });
  });

  /* the QA portal: its address, the account that signs in, and the projects */
  const source = raw.cardSource || {};
  keep(source.baseUrl, needles);
  keep(source.email, needles);
  keep(source.password, needles, 4);
  try { keep(new URL(source.baseUrl).hostname, needles, 4); } catch (error) { /* not a URL */ }
  Object.keys(source.projects || {}).forEach((version) => {
    const project = source.projects[version] || {};
    keep(project.name, needles, 4);
    keep(project.projectId, needles);
  });
  Object.keys(source.projectsByTarget || {}).forEach((target) => {
    const byVersion = source.projectsByTarget[target] || {};
    Object.keys(byVersion).forEach((version) => keep((byVersion[version] || {}).name, needles, 4));
  });

  /* a hosted copy's own origin */
  ((raw.server || {}).allowedOrigins || []).forEach((origin) => keep(origin, needles, 4));

  /* request bodies, their per-target overrides, the dropdown values and the
     tooltips - the tooltips carry a test bank account and an account holder */
  Object.keys(raw.features || {}).forEach((key) => {
    const feature = raw.features[key] || {};
    keepBody(feature.body, "", needles);
    keepBody(feature.overrides, "", needles);
    Object.keys(feature.options || {}).forEach((field) => {
      (feature.options[field] || []).forEach((option) => keep(option.value, needles));
    });
    /* A tooltip is free text around real values - the ARS test account, its bank
       and its holder. Only the tokens that carry a digit or Korean text are data;
       the surrounding English words would match every page in the build. */
    const tooltip = Array.isArray(feature.tooltip) ? feature.tooltip.join("\n")
      : String(feature.tooltip || "");
    tooltip.split(/\s+/).forEach((token) => {
      if (/\d/.test(token) || hangul(token)) keep(token, needles, 4);
    });
  });

  needles.delete("");
  /* values generic enough to be meaningless as a needle */
  ["application/json", "Korean", "OPENAPI", "NORMAL", "Male", "Female", "FACE", "ACTIVE",
   "dateOfBirth", "bankAccount", "bankCode", "bankName",
   "mobileNumber"].forEach((value) => needles.delete(value));
  return needles;
}

/* Literals and shapes that are not in config.json but are real, or that mark
   real data by their format. Checked on every file in demo/. */
const STATIC_NEEDLES = [
  "10.30.", "konapay", ":10444", "dev-qa", "konai.com", "yopmail", "dispostable",
  "Burger King", "BURGER_KING", "iKuka", "IKUKA", "Tim Hortons", "Revamped-P",
  "KONAPL", "@yahoo.com", "6167e69", "vercel.app",
  "기충종", "전경영", "충먹금", "이지혜", "우리은행", "카카오뱅크", "영등포구",
  "664156", "664160", "668151", "01087341335", "1002041963212", "3333030304630"
];

/* Structured ids the demo mints itself: 15-digit ASP and card-service ids in the
   9000xx range, and 17-digit project ids opening 99000. Not account numbers, so
   the Luhn rule does not apply to them. */
const DEMO_ID_SHAPES = [/^9000\d{11}$/, /^99000[12]\d{11}$/];

const STATIC_PATTERNS = [
  [/\b1110\d{12}\b/g, "a card number from the real test BIN (1110…)"],
  [/\bQ1[0-9A-F]{25}\b/g, "a PAR in the real format (Q1…)"],
  [/\b500\d{8}\b/g, "a userId from the real range (500…)"],
  [/\b6167e69-[0-9a-f]{32}\b/g, "an access key in the real format"],
  [/\b0001[0-9]{11}\b/g, "an ASP or service id in the real range"],
  [/\b10\.30\.\d{1,3}\.\d{1,3}\b/g, "a private API host"]
];

function scan() {
  /* Four characters is the floor for a Latin needle - shorter ones match noise.
     Korean text is exempt: a personal name is three characters and is exactly
     the kind of thing that must never reach the demo. */
  const needles = [...configNeedles(), ...STATIC_NEEDLES]
    .filter((needle) => needle && (needle.length >= 4 || (needle.length >= 2 && hangul(needle))))
    .sort((a, b) => b.length - a.length);

  const findings = [];
  walk(OUT).forEach((relative) => {
    const full = path.join(OUT, relative);
    if (!TEXT_EXT.has(path.extname(relative).toLowerCase())) return;
    const text = fs.readFileSync(full, "utf8");

    needles.forEach((needle) => {
      let at = text.indexOf(needle);
      if (at !== -1) {
        findings.push({ file: relative, what: JSON.stringify(needle),
                        why: "literal from the source configuration",
                        line: text.slice(0, at).split("\n").length });
      }
    });

    STATIC_PATTERNS.forEach(([pattern, why]) => {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(text)) !== null) {
        findings.push({ file: relative, what: match[0], why: why,
                        line: text.slice(0, match.index).split("\n").length });
      }
    });

    /* Any 13-19 digit run that passes Luhn. Every card number and account number
       the demo generates is made to FAIL it, so a pass means the number did not
       come from the synthetic generator - except for the demo's own ASP, service
       and project ids, which are structured ids rather than account numbers. */
    const runs = text.match(/\d{13,19}/g) || [];
    new Set(runs).forEach((run) => {
      if (DEMO_ID_SHAPES.some((shape) => shape.test(run))) return;
      if (luhnOk(run)) {
        findings.push({ file: relative, what: run, why: "13-19 digits and Luhn-valid",
                        line: text.slice(0, text.indexOf(run)).split("\n").length });
      }
    });
  });
  return findings;
}

/* ------------------------------------------------------------------ files */
function vercelJson() {
  return JSON.stringify({
    $schema: "https://openapi.vercel.sh/vercel.json",
    /* No cleanUrls. The app links to its pages by their real names - login.js
       sends you to "index.html", and app.js's toGate() sends you back to
       "login.html" - so rewriting those to extensionless paths only buys a
       308 on every hop between the gate and the console. Serve them as they
       are, which is also exactly what was tested. */
    cleanUrls: false,
    trailingSlash: false,
    headers: [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Demo-Mock", value: "true" }
        ]
      },
      {
        /* the clip only changes when the build is re-run */
        source: "/media/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }]
      }
    ],
    rewrites: [{ source: "/", destination: "/login.html" }]
  }, null, 2) + "\n";
}

const README = `# KONA WebView API Console — demo build

A standalone, fully static copy of the KONA WebView QA console. Every \`/api/\` call it makes is
answered **inside the page** by a mock layer, from synthetic data.

- No server, no serverless function, no tunnel.
- No request leaves the browser — not even to \`127.0.0.1\`, which the original reaches for under
  \`file://\`. The mock matches on the URL's *pathname*, so those are answered locally too.
- No real card number, PAN, PAR, userId, cardApplyNo, ASP id, access key, secret, password,
  project name, portal URL or internal address appears anywhere in this folder. The build fails
  if any does.

## Sign in

**\`demo\` / \`demo\`** — or any username and password you like. Nothing is checked against a real
account, and nothing is stored outside this browser.

## What is in it

Two invented affiliates — **Northwind Foods** and **Contoso Retail** — each with two WebView
versions, five invented portal projects, and all ten modules. Card numbers open \`9999\` and are
deliberately made to fail the Luhn check, so none of them can be mistaken for a real PAN.

The console arrives pre-seeded with about a fortnight of history: 14 users across both
affiliates, a mix of physical, virtual and card-less records, and three recorded failures, so
Records, History, the filters and the CSV export all have something to show.

## The tour

The sign-in page carries a clip of the console, served from \`media/demo-api-console.mp4\`. The
build copies it in from \`video/Demo API CONSOLE.mp4\`.

**It is not covered by the leak scan.** The scan reads text; a clip is a picture of a screen, and
anything shown in it — a host, a project name, an access key, a card number — passes through
untouched. Review it before deploying:

\`\`\`
npm run check:video          # pulls frames out for review (needs ffmpeg)
\`\`\`

## The demo badge

Top right on every page. Click it for:

| Control | What it does |
|---|---|
| **Reset demo data** | Back to the seeded ledger — discards users, runs and cards consumed in this session |
| **Start empty** | No users, no history, no records, every card back in stock — for a live run-through |
| **Failure scenarios ON/OFF** | Turns the two scripted failures on or off |
| **About this demo** | What this is, in a sentence |

From the browser console: \`window.KonaDemo.reset()\`, \`.startEmpty()\`, \`.setFailures(false)\`,
\`.state()\`, \`.routes()\`.

## Scripted failures

Deterministic, so a demo can be rehearsed.

1. The **first Card Registration** of a page load meets a card the portal still lists as ACTIVE
   but that is already mapped: \`003_027 User is already mapped to card error.\` The send then
   takes the next free card and succeeds, and reports the swap — exactly as the real server does.
2. The **first Bank Account Inquiry** after an ARS registration comes back \`000_000\` with every
   \`bankAcc*\` field null, and fills in on the retry after the settle pause.

Three more are real input validation and stay on: \`000_015\` for a \`bankCode\` that is not three
characters, \`001_008\` for terms-and-conditions ids the affiliate does not own, and \`003_029\` for
a \`cardApplyNo\` that was never issued.

## State

Kept in \`localStorage\` under one key, \`konaDemoMock.v1\`. Created users, cards consumed, history
and records survive a reload. If storage is blocked the mock falls back to memory and keeps
working for the session.

## Deploy

**Vercel** — point the project root at this folder. No build command, no environment variables,
no install step. \`vercel.json\` is already here.

\`\`\`
vercel deploy --prod ./demo
\`\`\`

**Netlify** — publish directory \`demo\`, no build command.
**GitHub Pages** — serve the folder as-is; \`.nojekyll\` is included.
**Locally** — \`npm run serve:demo\` (http://127.0.0.1:3000), or just open \`demo/login.html\`: it
works from \`file://\` too, though the clip seeks better over http.

## Regenerate

\`\`\`
npm run build:demo          # or: node demo-build/build.js
\`\`\`

The generator rebuilds this folder from scratch every time, re-applies the sanitiser, and runs
the data-leak scan. **Edit \`demo-build/\`, never \`demo/\`** — anything written here is overwritten
on the next run.
`;

/* ------------------------------------------------------------------- main */
function main() {
  console.log("KONA demo build");
  console.log("  source : " + WEB);
  console.log("  output : " + OUT);

  if (!fs.existsSync(WEB)) throw new Error("no web/ folder at " + WEB);
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  let copied = 0, sanitised = 0, injected = 0, skipped = 0;

  walk(WEB).forEach((relative) => {
    if (EXCLUDE.indexOf(relative) !== -1) { skipped += 1; return; }
    const from = path.join(WEB, relative);
    const to = path.join(OUT, relative);
    fs.mkdirSync(path.dirname(to), { recursive: true });

    if (!TEXT_EXT.has(path.extname(relative).toLowerCase())) {
      fs.copyFileSync(from, to);
      copied += 1;
      return;
    }

    let text = fs.readFileSync(from, "utf8");
    const before = text;
    text = sanitise(text);
    if (text !== before) sanitised += 1;

    if (relative.endsWith(".html")) {
      text = injectHead(text);
      injected += 1;
      if (relative === "login.html") {
        const replaced = text.replace(/<figure class="gate__demo">[\s\S]*?<\/figure>/,
          fs.existsSync(VIDEO_SRC) ? TOUR : TOUR_MISSING);
        if (replaced === text) {
          console.warn("  ! login.html: the tour <figure> was not found - check it by hand");
        }
        text = replaced;
      }
    }

    fs.writeFileSync(to, text, "utf8");
    copied += 1;
  });

  console.log("  copied " + copied + " file(s), sanitised " + sanitised + ", injected into "
    + injected + " page(s), skipped " + skipped);

  /* the mock layer */
  const mockOut = path.join(OUT, "mock");
  fs.mkdirSync(mockOut, { recursive: true });
  walk(MOCK_SRC).forEach((relative) => {
    const to = path.join(mockOut, relative);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(MOCK_SRC, relative), to);
  });
  console.log("  mock layer: " + walk(MOCK_SRC).length + " file(s)");

  /* the tour clip */
  const unscannable = [];
  if (fs.existsSync(VIDEO_SRC)) {
    const to = path.join(OUT, VIDEO_AS);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(VIDEO_SRC, to);
    const megabytes = (fs.statSync(to).size / 1048576).toFixed(1);
    console.log("  tour clip: " + VIDEO_AS + " (" + megabytes + " MB)");
    unscannable.push(VIDEO_AS + "  (" + megabytes + " MB, from video/Demo API CONSOLE.mp4)");
  } else {
    console.warn("  ! no tour clip at " + VIDEO_SRC + " - the sign-in page will say so");
  }

  fs.writeFileSync(path.join(OUT, "vercel.json"), vercelJson(), "utf8");
  fs.writeFileSync(path.join(OUT, "README.md"), README, "utf8");
  fs.writeFileSync(path.join(OUT, ".nojekyll"), "", "utf8");
  fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nDisallow: /\n", "utf8");

  console.log("\n  scanning " + OUT + " for real data…");
  const findings = scan();
  if (findings.length) {
    console.error("\n  LEAK SCAN FAILED - " + findings.length + " finding(s):\n");
    findings.slice(0, 60).forEach((hit) => {
      console.error("    " + hit.file + ":" + hit.line + "  " + hit.what + "   (" + hit.why + ")");
    });
    if (findings.length > 60) console.error("    … and " + (findings.length - 60) + " more");
    console.error("\n  demo/ was written but MUST NOT be published. Fix the sanitiser in "
      + "demo-build/build.js or the data in demo-build/mock/mock-api.js, then run again.");
    process.exit(1);
  }
  console.log("  leak scan clean  (text files).");

  /* A video cannot be grepped. Saying the scan is clean without saying what it
     could not read would make the gate look stronger than it is. */
  if (unscannable.length) {
    console.log("");
    console.log("  ----------------------------------------------------------------");
    console.log("  NOT SCANNED - review by eye before deploying:");
    unscannable.forEach((entry) => console.log("    " + entry));
    console.log("");
    console.log("  The leak scan reads text only. Anything shown on screen in a clip");
    console.log("  - a host, a project name, an access key, a card number - passes");
    console.log("  through it untouched. Check the frames with:");
    console.log("    npm run check:video");
    console.log("  ----------------------------------------------------------------");
  }

  console.log("");
  console.log("  done. Serve it with:  npm run serve:demo");
}

main();
