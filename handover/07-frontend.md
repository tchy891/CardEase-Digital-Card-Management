# 07 — Front end

Plain JavaScript, no framework, no build. Each file is one IIFE in strict mode.

## Screens

| Section | What |
|---|---|
| **Module page** (`flow`) | Target panel (affiliate, version, project, headers), Request panel (variant pills, method/path, Form / Raw JSON / Extra headers), Response panel (body, headers, sent headers, cURL), Session panel |
| **Run All Modules** | Target picker, project, service ID, module tick boxes, Run V1+V2, Stop on first failure, Settle, live step rows |
| **How It Works** | The animated chain diagram, Play / Download MP4 |
| **Records** | One row per user: Registered, Affiliate, WV, Project, User ID, Login ID, Card Apply No, Mobile Card No, Physical Card No, Card Type, Next step. CSV export |
| **History** | Every send: Time, Feature, Affiliate, WebView, Project, Status, ms. Click for the full JSON |
| **Settings** | Raw `config.json` editing |

## State in `app.js`

```js
state = { boot, target, version, feature, featureMeta, body, sessions,
          projects, portalProjects, runModules, runPhysical, runTarget, view, busy }
```

Persisted in `localStorage`: `konaSessions`, `konaProjects` (+ `konaProjectsFor`), `konaRunModules`,
`konaTheme`, `konaAppearance`, `konaSession` / `konaUser`, `konaRelaySpot` / `konaRelaySpotGate`,
`konaRelayTeased`, `konaChipSeen`.

**`konaProjectsFor` holds the sign-in the loaded projects belong to.** A new sign-in wipes them,
so every Project box starts on its placeholder; a reload within one sign-in keeps them.

## Functions worth knowing

| Function | Job |
|---|---|
| `api(path, payload)` | Every call. Adds `X-Kona-Session`, redirects to the gate on 401 |
| `renderForm()` | Builds the form from the body: booleans → select, `serviceId` → project dropdown, options → datalist, objects → JSON box |
| `substituteSession()` | Replaces `{{name}}` from the session |
| `shorten()` / `isLong()` | Middle-ellipsis for long identifiers. **Display only** |
| `roleOf(key)` | Client-side mirror of `feature_role` |
| `featureGroup()` / `paintVariants()` | The Request pills |
| `moduleOn()` / `paintRunModules()` | Run All tick boxes, honouring `runAllDefault` |
| `runAllForTarget()` | The chain runner: session reset rule, settle, inquiry retry, card fetch |
| `ensureProjectList()` / `lookupProjectInto()` | Portal project loading, per target |
| `buildRecords` (server) + `renderRecords()` | The ledger |

## The bridge — `window.KonaConsole`

How `assistant.js` sees the console. Read-only except two actions a person could do by clicking.

```js
targets()                         // [{key, label, versions}]
target()                          // {target, version, label}
features()                        // [{key, label, parent, inChain}]
session()                         // captured values for the current target
project()                         // the loaded portal project, or null
loadedProject(target, version)
projectsFor(target, version)      // -> {ok, projects:[name]}
loadProject(target, version, name)
cardStock(target, version, name, detail)
fetchRecords() / fetchHistory()
shorten(value, max)
runFlow({target, version, projectName, modules, physical, serviceId})
go(page) / openFeature(key)
```

`runFlow` sets the Run All controls and calls the same `runAll()` the button calls, on the page
where the steps are visible. **There is one execution path, not two** — so the placeholder
guard, the card fetch and the `003_027` retry apply to the assistant's runs too.

`runAll()` returns `{ok, cancelled, modules, versions, target, userId, cardApplyNo,
physicalCardNo}` and also dispatches `kona:runfinished` on `window`.

## Theming

Two token sets in `styles.css`: `:root` and `[data-theme="dark"]`. Same names, different values,
so nothing else in the stylesheet knows which theme is on.

Default palette (from installonair.com): brand `#149FFF`, cyan second `#39BFD3`, near-white
ground `#FBFBFB`, lines `#C8DADF`, text `#0F3C4B`. Light-mode text and button fills use a deeper
shade — white on `#149FFF` is only 2.8:1. The brand colour carries glows, rings and focus, and
in dark mode it is the button fill with near-black text at 6.5:1.

**Appearance menu** (`appearance.js`): Default or Customised — accent (8 presets or any colour),
font (System / Grotesk / Serif / Mono), button shape (Rounded / Pill / Square). Customising
writes `--accent`, `--accent-fill`, `--accent-fill-hover`, `--accent-ink`, `--on-accent`,
`--accent-glow`, `--accent-ring`, `--brand`, `--font`, `--btn-radius` onto `<html>`.

Shades are **fitted, not guessed**: the link colour is stepped darker (or lighter in dark mode)
until it measures 4.6:1 against the surface; the fill is pushed until white or near-black clears
4.6:1 on it; the winner becomes the label colour. No preset or custom pick can produce
unreadable text.

An inline script in each page's `<head>` applies the saved theme, font and button shape **before
first paint**, so there is no flash.
