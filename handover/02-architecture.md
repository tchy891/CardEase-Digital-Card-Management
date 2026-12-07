# 02 — Architecture

## The shape of it

```
  your browser                your machine                        KONA's network
  ────────────                ────────────                        ──────────────
  login.html  ──┐
  index.html  ──┼── JSON ──▶  server.py (ThreadingHTTPServer)
  web/*.js    ──┘  over       ├─ holds the access keys            ┌─▶ WebView API
                   HTTP       ├─ builds every request  ───────────┤   10.30.210.153:15890
                              ├─ signs in to the portal ──────────┘
                              │                                   └─▶ QA portal
                              ├─ writes history/*.json                dev-qa.konapay.net:10444
                              └─ reads config.json, users.json
```

**The browser never holds an access key.** It posts what you typed to the local server; the
server adds the credentials and calls KONA. This is the single most important structural
decision — it is why the UI can be served from anywhere while the secrets stay on one machine.

## Why there are no dependencies

Everything is Python's standard library (`http.server`, `urllib`, `hashlib`, `json`, `ssl`) and
plain browser JavaScript. No pip install, no npm, no bundler, no framework.

That was a hard requirement: the tool has to run on a QA machine behind a corporate proxy where
installing packages is awkward. It also means a rebuild cannot "just add a library" — if you
reach for one, you have changed the project.

## Request path, end to end

A send from the UI:

1. `app.js` collects the form or raw JSON, substitutes `{{placeholders}}` from the session.
2. `POST /api/send` with body, target, version, path, and the headers to use.
3. `server.py` → `api_send`:
   - refuses if any `{{...}}` is still unresolved (`find_placeholders`)
   - regenerates the randomised fields (`core/randomizer.py`)
   - for Card Registration, fetches an unused ACTIVE card from the portal
   - builds headers (`core/api_client.py`): `X-KM-User-AspId`, `X-KM-Access-Key`,
     `X-KM-Correlation-Id`, `X-KM-Tran-Time`, `X-KM-Time-Zone`
   - sends it, times it, retries on `003_027` with the next free card
   - writes `history/<timestamp>_<feature>_<target>_<version>.json`
4. Response returns with `captured` — the values pulled out by `defaults.captureKeys`.
5. `app.js` merges those into the session for this target and repaints.

## State, and where it lives

| State | Where | Lifetime |
|---|---|---|
| Config, bodies, credentials | `config.json` on disk | Permanent, edited in Settings |
| Run history | `history/*.json`, one per send | Permanent; Records is derived from it |
| Spent card numbers | `used_cards.json` + history | Permanent |
| Accounts | `users.json` (salted hashes) | Permanent |
| Login sessions | In memory in `server.py` | 12 hours, lost on restart |
| Captured values | `localStorage.konaSessions`, keyed `TARGET\|VERSION` | Until cleared |
| Loaded portal project | `localStorage.konaProjects` | One sign-in |
| Theme, appearance, mascot spot | `localStorage` | Permanent per browser |

**Server restart ends every login session.** It does not touch history or config.

## Pages

| URL | What |
|---|---|
| `login.html` | The gate. Sign in or create an account. KonaRelay in public mode |
| `index.html` | The console: module pages, Run All, How It Works, Records, History, Settings |

`index.html` is one document; "pages" are sections shown and hidden by `showPage()`.

## The one thing that cannot be hosted

The WebView API is at `10.30.210.153` — an RFC1918 private address that exists only inside
KONA's network. No cloud platform can reach it, ever. Static hosting of `web/` works, but the
page still needs `server.py` running on a machine inside that network. See `09-gotchas.md`.
