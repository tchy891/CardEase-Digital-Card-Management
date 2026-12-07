# 12 — Rebuild prompt

Hand this to an AI agent working in an empty folder, with this bundle available to it.

---

## The prompt

> You are rebuilding the **KONA WebView API Console**. Everything you need is in this folder.
> Read `00-START-HERE.md`, then `01-overview.md`, `02-architecture.md` and
> `04-business-rules.md` before writing anything. `src/` is the reference implementation —
> consult it whenever a document is ambiguous.
>
> **Hard constraints, which are the point of the project:**
>
> 1. **No dependencies.** Python standard library and plain browser JavaScript only. No pip
>    install, no npm, no framework, no build step. If you want a library, you have misread the
>    brief.
> 2. **Credentials never reach the browser.** The UI posts to the local server; the server adds
>    the keys and calls KONA.
> 3. **Config drives everything.** Endpoints, bodies, per-affiliate overrides and random rules
>    live in `config.json`, never in code.
> 4. **The server enforces auth**, in the dispatcher, so a new endpoint is protected by default.
> 5. **Never invent data.** The assistant says "I do not know" rather than guess.
>
> Build in this order, checking each stage before moving on:
>
> | Stage | Build | Read | Done when |
> |---|---|---|---|
> | 1 | `config.json` from `config.example.json` | `05-config-schema.md` | `audit.py` passes |
> | 2 | `core/` — config_store, randomizer, api_client | `03-file-map.md` | A body resolves per target with the right `tcIdList` |
> | 3 | `server.py` — send, body, bootstrap, history | `06-server-api.md` | A module sends and writes history |
> | 4 | `web/` shell — index.html, styles.css, app.js | `07-frontend.md` | A module page renders and sends |
> | 5 | Session chaining, Records, History | `04-business-rules.md` §6 | Six modules chain end to end |
> | 6 | `core/card_source.py` + portal endpoints | `04-business-rules.md` §7-8 | Card Registration pulls a real card |
> | 7 | Run All, variants, roles, Run-All defaults | `04-business-rules.md` §2-3 | Partial runs behave per the rules |
> | 8 | `core/auth.py`, `login.html`, the gate | `06-server-api.md` | `/api/bootstrap` is 401 without a token |
> | 9 | `assistant.js` — KonaRelay | `08-konarelay.md` | `agent_test.js`, `topics_test.js`, `dom_smoke.js` pass |
> | 10 | Appearance, How It Works, MP4 export | `07-frontend.md` | `contrast.js` reports 0 below AA |
>
> Before you consider any stage finished, read `09-gotchas.md` for that area. Those are
> mistakes already made once; repeating them is avoidable.
>
> Follow `11-decisions-log.md` for wording, placement and behaviour that the code alone does not
> explain. Those were explicit instructions from the person who commissioned this, not
> preferences you may revisit.
>
> When you are done, run everything in `tests/` and compare against the table in
> `10-verification.md`. Report any number that differs and why.

---

## If you want a clean-room rebuild

Withhold `src/` and give only the documents. Expect a functionally equivalent console with
different internal naming and layout. The business rules, endpoints and config schema will match
because they are specified; the 300 KB of UI code will not be identical.

## What an agent will most likely get wrong

Watch for these in review — each one was learned the hard way here:

1. Scoping projects or services by **name** instead of by the 6-digit ASP code.
2. Treating portal **ACTIVE as free**, so `003_027` returns.
3. Listing `ci` in `randomize` for the Without CI variants, which re-adds the field.
4. Making `tcIdList` strings everywhere, losing the numeric variant.
5. Routing `/web-view/api/v2/...` for V2. There is no v2 path.
6. Letting Records key on the literal `user_registration` instead of `feature_role()`.
7. Giving the assistant a second execution path instead of calling the same `runAll()`.
8. Checking JavaScript with a parser only — `node --check` cannot catch an undeclared variable
   in strict mode.
