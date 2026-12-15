# KONA WebView API Console — demo build

A standalone, fully static copy of the KONA WebView QA console. Every `/api/` call it makes is
answered **inside the page** by a mock layer, from synthetic data.

- No server, no serverless function, no tunnel.
- No request leaves the browser — not even to `127.0.0.1`, which the original reaches for under
  `file://`. The mock matches on the URL's *pathname*, so those are answered locally too.
- No real card number, PAN, PAR, userId, cardApplyNo, ASP id, access key, secret, password,
  project name, portal URL or internal address appears anywhere in this folder. The build fails
  if any does.

## Sign in

**`demo` / `demo`** — or any username and password you like. Nothing is checked against a real
account, and nothing is stored outside this browser.

## What is in it

Two invented affiliates — **Northwind Foods** and **Contoso Retail** — each with two WebView
versions, five invented portal projects, and all ten modules. Card numbers open `9999` and are
deliberately made to fail the Luhn check, so none of them can be mistaken for a real PAN.

The console arrives pre-seeded with about a fortnight of history: 14 users across both
affiliates, a mix of physical, virtual and card-less records, and three recorded failures, so
Records, History, the filters and the CSV export all have something to show.

## The tour

The sign-in page carries a clip of the console, served from `media/demo-api-console.mp4`. The
build copies it in from `video/Demo API CONSOLE.mp4`.

**It is not covered by the leak scan.** The scan reads text; a clip is a picture of a screen, and
anything shown in it — a host, a project name, an access key, a card number — passes through
untouched. Review it before deploying:

```
npm run check:video          # pulls frames out for review (needs ffmpeg)
```

## The demo badge

Top right on every page. Click it for:

| Control | What it does |
|---|---|
| **Reset demo data** | Back to the seeded ledger — discards users, runs and cards consumed in this session |
| **Start empty** | No users, no history, no records, every card back in stock — for a live run-through |
| **Failure scenarios ON/OFF** | Turns the two scripted failures on or off |
| **About this demo** | What this is, in a sentence |

From the browser console: `window.KonaDemo.reset()`, `.startEmpty()`, `.setFailures(false)`,
`.state()`, `.routes()`.

## Scripted failures

Deterministic, so a demo can be rehearsed.

1. The **first Card Registration** of a page load meets a card the portal still lists as ACTIVE
   but that is already mapped: `003_027 User is already mapped to card error.` The send then
   takes the next free card and succeeds, and reports the swap — exactly as the real server does.
2. The **first Bank Account Inquiry** after an ARS registration comes back `000_000` with every
   `bankAcc*` field null, and fills in on the retry after the settle pause.

Three more are real input validation and stay on: `000_015` for a `bankCode` that is not three
characters, `001_008` for terms-and-conditions ids the affiliate does not own, and `003_029` for
a `cardApplyNo` that was never issued.

## State

Kept in `localStorage` under one key, `konaDemoMock.v1`. Created users, cards consumed, history
and records survive a reload. If storage is blocked the mock falls back to memory and keeps
working for the session.

## Deploy

**Vercel** — point the project root at this folder. No build command, no environment variables,
no install step. `vercel.json` is already here.

```
vercel deploy --prod ./demo
```

**Netlify** — publish directory `demo`, no build command.
**GitHub Pages** — serve the folder as-is; `.nojekyll` is included.
**Locally** — `npm run serve:demo` (http://127.0.0.1:3000), or just open `demo/login.html`: it
works from `file://` too, though the clip seeks better over http.

## Regenerate

```
npm run build:demo          # or: node demo-build/build.js
```

The generator rebuilds this folder from scratch every time, re-applies the sanitiser, and runs
the data-leak scan. **Edit `demo-build/`, never `demo/`** — anything written here is overwritten
on the next run.
