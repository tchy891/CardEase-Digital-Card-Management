# 08 — KonaRelay, the built-in agent

`web/assistant.js` + `web/assistant.css`. Named for what the console does: hand the value from
each call to the next.

**It is an agent, not a language model.** It works out which action you mean, pulls the details
out of your sentence, asks only for what is missing, and then does it through the same code the
buttons use. What it never does is invent: every explanation is written in the source, every
number comes from the portal, history or records. A tool that reports on test data must not
improvise an access key or a card count.

## Two knowledge sets

```js
const PUBLIC = document.body.dataset.relay === "public";   // login.html sets this
const KNOWLEDGE = PUBLIC ? PUBLIC_TOPICS : TOPICS;
const DOINGS    = PUBLIC ? []            : ACTIONS;
```

- **Console:** 31 topics + 10 actions.
- **Sign-in page:** 6 written answers, **no actions at all**, no bridge. They name no project, no
  ASP, no key, no host and no count, and link only to each other.

## Topics

```js
{ id, chip, q, tags: [], a: () => "html", next: ["id", …], go?: {label, page} }
```

`a()` may be async and may read live data through the bridge (`my-state`, `last-run`,
`my-numbers`). `next` is what fills the **You might ask next** chips.

## Actions

| id | Chip | Slots |
|---|---|---|
| `act-run` | Run a flow for me | affiliate, version, project, modules, physical |
| `act-asp` | Find the ASP ID | affiliate, project |
| `act-key` | Access key for this project | affiliate, project |
| `act-services` | Service IDs | affiliate, project |
| `act-cards` | Active / free cards | affiliate, version, project |
| `act-dead-cards` | Used / terminated cards | affiliate, version, project |
| `act-projects` | List the projects | affiliate |
| `act-users` | List the users I created | — |
| `act-counts` | Give me the counts | — |
| `act-runs` | List my recent runs | — |

The five project questions share one lookup — a second question about the same project reuses
what is loaded. Chips never offer themselves; the chain runs ASP → key → services → free cards →
run, with used/terminated hanging off services and cards.

Only `act-run` has a `confirm`, because it is the only one that changes anything. It names
exactly what will happen before sending.

## Slots

```js
SLOTS = { affiliate, version, project, modules, physical }
```

Each knows how to offer itself and how to be skipped. `project` is hidden from an action that
sets `preset: {needProject: true}`'s escape hatch; `physical` is skipped unless Apply Card is in
the run; `affiliate: "ALL"` and `version: "BOTH"` expand into a matrix of runs via `runPairs()`.

## Understanding a sentence

1. **`extract(text)`** pulls out version (`V1`, `V2`, `BOTH`), affiliate (label, key, `bk`, or
   `ALL`), project (any known name), modules and card type.
   - Module names are matched **longest label first**, so `Without CI- Auto Recharge` is one
     variant rather than `Without CI` plus `Auto Recharge`.
   - `MODULE_PHRASES` maps how people actually speak: "register user", "apply a card", "map the
     card", "bank registration", "pg info".
2. **`match(text)`** scores every topic and action on word overlap, then applies `HINTS` — small
   nudges for phrasings that word overlap gets wrong.
3. **`confident(hit)`** decides answer vs offer: `base >= 4`, or the matched words cover the
   **whole** question. `base` excludes the ranking nudges on purpose.

Two rules that took real cases to get right:

- Naming a module is an instruction **only if the sentence is not asking about one** — `ASKING`
  catches "why is bank inquiry empty".
- "How do I…" subtracts from actions, so a how-to gets explained, not executed.

## When it does not know

| Case | Reply |
|---|---|
| Something close | *"I am not sure I follow. Did you mean one of these?"* + nearest two or three |
| A module named, no verb | *"I know Bank Account Registration, but not what you want with it."* |
| Nothing | *"I do not know that one. I only cover this console — its modules, its data and its errors."* |

## The reasoning trace

A collapsible **Thinking** block above each answer that fills as the work happens and folds to
*"Thought for 0.6s · 5 steps"*. It shows what actually happened: the intent matched and its
score, the entities pulled out, which slots were missing, every endpoint called. 28 trace points.
It is a log, not a performance.

## The mascot

A card that stands up: rounded card body, dark visor with two lit eyes, gold EMV chip, magnetic
stripe, two arms, two legs with lit soles, an antenna. Every colour is a CSS variable written as
a **style property** (SVG presentation attributes do not read `var()`), so it follows the theme
and any custom accent. Only the chip stays gold.

| Behaviour | |
|---|---|
| Idle | Floats, shadow breathes, blinks, soles glow |
| Hover | Waves both arms |
| Thinking | Antenna pulses fast, eyes narrow to a scan |
| Idle on the sign-in page | After 9 s it lights thrusters and loops out and back. Any key or mouse lands it |
| Dragging | Anywhere; the spot is remembered, separately per page |
| Panel open | Steps out to the panel's **bottom-right** corner; back to its parked spot on close |

`FACE` — the head alone — is the round avatar in the header and beside every reply. Your own
messages carry the first letter of the name you signed in under.

## The panel

Fixed size, moving position: 560px tall (820 expanded), or as much as the window allows. Sitting
above the mascot is a preference — when there is no room it slides down and overlaps rather than
shrinking. Always measured from the mascot's **parked** spot, never its current one, or opening
would chase it across the screen.

## Globals

`window.KonaRelay = { open, close, ask, tease }` — `window.KonaChip` is kept as an alias.
