/* Exercise Chip's intent matching, entity extraction and slot plan without a browser,
   against the real TOPICS and ACTIONS from assistant.js. */
const fs = require("fs");
/* Resolve the source tree: the bundle's src/ by default, or KONA_SRC if you point it
   at a live checkout. Run from anywhere. */
const path = require("path");
const ROOT = process.env.KONA_SRC || path.join(__dirname, "..", "src");
const F = (rel) => path.join(ROOT, rel);
const src = fs.readFileSync(F("web/assistant.js"), "utf8");

function slice(from, to) {
  const a = src.indexOf(from), b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error("cannot slice " + from);
  return src.slice(a, b);
}

const STUBS = `
const state = { projectNames: ['Revamped-P1-P2-BK', 'P1-P2-Tim Hortons-V1', 'Revamped-P1 to P2-iKuka'] };
function esc(v){ return String(v == null ? '' : v); }
function code(v){ return '<code>' + v + '</code>'; }
function safeAsync(){ return Promise.resolve(null); }
function safe(name, fallback){
  if (name === 'targets') return [{key:'BURGER_KING',label:'Burger King',versions:['V1','V2']},
                                  {key:'IKUKA',label:'iKuka',versions:['V1','V2']}];
  if (name === 'features') return [
    {key:'user_registration',label:'User Registration',inChain:true},
    {key:'user_registration_without_ci',label:'Without CI',parent:'user_registration',inChain:false},
    {key:'user_registration_without_ci_auto_recharge',label:'Without CI- Auto Recharge',parent:'user_registration',inChain:false},
    {key:'bank_account_registration',label:'Bank Account Registration',inChain:true},
    {key:'auto_recharge_bank_registration',label:'Auto Recharge',parent:'bank_account_registration',inChain:false},
    {key:'auto_recharge_bank_registration_change_account',label:'Auto Recharge- Change Account',parent:'bank_account_registration',inChain:false},
    {key:'bank_account_inquiry',label:'Bank Account Inquiry',inChain:true},
    {key:'pg_info_inquiry',label:'PG Info Inquiry',inChain:true},
    {key:'apply_card',label:'Apply Card',inChain:true},
    {key:'card_registration',label:'Card Registration',inChain:true}];
  if (name === 'target') return {target:'BURGER_KING', version:'V1', label:'Burger King'};
  return fallback;
}
function featureLabel(k){ const f=(safe('features',[])||[]).find(x=>x.key===k); return f?f.label:k; }
function affiliateLabel(k){ const t=(safe('targets',[])||[]).find(x=>x.key===k); return t?t.label:k; }
const runFlowAction=()=>{}, aspAction=()=>{}, keyAction=()=>{}, servicesAction=()=>{},
      freeCardsAction=()=>{}, deadCardsAction=()=>{}, listProjectsAction=()=>{},
      listUsersAction=()=>{}, countsAction=()=>{}, listRunsAction=()=>{};
`;

const parts = [
  STUBS,
  slice("const TOPICS = [", "const ACTIONS = ["),
  slice("const ACTIONS = [", "const KNOWLEDGE ="),
  "const KNOWLEDGE = TOPICS, DOINGS = ACTIONS;",
  "const BY_ID = {}; TOPICS.concat(ACTIONS).forEach(t => { BY_ID[t.id] = t; });",
  slice("const SLOTS = {", "let pending = null;"),
  slice("function moduleSummary(", "function startAction("),
  slice("const STOP = [", "const HINTS = ["),
  slice("const HINTS = [", "/* ------------------------------------------------------------- the panel */"),
  "return { ACTIONS, TOPICS, SLOTS, match, extract, moduleSummary, seedFromConsole, runPairs };",
];

const api = new Function(parts.join("\n"))();

console.log("topics :", api.TOPICS.length, "| actions:", api.ACTIONS.length);
console.log("slots  :", Object.keys(api.SLOTS).join(", "));
console.log();

const asks = [
  ["run all modules for burger king v2", "act-run"],
  ["run the flow", "act-run"],
  ["please execute the chain on ikuka", "act-run"],
  ["apply card and card registration for ikuka v1", "act-run"],
  ["how many active cards are left", "act-cards"],
  ["how many cards does Revamped-P1-P2-BK have", "act-cards"],
  ["list the projects for ikuka", "act-projects"],
  ["show me the service ids", "act-services"],
  ["list my users", "act-users"],
  ["how many users have I created", "act-users"],
  ["what did I run recently", "act-runs"],
  ["give me the counts", "act-counts"],
  ["what is tcidlist", "tcidlist"],
  ["error 003_027", "error-003-027"],
  ["why is bank inquiry empty", "settle"],
  ["are you an ai", "what-are-you"],
  ["banana bread", null],
  ["register a user for Revamped-P1-P2-BK on burger king v2", "act-run"],
  ["register user for ikuka v1", "act-run"],
  ["apply a card for P1-P2-Tim Hortons-V1", "act-run"],
  ["register the bank account on burger king v1", "act-run"],
  ["run the whole chain for all affiliates on both versions", "act-run"],
  ["without ci registration for burger king v2", "act-run"],
  ["how do i run the flow", "run-all"],
  ["find the asp id", "act-asp"],
  ["what is the asp id for Revamped-P1-P2-BK", "act-asp"],
  ["access key for this project", "act-key"],
  ["show me the service ids", "act-services"],
  ["which cards are used or terminated", "act-dead-cards"],
  ["active cards left", "act-cards"],
];

let wrong = 0;
asks.forEach(([text, want]) => {
  const hits = api.match(text);
  const top = hits[0];
  const got = top && top.score >= 2 ? top.topic.id : null;
  const ok = got === want;
  if (!ok) wrong += 1;
  console.log(" ", (ok ? "ok  " : "MISS"), JSON.stringify(text).padEnd(48),
    "-> " + (got || "no match") + (ok ? "" : "   (wanted " + want + ")"));
});
console.log("\nrouting:", asks.length - wrong + "/" + asks.length, "correct");

console.log("\nentity extraction:");
[
  "run everything for burger king v2 using Revamped-P1-P2-BK",
  "apply card and card registration on ikuka v1 with a virtual card",
  "how many cards left for P1-P2-Tim Hortons-V1",
].forEach((text) => {
  console.log("  " + JSON.stringify(text));
  console.log("      ", JSON.stringify(api.extract(text)));
});

const action = api.ACTIONS[0];
const missingFor = (values) => action.slots.filter((name) => {
  const slot = api.SLOTS[name];
  if (values[name] !== undefined) return false;
  if (slot.skip && slot.skip(values)) return false;
  return true;
});

console.log("\nslot plan, everything said in one sentence:");
const values = api.seedFromConsole(
  api.extract("run all six for burger king v2 using Revamped-P1-P2-BK physical"));
console.log("   asks   :", missingFor(values).join(", ") || "nothing - straight to confirm");
console.log("   confirm:", action.confirm(values).replace(/<[^>]+>/g, ""));

console.log("\nslot plan, bare 'run the flow' from the Burger King V1 page:");
const bare = api.seedFromConsole(api.extract("run the flow"));
console.log("   asks   :", missingFor(bare).join(", "));
console.log("   (affiliate and version came from the page you are on)");

console.log("\nphysical is skipped when Apply Card is not in the run:",
  api.SLOTS.physical.skip({ modules: ["user_registration"] }));

console.log("\nplain instructions, read end to end:");
[
  "register a user for Revamped-P1-P2-BK on burger king v2",
  "apply a card for ikuka v1 with a virtual card",
  "run user registration for all affiliates on both versions",
  "register the bank account and the card for burger king v1",
  "without ci- auto recharge for burger king v2",
].forEach((text) => {
  const values = api.seedFromConsole(api.extract(text));
  const pairs = api.runPairs(values);
  console.log("  " + JSON.stringify(text));
  console.log("      modules :", (values.modules || []).join(", ") || "(asks)");
  console.log("      project :", values.project || "(asks)");
  console.log("      runs on :", pairs.map((p) => p.label + " " + p.version).join(" | "));
});
