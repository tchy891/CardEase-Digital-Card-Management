/* Topic-graph integrity for KonaRelay.

   Checks the things a rebuild gets wrong quietly: an answer that throws, a "You might ask next"
   pointing at an id that does not exist, a duplicate id, a starter chip that is not a topic.
   Routing and phrasing are agent_test.js's job; this one only asks whether the knowledge base
   is sound. */
const fs = require("fs");
const path = require("path");
const ROOT = process.env.KONA_SRC || path.join(__dirname, "..", "src");
const src = fs.readFileSync(path.join(ROOT, "web/assistant.js"), "utf8");

function slice(from, to) {
  const a = src.indexOf(from), b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error("cannot slice " + JSON.stringify(from));
  return src.slice(a, b);
}

const STUBS = `
const PUBLIC = false;
const state = { projectNames: ["Revamped-P1-P2-BK"] };
function esc(v){ return String(v == null ? "" : v); }
function code(v){ return "<code>" + esc(v) + "</code>"; }
function codeShort(v){ return code(v); }
function shorten(v){ return String(v); }
function safeAsync(){ return Promise.resolve(null); }
function safe(name, fallback){
  if (name === "targets") return [{key:"BURGER_KING",label:"Burger King",versions:["V1","V2"]}];
  if (name === "features") return [{key:"user_registration",label:"User Registration",inChain:true},
                                   {key:"apply_card",label:"Apply Card",inChain:true}];
  if (name === "target") return {target:"BURGER_KING", version:"V1", label:"Burger King"};
  if (name === "session") return {userId:"50001169727", cardApplyNo:"CA20261116135151600472"};
  if (name === "project") return {projectName:"Revamped-P1-P2-BK", aspId:"000187000000000", services:["a"]};
  return fallback;
}
function featureLabel(k){ const f=(safe("features",[])||[]).find(x=>x.key===k); return f?f.label:k; }
function affiliateLabel(k){ return k; }
function table(){ return "<table></table>"; }
/* the live answers write to the reasoning trace; a no-op stands in for it here */
let trace = { step(){}, done(){} };
function traceStep(){} function traceDone(){} function think(){ return trace; }
const runFlowAction=0, aspAction=0, keyAction=0, servicesAction=0, freeCardsAction=0,
      deadCardsAction=0, listProjectsAction=0, listUsersAction=0, countsAction=0, listRunsAction=0;
`;

const api = new Function([
  STUBS,
  slice("const PUBLIC_TOPICS = [", "const PUBLIC_STARTERS"),
  slice("const PUBLIC_STARTERS", "\n\n/*"),
  slice("const TOPICS = [", "const ACTIONS = ["),
  slice("const ACTIONS = [", "const KNOWLEDGE ="),
  "return { TOPICS, ACTIONS, PUBLIC_TOPICS, PUBLIC_STARTERS };",
].join("\n"))();

const PAGES = ["flow", "runall", "records", "history", "settings", "howitworks"];

(async () => {
  let bad = 0;
  const report = (ok, line) => { if (!ok) bad += 1; console.log("  " + (ok ? "ok  " : "FAIL") + " " + line); };

  for (const [label, topics, starters] of [
    ["console", api.TOPICS.concat(api.ACTIONS), null],
    ["sign-in page", api.PUBLIC_TOPICS, api.PUBLIC_STARTERS],
  ]) {
    console.log("\n" + label);
    const ids = topics.map((t) => t.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    report(dupes.length === 0, topics.length + " topics, duplicate ids: " + (dupes.join(", ") || "none"));

    const broken = [];
    topics.forEach((t) => (t.next || []).forEach((n) => { if (!ids.includes(n)) broken.push(t.id + " -> " + n); }));
    report(broken.length === 0, "follow-up links resolve" + (broken.length ? ": " + broken.join(", ") : ""));

    const badGo = topics.filter((t) => t.go && !PAGES.includes(t.go.page)).map((t) => t.id);
    report(badGo.length === 0, "page jumps valid" + (badGo.length ? ": " + badGo.join(", ") : ""));

    if (starters) {
      const missing = starters.filter((s) => !ids.includes(s));
      report(missing.length === 0, "starter chips exist" + (missing.length ? ": " + missing.join(", ") : ""));
    }

    let thin = [], threw = [];
    for (const t of topics) {
      if (!t.a) continue;                      // actions do, they do not explain
      try {
        const html = await Promise.resolve(t.a());
        if (typeof html !== "string" || html.length < 40) thin.push(t.id);
      } catch (error) { threw.push(t.id + " (" + error.message + ")"); }
    }
    report(threw.length === 0, "every answer renders" + (threw.length ? ": " + threw.join(", ") : ""));
    report(thin.length === 0, "no answer is a stub" + (thin.length ? ": " + thin.join(", ") : ""));

    const lonely = topics.filter((t) => t.a && (!t.next || t.next.length < 2)).map((t) => t.id);
    report(lonely.length === 0, "every answer offers follow-ups" + (lonely.length ? ": " + lonely.join(", ") : ""));
  }

  console.log("\nfailures: " + bad);
  process.exitCode = bad ? 1 : 0;
})();
