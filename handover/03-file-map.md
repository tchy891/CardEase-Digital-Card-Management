# 03 — File map

Sizes are from the state this bundle was cut from.

## Server

| File | Size | Job |
|---|---|---|
| `server.py` | 48 KB | The whole HTTP layer: 24 endpoints, the auth gate, history writing, Records building, the portal card picker, the `003_027` retry |
| `core/config_store.py` | 4.5 KB | Loads/saves `config.json`; `deep_merge`, `set_by_path`, `find_values`; resolves a body for a target |
| `core/api_client.py` | 3.8 KB | Builds KONA headers, sends the request, renders the equivalent cURL |
| `core/randomizer.py` | 2.3 KB | Generates `ci`, `loginId`, `email`, `mobileNumber` from `randomFields` rules |
| `core/card_source.py` | 20 KB | The QA portal client: login, projects, services, cards, ASP lookup, card picking |
| `core/auth.py` | 5.8 KB | Accounts and sessions: PBKDF2 hashing, token issue and expiry |
| `app.py` | 25 KB | **Legacy.** The original Tkinter desktop UI, superseded by the web console. Kept for reference; not wired to anything |
| `run.bat` | — | `python -X utf8 server.py --port 8770` |

### Key functions in `server.py`

| Function | Why it matters |
|---|---|
| `feature_role()` | What a module *counts as* — see `04-business-rules.md` |
| `build_records()` | Turns the history folder into the Records table |
| `latest_session()` | Seeds a target's session from history after a reload |
| `attempted_physical_cards()` | Every card ever sent, so one is never offered twice |
| `pick_portal_card()` | Chooses an ACTIVE, unused card for the right service |
| `selected_asp()` / `api_portal_projects()` | Affiliate scoping of projects |
| `find_placeholders()` | The guard that refuses a body still holding `{{...}}` |
| `random_specs()` | Global random rules merged with a feature's own |

## Front end

| File | Size | Job |
|---|---|---|
| `web/index.html` | 26 KB | The console shell: sidebar, top bar, all page sections, the no-flash theme script |
| `web/login.html` | 4.8 KB | The gate: two-column layout, bullets, sign-in card |
| `web/app.js` | 93 KB | Everything the console does: form rendering, sending, session chaining, Records, History, Run All, project loading, the `window.KonaConsole` bridge |
| `web/login.js` | 5.3 KB | Sign in / create account, token storage, field clearing |
| `web/assistant.js` | 105 KB | KonaRelay: topics, actions, slot filling, routing, mascot, panel, reasoning trace |
| `web/appearance.js` | 11 KB | Theme menu: presets, derived shades, contrast fitting |
| `web/flowchart.js` | 17 KB | The "How It Works" animated SVG diagram and its director |
| `web/flowvideo.js` | 18 KB | A canvas twin of that diagram, recorded to MP4 |
| `web/styles.css` | 26 KB | Everything structural, plus the two token sets (light/dark) |
| `web/assistant.css` | 18 KB | KonaRelay: mascot, animations, panel, chips, tables, reasoning block |
| `web/appearance.css` | 3.3 KB | The theme menu |
| `web/flowchart.css` | 7.1 KB | The diagram |
| `web/vercel.json` | — | `noindex` headers for a hosted copy of the static files |

### Load order on `index.html`

```
styles.css → appearance.css → flowchart.css → assistant.css
appearance.js   (first: applies saved colours before paint)
flowchart.js
flowvideo.js
app.js
assistant.js    (last: needs window.KonaConsole from app.js)
```

`assistant.js` is loaded on **both** pages; `login.html` sets `data-relay="public"` on `<body>`,
which switches it to the public topic set and removes every action.

## Data files (not in this bundle)

| File | What |
|---|---|
| `config.json` | The whole configuration. `config.example.json` here is the sanitised copy |
| `users.json` | Accounts: username, display, salt, PBKDF2 hash, role |
| `used_cards.json` | Card numbers this tool has sent |
| `history/*.json` | One file per send: full request and response, target, version, project |

All four are git-ignored. `.gitignore` is in `src/`.
