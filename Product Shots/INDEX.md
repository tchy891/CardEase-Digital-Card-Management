# Product Shots — what each capture is

81 screenshots of the KONA PLATE WebView Console, taken from the tool running live against the QA
host `10.30.210.153:15890` and the portal `dev-qa.konapay.net:10444`. Every one is **3200 × 1800**
(a 1600 × 900 window at 2× device pixel ratio), PNG, light theme unless the name says `dark`.

Nothing here is mocked up. The response codes, timings, user IDs, card numbers and counts are what
the tool actually returned.

## Sign-in

| File | What it shows |
|---|---|
| `01-signin-light.png` | the gate: the pitch on the left, the sign-in card on the right, KonaRelay between them |
| `02-signin-relay-public.png` | KonaRelay's panel open in public mode — six written answers, no actions |
| `03-signin-relay-answer.png` | it answering *"what is this console"*, with its *Thought for 43ms · 4 steps* trace |
| `04-signin-dark.png` | the same page in dark mode |
| `05-signin-relay-flying.png` | after nine idle seconds the mascot lights its thrusters and loops out |
| `06-signin-create-account.png` | the create-account tab, with *"the first one you make is the owner"* |

## The console and the target

| File | What it shows |
|---|---|
| `10-console-user-registration.png` | the whole console on User Registration — sidebar, TARGET, REQUEST, RESPONSE, SESSION |
| `11-panel-target.png` | the TARGET panel alone: affiliate and version pills, base URL, ASP ID, access key |
| `12-target-ikuka.png` | the same panel switched to iKuka |
| `13-target-bk-v2.png` | Burger King on WebView V2 — a different access key, same path |
| `86-sidebar.png` | the sidebar alone: six modules, Flow, Tools, and the live env footer |

## Loading a project from the KONA PLATE portal

| File | What it shows |
|---|---|
| `14-project-dropdown.png` | the PROJECT dropdown, listing the 17 projects that belong to Burger King |
| `15-project-loaded-asp-key.png` | `Revamped-P1-P2-BK` loaded: ASP ID, OASL access key and 6 card services, all from the portal |

## Building the request

| File | What it shows |
|---|---|
| `16-request-form-auto.png` | the Form view, with purple **AUTO** tags on `ci`, `loginId` and `email` |
| `17-request-raw-json.png` | the same body as raw JSON — the two views stay in sync |
| `18-request-extra-headers.png` | the Extra headers tab |
| `19-variants-user-registration.png` | the three request pills: User Registration · Without CI · Without CI- Auto Recharge |
| `84-placeholder-resolved.png` | the full page with a resolved placeholder in the form |
| `85-request-with-placeholder.png` | a `{{userId}}` placeholder with its green *→ value* tag |

## A live call

| File | What it shows |
|---|---|
| `20-response-200-success.png` | **`200 OK` in 4618 ms**, `000_000 Success`, `userId 50001170893` — a real response |
| `21-response-panel.png` | the RESPONSE panel alone |
| `22-response-curl.png` | the cURL tab — the exact command that was sent |
| `23-response-sent-headers.png` | the Sent headers tab, with the generated correlation ID and tran time |
| `24-session-chips.png` | the SESSION panel |
| `82-session-after-chain.png` | the console with a full chain's values in the session |
| `83-session-panel.png` | those chips close up: `userId`, `cardApplyNo`, `mobileCardNo`, `par`, … |

## The other five modules

| File | What it shows |
|---|---|
| `25-bank-account-registration.png` | Bank Account Registration (ARS) |
| `26-variants-auto-recharge.png` | its two variants: Auto Recharge · Auto Recharge- Change Account |
| `27-bank-account-inquiry.png` | Bank Account Inquiry |
| `28-pg-info-inquiry.png` | PG Info Inquiry |
| `29-apply-card.png` · `30-apply-card-request.png` | Apply Card, with the service-ID picker and the physical/virtual choice |
| `31-card-registration-portal-fill.png` · `32-card-registration-request.png` | Card Registration, card fields filled from the portal's Test Data |

## Run All Modules

| File | What it shows |
|---|---|
| `33-run-all-modules.png` · `34-run-all-controls.png` | the page and its controls |
| `35-run-all-selection.png` | a partial selection, with the note explaining what it will reuse |
| `36-run-all-in-flight.png` · `37-run-all-finished.png` | a run in flight, and one that hit the *no unused ACTIVE card* guard |
| `38-run-all-results.png` | that run's rows alone, guard message included |
| `50-run-all-ready.png` · `51-run-all-selection.png` | the full chain armed on `Revamped-P1-P2-BK`, service `000187000010000` |
| `52-run-all-live.png` | the chain running |
| **`53-run-all-complete.png`** | **six green rows and "All modules passed — 6/6 modules in 21.7s"** |
| `54-run-all-results.png` | those rows alone, including *200 Success · skipped 1 already-mapped card(s)* |

## How It Works

| File | What it shows |
|---|---|
| `39-how-it-works-idle.png` | the chain diagram, waiting for Play |
| `40-how-it-works-playing.png` | mid-animation, a packet carrying a value across |
| **`41-how-it-works-finished.png`** | **the finished picture: six steps, the portal feeding two of them, the Session bar full** |
| `42-how-it-works-diagram.png` | the diagram alone, no chrome |
| `43-how-it-works-step-detail.png` | a pinned step — what it needs, what it captures, which endpoint it calls |

## Records, History, Settings

| File | What it shows |
|---|---|
| `44-records.png` · `45-records-stats.png` · `46-records-filtered.png` | the ledger, its stat tiles, and the filter |
| **`55-records-after-run.png`** | **67 users · 35 cards applied · 27 physical — the chain run at the top, *Complete*** |
| `87-records-next-step.png` | the table, with the **Next step** buttons that resume a user |
| `47-history.png` · `48-history-detail.png` | every call written to `history\`, and one opened in full |
| `49-settings-config.png` | `config.json` edited in the browser |

## Theme and dark mode

| File | What it shows |
|---|---|
| `56-theme-menu.png` · `57-theme-menu-close.png` | the Theme menu: Default or Customised, eight accents, font, button shape |
| `58-theme-custom-accent.png` · `59-theme-custom-menu.png` | a custom accent repainting the whole console |
| `60-dark-user-registration.png` | the module page in dark |
| `61-dark-how-it-works.png` | the chain diagram in dark |
| `62-dark-records.png` · `63-dark-run-all.png` | Records and Run All in dark |
| `64-dark-relay-open.png` | KonaRelay's panel in dark |

## KonaRelay, the built-in agent

| File | What it shows |
|---|---|
| `65-relay-open.png` · `66-relay-panel.png` | the panel opening from the mascot, with its opening chips |
| `67-relay-counts.png` | *"give me the counts"* — users, applied, physical, virtual, per target |
| **`68-relay-thinking.png`** | **the same answer with its reasoning trace open: *Thought for 63ms · 5 steps*** |
| `69-relay-card-stock.png` | free ACTIVE cards per service, read live from the portal |
| `70-relay-error-code.png` | what `003_027` means and how the tool handles it |
| `71-relay-users.png` | the users this tool has created, with their card status |
| `74-relay-unknown.png` | *"I do not know that one. I only cover this console."* |
| `75-relay-expanded.png` | the panel at double height |
| `76-relay-recent-runs.png` | the last calls with module, target and HTTP status |
| `77-relay-did-you-mean.png` | a near miss: *"Did you mean one of these?"* |
| `78-relay-slot-prompt.png` | it asking which project before it answers |
| `79-relay-run-everything.png` | how to run the whole chain |
| `81-relay-service-ids.png` | the project's six card services, each with its name |

## Hero frames, if only five are used

1. `53-run-all-complete.png`
2. `41-how-it-works-finished.png`
3. `20-response-200-success.png`
4. `68-relay-thinking.png`
5. `55-records-after-run.png`
