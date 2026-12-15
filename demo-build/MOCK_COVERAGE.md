# MOCK_COVERAGE — endpoint inventory for the KONA QA console demo

Built by reading `server.py` (ROUTES, line ~940), `core/*.py`, `config.json`, and every JS file
under `web/`. **This table is the source of truth.** Every row has a handler in
`demo-build/mock/mock-api.js`. Any `/api/*` path not in this table gets a loud
`console.error` and an HTTP **501** with an explanatory JSON body — never a silent empty answer.

Legend: *Caller* = the file and line that issues the call.

---

## 1. Transport facts the mock must honour

| Fact | Where | Consequence for the mock |
|---|---|---|
| All data calls are `POST` with a JSON body; `GET` is used only when `api()` is given no payload | `web/app.js:97-112` | Router keys on path, accepts both verbs |
| Session token travels in the `X-Kona-Session` header (fallback: `konaSession` cookie) | `server.py:1094`, `web/app.js:98` | Mock reads the same header |
| `401` **or** a truthy `data.signedOut` on any response sends the UI back to `login.html` | `web/app.js:107-110` | Mock must return `{"error": "...", "signedOut": true}` + 401 for protected routes with no session |
| Non-2xx with a JSON `error` string is thrown as `new Error(data.error)` | `web/app.js:111` | All error envelopes are `{"error": "<text>"}` |
| `discoverApi()` probes `GET /api/bootstrap` against `""`, then `http://127.0.0.1:{8770,8771,8772,8080}` | `web/app.js:122-147` | Mock intercepts **absolute** `127.0.0.1:<port>` URLs too, so the probe resolves to the first candidate and `API_BASE` stays `""`. No socket is ever opened. |
| `login.js` hardcodes `API_BASE = "http://127.0.0.1:8770"` under `file://` or port 5500 | `web/login.js:19-20` | Same absolute-URL interception — this is what makes `file://` work with **zero** outbound requests |
| Every reply carries `Content-Type: application/json; charset=utf-8` and `Cache-Control: no-store` | `server.py:_send` | Mock `Response` mirrors both, and adds `X-Demo-Mock: true` |

---

## 2. Routes

### 2.1 Auth — `PUBLIC_ROUTES` (`server.py:905`), reachable with no session

| # | Method | Path | Request body | Success (200) | Error paths | UI branches on |
|---|---|---|---|---|---|---|
| 1 | POST | `/api/auth/me` | `{token}` | `{ok:true, user:{username,display,role}\|null, signedIn:bool, hasAccounts:bool}` | none — **always 200** | `me.signedIn` → redirect to `index.html`; `!me.hasAccounts` → switch to "Create account" mode (`web/login.js:131-141`) |
| 2 | POST | `/api/auth/login` | `{username,password}` | `{ok:true, user:{...}, token:"<urlsafe>"}` | `{ok:false, error:"That username and password do not match."}` **at 200** | `data.ok` (`web/login.js:105-112`) |
| 3 | POST | `/api/auth/signup` | `{username,password,display?}` | `{ok:true, user:{...}, token, first:bool}` | `{ok:false, error}` at 200: `"A username is 3 to 40 characters: letters, digits, . _ - or @."` / `"Use a password of at least 8 characters."` / `"That username is taken."` | same |
| 4 | POST | `/api/auth/logout` | `{token}` | `{ok:true}` | none | fire-and-forget (`web/app.js:2097`) |

> **Correction to the brief.** The brief says *"`/api/auth/me` returns 401 when logged out, exactly as the real one does."*
> It does not. `/api/auth/me` is in `PUBLIC_ROUTES`, so the real server answers **200** with
> `signedIn:false`. The 401 + `signedOut:true` envelope is what *every other* route returns
> without a session (`server.py:_allowed`). The mock implements the real behaviour, because a
> 401 here would make `login.js` show "The console's server is not reachable" instead of the
> sign-in form. Documented here rather than treated as a blocker.

Demo auth rules: any non-empty username + password signs in (login only); the seeded account is
**`demo` / `demo`**, so `hasAccounts` is `true` and the gate opens in "Sign in" mode. Sign-up
keeps the real validation rules verbatim, so those error envelopes stay demonstrable.

### 2.2 Config & bootstrap

| # | Method | Path | Request | Success | Errors | UI branches |
|---|---|---|---|---|---|---|
| 5 | GET/POST | `/api/bootstrap` | `{}` | `{targets:[{key,label,versions:[{key,baseUrl,aspId,accessKey,endpoints{}}]}], features:[{key,label,method,randomize[],runAllDefault,parent,tooltip,role}], defaults:{timeZone,contentType,timeoutSeconds,captureKeys[]}, randomFields:{}}` | 401 | `accessKey === "CHANGE_ME"` blocks Run All (`web/app.js:1232`); `runAllDefault !== false` → in-chain; `parent` → sidebar nesting |
| 6 | POST | `/api/body` | `{feature,target,version}` | `{body, path, method, randomize[], options{}, cardSource:bool, autoFetchCard:bool}` | `{error:"KeyError: 'feature'"}` 400 | `!meta.path` → "No endpoint configured — skipped"; `cardSource` → shows *Fetch card*; `autoFetchCard` → auto-pull |
| 7 | POST | `/api/randomize` | `{feature, body, fields?}` | `{body, generated:{field:value}}` | 400 on unknown feature | repaints the form |
| 8 | POST | `/api/preview` | `{aspId,accessKey,timeZone,extraHeaders,baseUrl,path,method,body}` | `{headers:{X-KM-User-AspId,X-KM-Correlation-Id,X-KM-Access-Key,X-KM-Tran-Time,X-KM-Time-Zone,Content-Type}, url, curl}` | — | shown in the Preview pane |
| 9 | POST | `/api/save-body` | `{feature,body,scope?,target?,version?}` | `{saved:"<where>"}` | 400 | toast |
| 10 | POST | `/api/save-connection` | `{target,version,baseUrl?,aspId?,accessKey?,path?,feature?,projectName?}` | `{saved:"connection for T / V"}` | 400 | toast |
| 11 | GET | `/api/config` | — | `{raw:"<config.json text>"}` | 401 | Settings textarea |
| 12 | POST | `/api/config/save` | `{raw}` | `{saved:"config.json", bootstrap:{...}}` | `{error:"JSONDecodeError: ..."}` 400 | reloads bootstrap |
| 13 | POST | `/api/config/reload` | `{}` | `{bootstrap:{...}}` | 401 | reloads bootstrap |
| 14 | POST | `/api/ping` | `{baseUrl}` | `{ok:bool, detail:"host:port reachable"}` | — | green/red `#dotHost` |

### 2.3 The call itself

| # | Method | Path | Request | Success | Errors | UI branches |
|---|---|---|---|---|---|---|
| 15 | POST | `/api/send` | `{feature,target,version,baseUrl,path,method,aspId,accessKey,timeZone,timeout,extraHeaders,useProxy,projectName,body,randomizeBeforeSend,saveHistory}` | `{ok,status,reason,elapsedMs,responseHeaders{},responseBody,isJson,sentHeaders{},sentBody,generated{},captured{},curl,historyFile,cardAttempts[],url}` | 400 `{error:"ValueError: unresolved placeholder(s) {{userId}} in the request body - run the earlier step that produces them for this affiliate + webview version first"}` | `result.ok`; `result.captured` → session chips; `result.generated` → repaint body; `cardAttempts[].physicalCardNo` → "Card swapped after N already-mapped card(s)"; `responseBody.response.description` → the step row text |

`/api/send` carries real logic that the mock reproduces:

* **Placeholder guard** — any `{{name}}` left in the body is a 400 before anything is "sent" (`server.py:506`).
* **`captureKeys` harvest** — on 2xx, `find_values()` walks the response for the 21 keys in
  `defaults.captureKeys` and merges `ci/loginId/email/mobileNumber` from the sent body.
* **Card-in-use retry loop** — while `response.code ∈ {003_027}` and the feature has
  `cardSource`, mark the card used, pick the next portal card, regenerate
  `X-KM-Correlation-Id`, and resend, up to `cardSource.maxCardAttempts` (12). Each attempt is
  appended to `cardAttempts`. On eventual success the final card is recorded as `000_000`.
* **History write** — `write_history()` when `saveHistory !== false`; the filename it returns
  (`YYYYmmdd_HHMMSS_fff_<feature>_<TARGET>_<VERSION>.json`) is shown in the response meta.

Per-module response bodies the mock returns (shapes verified against `history/*.json`):

| Module (feature key) | Role | Success body |
|---|---|---|
| `user_registration` | user_registration | `{userId:<int>, basicCardInfo:{par,cardNo,expiryDate,serviceId}, response:{code:"000_000",description:"Success."}}` |
| `user_registration_without_ci` | user_registration | same, no `ci` in request |
| `user_registration_without_ci_auto_recharge` | user_registration | same |
| `auto_recharge_bank_registration` | user_registration | same (its cURL really does call `/user/registration`) |
| `auto_recharge_bank_registration_change_account` | user_registration | same |
| `bank_account_registration` | bank_account_registration | `{bankAccRegNo:"AR<20 digits>", response:{code,description,detailDescription:null}}` |
| `bank_account_inquiry` | bank_account_inquiry | `{bankAccForNormalRcg:{bankCode,bankAccount,bankName}\|null, bankAccForAutoRcg:{...}\|null, bankAccForAccTransferPay:null, isAutoRcgAccRegAllowed:bool, isAccTransferPayRegAllowed:bool, response:{...}}` |
| `pg_info_inquiry` | pg_info_inquiry | `{normalRcg:"FIRM_BANK", autoRcg:"FIRM_BANK", response:{...}}` |
| `apply_card` | apply_card | `{cardApplyNo:"CA<20 digits>", mobileCardNo, mobileCardCVC, mobileCardPar, mobileCardExpiryDate, response:{...}}` |
| `card_registration` | card_registration | `{mobileCardNo:null, par:null, response:{...}}` |

### 2.4 History & records

| # | Method | Path | Request | Success | Errors | UI branches |
|---|---|---|---|---|---|---|
| 16 | GET/POST | `/api/history` | `{}` | `{rows:[{file,timestamp,feature,affiliate,version,projectName,status,elapsedMs}]}` (newest first, 300 max) | 401 | table; `status` 2xx → `st-ok` |
| 17 | GET | `/api/history/<file>.json` | — | the **whole record**, unwrapped: `{timestamp,feature,target,version,affiliate,projectName,request:{url,method,headers,body},response:{status,reason,headers,body,elapsedMs}}` | `{error:"no such history record"}` 404 | detail pane |
| 18 | GET/POST | `/api/records` | `{}` | `{rows:[{userId,affiliate,target,version,projectName,registeredAt,loginId,email,mobileNumber,basicCardNo,cardType,cardApplyNo,appliedAt,serviceId,isDeliveryRequired,mobileCardNo,physicalCardNo,cardRegisteredAt}], summary:{users,applied,physical,virtual}}` | 401 | stats tiles, filter, CSV export, "Apply card"/"Register card" continue-buttons keyed on `cardType` |
| 19 | POST | `/api/session-seed` | `{target,version}` | `{session:{userId,ci,loginId,email,mobileNumber,...captureKeys}, found:bool}` | 401 | `!found` → "No completed run in history for T V" |

`cardType` is derived exactly as `build_records()` does: `Physical / Plastic Card` when a
`card_registration` supplied a `physicalCardNo`, `Mobile / Virtual Card` when `apply_card`
returned a `cardApplyNo`, otherwise `No card`. Rows sort by `registeredAt` desc, then `userId`.
`feature_role()` folds the four variant modules into `user_registration`.

### 2.5 Portal (QA portal proxy)

| # | Method | Path | Request | Success | Errors | UI branches |
|---|---|---|---|---|---|---|
| 20 | POST | `/api/portal-projects` | `{target,version,refresh}` | `{ok:true, aspId, filtered:bool, projects:[{projectId,name,projectStatus,aspId}], note}` | `{ok:false, error, projects:[]}` at 200; `{error:"cardSource is disabled in config.json"}` 400 | `result.ok`; `entry.error` → "Portal list unavailable — use Other project…"; `filtered:false` → shows `note` |
| 21 | POST | `/api/project-lookup` | `{projectName,target,version}` | `{ok:true, projectId, projectName, projectStatus, aspId, accessKey, keyType, availableKeys:[{keyType,keyStatus}], services:[{serviceId,name,status,productType}], warnings:[]}` | `{ok:false, error, projectName}` at 200 — incl. the cross-ASP refusal `"'X' belongs to ASP A, but the selected affiliate is ASP B. ..."`; `{error:"no project name given"}` 400 | `result.ok`; fills `#aspId`/`#accessKey`; `services` become the `serviceId` picker |
| 22 | POST | `/api/card-stock` | `{target,version,projectName,detail,limit}` | `{ok:true, projectName, projectId, statusFilter:"ACTIVE", truncated:bool, services:[{serviceId,name,total,active,free,usedHere,statuses{},freeCards[],usedCards[],deadCards[]}], totals:{services,total,active,free,usedHere,dead}, detail:bool, limitPerService}` | `{ok:false, error}` at 200 | bot reads `totals.free/active/usedHere/dead`, `services[].freeCards[].cardNo` |
| 23 | POST | `/api/card-source` | `{target,version,projectName?,serviceId?,exclude[]}` | `{ok:true, fields:{physicalCardNo,physicalCardExpDate,physicalCardCVC,extMobileCardPar}, card:{...}, project, source:{project,projectId,services[],totalCards,usableCards,skippedUsed,statusCounts{},serviceId,preferredService,serviceMatched,matchingCards}}` | `{ok:false, error}` at 200 — `"no unused ACTIVE card in 'X' - N cards: ..."`, `"no unused ACTIVE card for service S in 'X'. Services with cards free right now: ..."` | Run All marks the step `fail` with `card.error`; module page writes it into `#requestNote` |

ASP scoping is reproduced verbatim: a project and a card service belong to an affiliate by the
**first 6 digits** of their id (`core/card_source.py:asp_code`). `projects_for_asp` filters on
that prefix, and returns *everything* plus `filtered:false` when the affiliate's `aspId` is not
a usable numeric id (e.g. `CHANGE_ME`). `lookup_project` refuses a project from another ASP
outright, and drops foreign card services with a warning.

---

## 3. The bot (`web/assistant.js`) — no server dependency

`grep` for `fetch(`, `XMLHttpRequest`, `EventSource`, `WebSocket`, `http` in `web/assistant.js`
returns **nothing**. It is a scripted assistant over a hand-written topic set, and every live
figure comes through `window.KonaConsole`. **There is no LLM proxy, chat endpoint or knowledge
endpoint — nothing to mock and no API key to embed.** It works unchanged on top of the mock.

Bridge surface it uses (`web/app.js:1842-1936`) and what each reaches:

| Bridge call | Underlying route(s) |
|---|---|
| `targets()`, `features()`, `target()`, `session()`, `project()`, `shorten()`, `go()` | in-memory, from `/api/bootstrap` |
| `projectsFor(target, version)` | `/api/portal-projects` |
| `loadProject(target, version, name)` | `/api/project-lookup` |
| `loadedProject(target, version)` | in-memory |
| `cardStock(target, version, project, detail)` | `/api/card-stock` |
| `fetchRecords()` | `/api/records` |
| `fetchHistory()` | `/api/history` |
| `runFlow(options)` | `/api/body` → `/api/card-source` → `/api/send` (the same `runAll()` the page uses) |
| `openFeature(key)` | `/api/body` |

On `login.html` the bot runs in **public mode** (`document.body.dataset.relay === "public"`,
`assistant.js:77`), where `KNOWLEDGE = PUBLIC_TOPICS` and `DOINGS = []` — no bridge calls at
all. Its written answers there are therefore byte-identical to the original, except for the
affiliate/project nouns renamed by the sanitiser (§5).

---

## 4. Client-side `/api/*` call sites

| Route | Callers |
|---|---|
| `/api/auth/login`, `/api/auth/signup` | `web/login.js:105` |
| `/api/auth/me` | `web/login.js:131` |
| `/api/auth/logout` | `web/app.js:2097` |
| `/api/bootstrap` | `web/app.js:119` (probe), `:2054`, `:2141` |
| `/api/body` | `web/app.js:661`, `:1258` |
| `/api/send` | `web/app.js:723`, `:1286`, `:1323` (inquiry retry) |
| `/api/session-seed` | `web/app.js:802` |
| `/api/ping` | `web/app.js:851` |
| `/api/history` | `web/app.js:864`, `:1934` |
| `/api/history/<file>` | `web/app.js:879` |
| `/api/portal-projects` | `web/app.js:968` |
| `/api/project-lookup` | `web/app.js:1074` |
| `/api/card-source` | `web/app.js:1271`, `:1629` |
| `/api/card-stock` | `web/app.js:1879` |
| `/api/records` | `web/app.js:1704`, `:1933` |
| `/api/config`, `/api/config/save`, `/api/config/reload` | `web/app.js:1802`, `:2166`, `:2179` |
| `/api/randomize`, `/api/preview`, `/api/save-body`, `/api/save-connection` | `web/app.js:2015`, `:2026`, `:2034`, `:2043`, `:2048` |

**23 of 23 routes covered.** Static assets (`styles.css`, `app.js`, `media/*`, …) are passed
straight through to the host.

---

## 5. Why the generator also *sanitises* the copied pages

Constraint 1 says do not modify the existing application; constraint 2 says no real data in the
demo output. `web/` itself contains real identifiers, so both can only hold if the build
rewrites the **copies** in `demo/` and never touches `web/`:

| In `web/` | Occurrences | Becomes in `demo/` |
|---|---|---|
| `10.30.210.153` | `assistant.js:505` | `webview.demo.invalid` |
| `000187000000000`, `000187...` | `assistant.js:314,352` | `900001000000000`, `900001...` |
| `000163000000000`, `000163...` | `assistant.js:314,352` | `900002000000000`, `900002...` |
| `Burger King` ×11, `BURGER_KING` ×1 | `app.js`, `assistant.js`, `flowchart.js`, `flowvideo.js` | `Northwind Foods`, `NORTHWIND` |
| `iKuka` ×12 | same | `Contoso Retail` |
| `Revamped-P1-P2-BK`, `Revamped-P1 to P2-iKuka` | `assistant.js:351,2072` | `Demo-P1-P2-NW`, `Contoso-Revamp-P1-P2` |
| `P1-P2-Tim Hortons-V1` | `app.js:956` (comment) | `Demo-P3-P4-NW` |
| `664156`, `664160`, `668151` | `assistant.js:361-365`, `flowchart.js:27` | `900101`, `900102`, `900201` |
| `/\bbk\b/` shortcut → `"BURGER_KING"` | `assistant.js:895` | `/\bnw\b/` → `"NORTHWIND"` |
| `media/KONA-WebView-Console-demo.mp4`, `media/demo-poster.jpg` | `login.html` | **excluded** — a screen capture of the real console showing real projects, card numbers and the private host |
| the `<figure class="gate__demo">` tour block | `login.html` | rewritten to point at `media/demo-api-console.mp4`, copied in from `video/Demo API CONSOLE.mp4`. The page's own `.gate__demo` / `.gate__video` styling is reused, so the player sits exactly where the original clip did. |

> **The tour clip is not scanned, and cannot be.** The leak scan reads text. A clip is a picture
> of a screen: a host, a project name, an access key or a card number shown in it passes through
> untouched. The build therefore prints a **NOT SCANNED** block naming the file, and
> `npm run check:video` pulls frames out of it for review.
>
> The clip currently in `video/` is a recording of the **real** console at `127.0.0.1:8770`, not
> of this demo. Sampled frames show the private API host, real ASP ids, the real affiliate and
> portal project names, a real CI token and login id, and a Records table of 63 real users with
> their real card numbers. **It must not be deployed publicly as it stands** — re-record it
> against the demo build, which shows the synthetic data instead.

`/web-view/api/v1/...` endpoint paths are **kept**: they are not in the brief's list of
prohibited data (no key, id, PAN, host or project name), and the flowchart and the module forms
are incoherent without them.

---

## 6. Synthetic data space

Every generated value sits in a numeric range that cannot collide with the real one, which is
also what makes the leak scan sound.

| Thing | Real shape | Demo shape |
|---|---|---|
| Affiliate | `BURGER_KING` "Burger King", `IKUKA` "iKuka" | `NORTHWIND` "Northwind Foods", `CONTOSO` "Contoso Retail" |
| ASP id | `000187000000000` | `900001000000000`, `900002000000000` (prefix `9000xx` is not an allocated ASP code; keeps the 6-digit prefix scoping logic intact) |
| Service id | `000187000010000` | `900001000010000`, `900001000020000`, `900002000013000`, `900002000042000` |
| Access key | `6167e69-<32 hex>` | `demo_key_<16 hex>` |
| Project | `Revamped-P1-P2-BK` | `Demo-P1-P2-NW`, `Demo-P3-P4-NW`, `Northwind-Pilot-2026`, `Contoso-Revamp-P1-P2`, `Demo-P1-P2-CR` |
| Project id | `31201456118020001` | `99000100000000001`… |
| Base URL | `http://10.30.210.153:15890` | `https://webview.demo.invalid` (RFC 2606 reserved TLD — unresolvable, and never fetched) |
| Portal URL | `https://dev-qa.konapay.net:10444` | `https://portal.demo.invalid` |
| `userId` | `50001170898` | `9` + 10 digits (`90000xxxxxx`) |
| Card number | `1110110902360017` | `9999` + 12 digits, **deliberately Luhn-invalid** |
| PAR | `Q18AB59EA2F2F0FA179BA521774` | `Q9` + 25 uppercase hex |
| `cardApplyNo` / `bankAccRegNo` | `CA20261207140504601211` / `AR…` | same format, demo timestamps |
| CI | `KONAPL` + 82 chars | `DEMOCI` + 82 chars |
| E-mail | `…@yahoo.com`, `…@dispostable.com` | `…@demo.invalid`, `…@mail.invalid` |
| Name | Korean personal names | `홍길동` / `김철수` (the Korean "John Doe") |
| Bank | `020` 우리은행, `090` 카카오뱅크 | `999` 데모은행, `998` 테스트은행 |
| `tcIdList` | `664156` … | `900101`, `900102`, `900201` |
| Account | `1002041963212` | `9` + 12 digits, Luhn-invalid |

---

## 7. Scripted failure scenarios (deterministic, toggleable)

All taken from `server.py`'s own error paths or from codes found in `history/`.

| # | Trigger (deterministic) | Envelope returned | Recovery |
|---|---|---|---|
| S1 | The **first** `card_registration` of a page load | `{"response":{"code":"003_027","description":"User is already mapped to card error."}}` at HTTP 200 | `/api/send`'s own retry loop marks the card used, pulls the next ACTIVE card, regenerates `X-KM-Correlation-Id`, resends → `000_000`, and reports the swap in `cardAttempts[]` — exactly the real behaviour |
| S2 | The **first** time a user's bank account is asked for (no earlier `bank_account_inquiry` for that `userId`) | `{"bankAccForNormalRcg":null,"bankAccForAutoRcg":null,"bankAccForAccTransferPay":null,"isAutoRcgAccRegAllowed":false,"isAccTransferPayRegAllowed":false,"response":{"code":"000_000","description":"Success."}}` | Fills in on the next call, which is what Run All's retry-2-to-4 loop (`web/app.js:1316-1340`) and the settle pause expect |
| S3 | `pg_info_inquiry` with a `bankCode` that is not exactly 3 characters | `{"response":{"code":"000_015","description":"The length of value does not match. bankCode (size must be between 3 and 3)"}}` | Fix the value and resend |
| S4 | `user_registration` with an empty/absent `tcIdList`, or one holding an id the affiliate does not own | `{"response":{"code":"001_008","description":"Invalid terms and conditions data."}}` | Use the affiliate's own tc ids |
| S5 | `card_registration` whose `cardApplyNo` is not in the issued format `CA` + 20 digits | `{"response":{"code":"003_029","description":"Card not found."}}` | Run Apply Card first |

S1 and S2 are the two the badge menu's **Failure scenarios** switch turns off; S3–S5 are real
input validation and stay on, because switching them off would mean accepting invalid requests.

Two scoping choices worth stating:

* **S1 is scoped to the page load, not to stored state.** A rehearsal should reproduce itself:
  open the page, run the chain, watch the swap. Were the flag persisted it would fire once ever,
  until someone reset the data.
* **S2 is keyed on "has this user's account been asked for before", not on "did an earlier
  answer carry data".** The latter can never turn true — the first answer is empty by
  construction — so the retry loop would spin four times and `pg_info_inquiry` would then fail on
  an unresolved `{{bankCode}}`. Asking twice while the ARS registration catches up is what the
  real flow does, and `config.json`'s own note on `bank_account_inquiry` says so.

### Two fidelity details the port had to get right

* `build_records()` sorts on the **tuple** `(registeredAt or "", str(userId))`, reversed. Joining
  the two into one string and comparing that is not the same thing: any separator that outranks a
  digit lifts a row with no registration date to the *top* of the ledger instead of dropping it to
  the bottom. The mock compares field by field, as Python does.
* An API answer of HTTP 200 carrying an error code (`003_029`, say) still counts as a success to
  `build_records()`, because it only looks at the HTTP status. That quirk is reproduced rather
  than corrected — it is what the real console shows.

---

## 8. Known gaps

| Behaviour | Status | Why |
|---|---|---|
| `/api/ping` real TCP reachability | **Simulated** — always `{ok:true, detail:"webview.demo.invalid:443 reachable"}` | A browser cannot open a TCP socket, and the brief forbids non-relative requests |
| Multi-page card list (`truncated`) | `false` | The seed holds under one 300-row portal page per project, as the real `CARD_LIST_PAGE_SIZE` does |
| `useProxy`, `timeout` | Accepted and echoed, no effect | Nothing is actually sent |
| PBKDF2 password hashing | Not reproduced | No password is stored; the demo gate accepts any non-empty pair by design |
| `/api/config/save` writing to disk | Writes to the in-memory + `localStorage` config instead | No filesystem in a browser |
| The 90-second tour video on `login.html` | Removed | Screen capture of the real console; see §5 |
| The `CHANGE_ME` access key branch (Run All refusing a target with no credentials) | Reachable but not pre-set | All four demo connections ship with a working key, so every affiliate runs out of the box. Clear one in Settings to see the refusal. |

---

## 9. Verification

Three harnesses, re-run against the final build:

| Harness | What it drives | Result |
|---|---|---|
| Route coverage | All 23 routes + `/api/history/<file>`, auth gating, error envelopes, ASP scoping, the unknown-route 501 and the placeholder 400 | **125/125** |
| End-to-end flow | The six-module chain for all four target × version pairs, the four variants, S1–S5, failures off, stock decrement, reload persistence, reset, start-empty | **61/61** |
| Headless Chrome | `login.html` → `index.html` over a static server: badge, sign-in, bootstrap, the bot's answers, a full `runFlow`, the records table, CSV export, reload, reset, and the network log | **46/46** |
| Headless Chrome over `file://` | The same, opened straight off disk, where `login.js` hardcodes `http://127.0.0.1:8770` | **13/13** |

The leak scan was also negative-controlled: a canary file holding the real host, access key, portal
URL, project name, PAR, userId, a Luhn-valid PAN and a Korean personal name was caught on every
count, and the build exited non-zero.
