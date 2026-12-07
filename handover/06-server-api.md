# 06 — Server API

`server.py`, a `ThreadingHTTPServer` on `127.0.0.1:8770` by default
(`--port`, `--host`, `--no-browser`).

## The gate

Every endpoint **except four** requires a live session. The check sits in the request
dispatcher, not in each handler, so a new endpoint is protected by default — forgetting a guard
cannot quietly expose the next thing.

```
PUBLIC_ROUTES = {"/api/auth/signup", "/api/auth/login", "/api/auth/logout", "/api/auth/me"}
```

The token arrives as `X-Kona-Session` (or a `konaSession` cookie). Without it:
`401 {"error": "Sign in to use this.", "signedOut": true}` — and the client redirects to the
gate on seeing `signedOut`.

Static files are served without a session: the pages hold no data.

## Auth

| Endpoint | In | Out |
|---|---|---|
| `POST /api/auth/signup` | `username`, `password`, `display?` | `{ok, user, token, first}` |
| `POST /api/auth/login` | `username`, `password` | `{ok, user, token}` |
| `POST /api/auth/logout` | `token` | `{ok}` |
| `POST /api/auth/me` | `token` | `{ok, user, signedIn, hasAccounts}` |

- PBKDF2-HMAC-SHA256, 240,000 rounds, 16-byte salt per user. Password never stored.
- Wrong password and unknown user return the **same message** and do the same work, so the page
  cannot be used to discover who has an account.
- First account created becomes `owner`; the rest are `member`.
- Sessions: `secrets.token_urlsafe(32)`, server-side, 12 hours, lost on restart.
- `auth/me` tells a stranger only whether *any* account exists.

## Everything else

| Endpoint | Purpose | Notable |
|---|---|---|
| `GET\|POST /api/bootstrap` | Targets, versions, features, defaults | **Contains the access keys.** Per feature: `label`, `method`, `randomize`, `runAllDefault`, `parent`, `role`, `tooltip` |
| `POST /api/body` | Resolved body for feature+target+version | Also `path`, `method`, `randomize`, `options`, `cardSource`, `autoFetchCard` |
| `POST /api/randomize` | Regenerate fields in a body | Uses `random_specs(feature)` |
| `POST /api/preview` | Headers + cURL without sending | |
| `POST /api/send` | **The one that calls KONA** | Placeholder guard, randomise, card fetch, `003_027` retry, history write |
| `POST /api/save-body` | Persist a body as override or shared default | |
| `POST /api/save-connection` | Persist baseUrl / aspId / key / path | |
| `GET /api/config` · `POST /api/config/save` · `POST /api/config/reload` | Raw config editing | Reload re-reads the file, **not** the code |
| `POST /api/ping` | TCP reach check on the API host | |
| `POST /api/history` | Recent sends: time, feature, affiliate, version, project, status, ms | |
| `GET /api/history/<file>` | One full record | Basename-guarded |
| `POST /api/records` | The user/card ledger built from history | `{rows, summary}` |
| `POST /api/session-seed` | Last user and artefacts for a target | Anchors on the newest `role == user_registration` |
| `POST /api/portal-projects` | That affiliate's portal projects | ASP-filtered; cached 10 min |
| `POST /api/project-lookup` | Load one project | **Refuses a project from another ASP** |
| `POST /api/card-stock` | Per-service card counts | `detail: true` adds sample card numbers |
| `POST /api/card-source` | Fetch one unused ACTIVE card | Respects `exclude` and `serviceId` |

## `/api/send` in detail

```json
{ "feature": "...", "target": "...", "version": "...",
  "baseUrl": "...", "path": "...", "method": "POST",
  "aspId": "...", "accessKey": "...", "timeZone": "KST", "timeout": 60,
  "extraHeaders": "", "useProxy": false, "projectName": "",
  "body": { }, "randomizeBeforeSend": true, "saveHistory": true }
```

Returns `status`, `ok`, `elapsedMs`, `responseBody`, `responseHeaders`, `sentBody`,
`sentHeaders`, `curl`, `captured`, `generated`, `cardAttempts`, `historyFile`, `reason`, `url`.

Headers built per send (`core/api_client.py`): `X-KM-User-AspId`, `X-KM-Access-Key`,
`X-KM-Correlation-Id` (timestamp + random), `X-KM-Tran-Time`, `X-KM-Time-Zone`, `Content-Type`.

## CORS

Only exact origins from `server.allowedOrigins`, plus localhost always. Allowed headers include
`X-Kona-Session`. `Access-Control-Allow-Private-Network: true` is emitted when the preflight
asks, which is what lets an HTTPS page call `http://127.0.0.1` in Chrome and Edge.

## Error shape

`{"error": "..."}` with 400 for bad input, 401 for no session, 404 unknown endpoint, 500 with a
short traceback. Everything JSON; nothing ever returns HTML.
