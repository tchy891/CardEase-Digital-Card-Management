# KONA PLATE WebView Console — product demo video prompt

A ready-to-paste brief for a video tool (Runway, Pika, Kling, Sora, Veo, Descript, CapCut AI,
Canva, Synthesia, or a human editor). **Section 1 is the prompt.** Sections 2–6 are the storyboard,
the script and the export settings that go with it.

---

## 1. The prompt

> I want you to build me a **90-second product demo video** to promote an internal engineering tool
> called the **KONA PLATE WebView Console** — a local web console that runs KONA PLATE's WebView
> card-issuing APIs end to end, so a QA engineer never has to hand-edit a cURL again.
>
> In this video I want you to showcase **the whole console**: it chains the six WebView calls —
> User Registration → Bank Account Registration → Bank Account Inquiry → PG Info Inquiry →
> Apply Card → Card Registration — passing each call's result into the next automatically, across
> **two affiliates × two WebView versions** (Burger King V1/V2, iKuka V1/V2). It pulls the ASP ID,
> the access key and the card service IDs **live from the KONA PLATE User Portal**, fetches a real
> ACTIVE test card from the portal's Test Data, retries automatically when the API answers
> `003_027 User is already mapped to card`, records every run, and ships with **KonaRelay**, a
> built-in agent that answers questions about your own data and can drive the whole run for you in
> plain English. The console is data-driven and it helps QA engineers cut a half-day of manual API
> testing down to **twenty-one seconds**, with every result kept.
>
> All the screenshots you need are in the folder **`Product Shots`** in this project — 81 real
> 3200×1800 captures of the running tool, including a live `200 OK · 000_000 Success` response and a
> real "All modules passed — 6/6 modules in 21.7s" run. The written reference for what each screen
> does is **`README.md`** and **`docs/HOW-IT-WORKS.md`** in the same project.
>
> Follow the storyboard, the voiceover script and the export settings below exactly. The finished
> file must be **under 25 MB so it attaches to a Gmail message**.

---

## 2. Why 90 seconds

| | |
|---|---|
| Gmail attachment ceiling | **25 MB** — past that Gmail silently converts it to a Google Drive link |
| Target | **90 seconds, 1920×1080, 30 fps, H.264, ~1.8 Mbps video + 128 kbps AAC** ≈ **21 MB** |
| Why not shorter | there are six modules, four targets, a portal integration, an agent and five tool screens to show — 30 s cannot carry them |
| Why not longer | 120 s at watchable quality crosses 25 MB, and a demo past 90 s stops being watched |

If a 60-second cut is wanted as well, drop scenes 7, 9 and 11 and shorten scene 12 — the rest
still reads as a complete story.

---

## 3. Look and feel

* **Palette — take it from the product, do not invent one.**
  * Brand blue `#149FFF` · deep accent `#0A6FB8` · ink `#0F3C4B` · teal `#39BFD3`
  * Page ground `#FBFBFC` · panel white `#FFFFFF` · soft panel `#F1F7FB` · hairline `#D7E4EA`
  * Success green `#136B3F` on `#E3F6EC` · failure red `#C01F3C` on `#FDECEF`
  * Dark-mode ground `#0A1620` (used only in scene 11)
* **Type** — Segoe UI / system sans for titles, a mono face (Consolas, JetBrains Mono, IBM Plex
  Mono) for anything that is an ID, a path or a key. Never set a card number or an endpoint in a
  proportional face.
* **Motion** — this is a software tool, not a lifestyle ad. Slow, confident moves only:
  * screenshots enter with a 0.3 s fade + 1–2 % scale-up, never a slide or a spin
  * Ken Burns on full screens: 100 % → 104 % over the length of the shot, easing out
  * highlights are a 3 px `#149FFF` rounded rectangle that draws itself in 0.25 s, plus a soft
    `rgba(20,159,255,.30)` glow — the same ring the product itself uses on focus
  * cursor: a real macOS/Windows arrow, moving on a slight arc, with a small blue ripple on click
* **Transitions** — hard cut on the beat, or a 150 ms dip to `#FBFBFC`. No wipes, no 3-D flips.
* **Captions** — burned-in, bottom-left (top-left where the bottom is busy), 40 px bold
  `#0F3C4B` on a 92 %-opacity white pill with a 14 px radius and a faint brand-blue hairline.
  Keep them to five words.
* **Music** — clean minimal electronic, 100–110 bpm, no vocals, no drop. Duck to −18 dB under the
  voiceover. Add one soft UI "tick" on each of the six green ticks in scene 8 and one warm chime on
  the final summary line.
* **Mascot** — KonaRelay, the little blue robot with the gold EMV chip on its chest, appears in
  most captures. Keep him. He is the product's face; do not crop him out.

---

## 4. Shot-by-shot storyboard — 90 s

Thirteen scenes, every cut point listed. "Shot" names a file in `Product Shots`; "focus" is where
the highlight or the Ken Burns move lands.

| Scene | Time | Len |
|---|---|---|
| 1 Hook | 0:00–0:06 | 6 s |
| 2 The chain | 0:06–0:12 | 6 s |
| 3 Four targets | 0:12–0:19 | 7 s |
| 4 The portal | 0:19–0:28 | 9 s |
| 5 The request | 0:28–0:35 | 7 s |
| 6 A live call | 0:35–0:42 | 7 s |
| 7 Nothing retyped | 0:42–0:47 | 5 s |
| 8 **Run All** | 0:47–0:59 | **12 s** |
| 9 Real cards + retry | 0:59–1:05 | 6 s |
| 10 Everything kept | 1:05–1:12 | 7 s |
| 11 Theme and dark | 1:12–1:17 | 5 s |
| 12 KonaRelay | 1:17–1:26 | 9 s |
| 13 End card | 1:26–1:30 | 4 s |

### Scene 1 · The hook — 0:00–0:06

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:00–0:03 | `01-signin-light.png` | start at 106 %, pull back to 100 % | title: **KONA PLATE WebView Console** |
| 0:03–0:06 | `05-signin-relay-flying.png` | hold, let the mascot's flight read | sub: *Run your WebView APIs without the copy-paste.* |

Open on the product's own headline — it is already set in the screenshot. Do not retype it, zoom to it.

### Scene 2 · The chain — 0:06–0:12

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:06–0:09 | `39-how-it-works-idle.png` | Ken Burns across the six step boxes, left to right | **Six chained API calls** |
| 0:09–0:12 | `41-how-it-works-finished.png` | settle on the Session bar, highlight the captured chips | **Each one feeds the next** |

Animate a `#149FFF` dot travelling box to box along the arrows, dropping a teal chip
(`userId`, `bankAccRegNo`, `bankCode`, `cardApplyNo`, `physicalCardNo`) into the Session bar as it
passes. The product's own animation does exactly this — match it rather than inventing a motion.

### Scene 3 · One screen, four targets — 0:12–0:19

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:12–0:15 | `10-console-user-registration.png` | whole console, 100 % → 103 % | **One console. Every module.** |
| 0:15–0:17 | `11-panel-target.png` → `12-target-ikuka.png` | hard cut, highlight the AFFILIATE pills | **Burger King · iKuka** |
| 0:17–0:19 | `13-target-bk-v2.png` | highlight the WEBVIEW V1 / V2 pills | **V1 · V2 — four targets** |

### Scene 4 · The portal supplies its own credentials — 0:19–0:28

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:19–0:23 | `14-project-dropdown.png` | cursor opens the PROJECT dropdown, scroll its 17 projects | **Pick a portal project** |
| 0:23–0:26 | `15-project-loaded-asp-key.png` | highlight X-KM-USER-ASPID, then X-KM-ACCESS-KEY, filling in | **ASP ID and access key, loaded** |
| 0:26–0:28 | `15-project-loaded-asp-key.png` | zoom the grey note under the field | *ASP 000187000000000 · OASL key · 6 card services* |

This is the beat an engineer in the audience will remember: nobody pastes a key. Hold the two
credential fields long enough that they can be read.

### Scene 5 · The request, three ways — 0:28–0:35

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:28–0:31 | `16-request-form-auto.png` | highlight the **AUTO** tags on `ci`, `loginId`, `email` | **Regenerated every send** |
| 0:31–0:33 | `17-request-raw-json.png` | cross-dissolve from the form, same body | **Form or raw JSON — in sync** |
| 0:33–0:34 | `18-request-extra-headers.png` | quick cut | **Your own headers** |
| 0:34–0:35 | `19-variants-user-registration.png` | highlight the three pills | **Three cURLs, one page** |

### Scene 6 · A live call — 0:35–0:42

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:35–0:37 | `16-request-form-auto.png` | cursor travels to **Send Request**, blue click ripple | — |
| 0:37–0:40 | `20-response-200-success.png` | snap cut, highlight the green `200 OK` chip, then the body | **200 OK · 4618 ms** |
| 0:40–0:42 | `21-response-panel.png` | zoom `"code": "000_000", "description": "Success."` | **000_000 Success** |

A real response from the QA host, `userId 50001170893`. Keep the numbers legible.

### Scene 7 · Nothing is retyped — 0:42–0:47

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:42–0:45 | `83-session-panel.png` | chips land one by one, 80 ms apart | **Captured into the session** |
| 0:45–0:47 | `85-request-with-placeholder.png` | highlight a `{{userId}}` field and its green *→ value* tag | **`{{userId}}` resolves itself** |

### Scene 8 · The whole chain, one button — 0:47–0:59 · **the centrepiece**

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:47–0:50 | `50-run-all-ready.png` | highlight the module tick boxes, then the **Run All Modules** button | **Run All Modules** |
| 0:50–0:52 | `52-run-all-live.png` | hold, let the progress rows fill | — |
| 0:52–0:57 | `53-run-all-complete.png` | reveal the six green rows one at a time, 0.6 s apart, a soft tick on each | **200 Success × 6** |
| 0:57–0:59 | `54-run-all-results.png` | push in on the green summary bar | **All modules passed — 6/6 in 21.7s** |

Give this scene the most screen time of any. The summary line —
*All modules passed — 6/6 modules in 21.7s · userId 50001170898 · cardApplyNo CA2026120…601211* —
is the proof the whole video exists to deliver. Hold it a full beat before cutting.

### Scene 9 · Real cards, and a retry nobody has to think about — 0:59–1:05

| Time | Shot | Move | On screen |
|---|---|---|---|
| 0:59–1:02 | `31-card-registration-portal-fill.png` | highlight `physicalCardNo`, `physicalCardExpDate`, `physicalCardCVC` | **A real ACTIVE card, from the portal** |
| 1:02–1:05 | `54-run-all-results.png` | zoom the Card Registration row: *200 Success · skipped 1 already-mapped card(s)* | **`003_027`? It retries itself.** |

### Scene 10 · Everything is kept — 1:05–1:12

| Time | Shot | Move | On screen |
|---|---|---|---|
| 1:05–1:08 | `55-records-after-run.png` | land on the stat tiles, then the top row | **67 users · 35 cards · 27 physical** |
| 1:08–1:10 | `87-records-next-step.png` | highlight the **Next step** column and its *Apply card* buttons | **Carry on from any row** |
| 1:10–1:12 | `47-history.png` → `48-history-detail.png` | cut, then zoom the stored request and response | **Every call, kept in full** |

### Scene 11 · It is yours to shape — 1:12–1:17

| Time | Shot | Move | On screen |
|---|---|---|---|
| 1:12–1:14 | `56-theme-menu.png` | highlight the accent swatches | **Your accent, your font** |
| 1:14–1:15 | `58-theme-custom-accent.png` | cross-dissolve, so the whole console repaints in one move | — |
| 1:15–1:17 | `61-dark-how-it-works.png` | dip through black into dark mode | **Light or dark. Both audited AA.** |

### Scene 12 · KonaRelay — 1:17–1:26

| Time | Shot | Move | On screen |
|---|---|---|---|
| 1:17–1:19 | `65-relay-open.png` | the mascot is clicked, the panel opens | **Meet KonaRelay** |
| 1:19–1:21 | `68-relay-thinking.png` | type on "give me the counts", then reveal the answer | **Ask about your own data** |
| 1:21–1:23 | `68-relay-thinking.png` | highlight *Thought for 63ms · 5 steps* and its bullets | **It shows its reasoning** |
| 1:23–1:24 | `69-relay-card-stock.png` | zoom the free-card count per service | **How many cards are left?** |
| 1:24–1:25 | `70-relay-error-code.png` | hold on the `003_027` explanation | **And what the errors mean** |
| 1:25–1:26 | `74-relay-unknown.png` | quick cut, highlight the one-line refusal | **It never guesses** |

`74-relay-unknown.png` — *"I do not know that one. I only cover this console."* — earns its second.
A QA tool that admits what it does not know is a selling point, not a weakness.

### Scene 13 · End card — 1:26–1:30

| Time | Shot | Move | On screen |
|---|---|---|---|
| 1:26–1:30 | end card on `#FBFBFC` | the KONA WEBVIEW mark draws itself; KonaRelay walks in from the right and waves | **KONA PLATE WebView Console** / *Six calls. Four targets. Twenty-one seconds.* / `python server.py` |

---

## 5. Voiceover script — 90 s, ~210 words

Calm, technical, unhurried. A senior engineer showing a colleague something good, not an advert.
Neutral or lightly Korean-accented English both work. Cue marks line up with the storyboard.

> **(0:00)** Testing KONA PLATE's WebView APIs used to mean six cURL commands, four sets of
> credentials, and copying an ID out of one response into the next.
>
> **(0:08)** This console does the chain for you. Register a user, register the bank account, check
> it, check the PG, apply for a card, register the card — each call feeding the next.
>
> **(0:14)** Burger King or iKuka. WebView V1 or V2. Four targets on one screen, each keeping its
> own session.
>
> **(0:20)** Pick a project, and the ASP ID, the access key and the card service IDs come straight
> from the KONA PLATE portal. Nobody pastes a key.
>
> **(0:29)** Edit the body as a form or as raw JSON — they stay in sync — and the fields that have
> to be unique on every send are regenerated for you.
>
> **(0:37)** Send. Two hundred OK. Zero-zero-zero, zero-zero-zero. Success.
>
> **(0:43)** Everything worth keeping is captured, and the next request fills itself in.
>
> **(0:48)** Or press one button and run the whole chain. Six calls. Twenty-one seconds. A real
> plastic card pulled from the portal — and when the API says that card is already mapped, it
> quietly takes the next one.
>
> **(1:06)** Every user, every card, every call — kept, searchable, exportable.
>
> **(1:18)** And KonaRelay answers questions about your own data, shows its working, and runs the
> flow for you when you ask in plain English.
>
> **(1:27)** The KONA PLATE WebView Console. Six calls, four targets, twenty-one seconds.

---

## 6. Export settings — and the build that already does this

**This video has been built.** `video/render.py` in this project renders the storyboard below
straight from `Product Shots` to `web/media/KONA-WebView-Console-demo.mp4` — 1920×1080, 30 fps,
19.5 MB, silent. The sign-in page at `/login.html` plays it from there. Change a caption or a time in `video/timeline.py` and run it again:

```powershell
python video/render.py --preview     # one checkable PNG per shot
python video/render.py               # the 90 s MP4, about five minutes
```

See `video/README.md`. The settings it uses, and what to match if you rebuild it elsewhere:

```
Container   MP4
Video       H.264 (High profile), 1920x1080, 30 fps
            CRF 21, ceiling 2600 kbps, keyframe every 2 s
Audio       AAC-LC, 128 kbps, 48 kHz, stereo  (not in the built file - see below)
Colour      Rec.709, full range off
Runtime     90 s
Result      19.5 MB silent, about 21 MB once sound is added - under Gmail's 25 MB limit
```

**The built file carries no audio.** The music and the voiceover in §3 and §5 have to be
recorded or licensed; once you have them, mux without touching the picture:

```bash
ffmpeg -i web/media/KONA-WebView-Console-demo.mp4 -i voice.wav -i music.wav \
  -filter_complex "[2:a]volume=-18dB[m];[1:a][m]amix=inputs=2:duration=first[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 128k -movflags +faststart \
  web/media/KONA-WebView-Console-demo.mp4.new
```

Swap the new file in, then delete the `<i>Silent: ...</i>` line from the figcaption in
`web/login.html`.

`-movflags +faststart` matters: without it Gmail's inline player has to download the whole file
before it will play. Both commands above set it.

---

## 7. Asset index — what is in `Product Shots`

81 captures, 3200×1800 (1600×900 at 2×), every one taken from the tool actually running against the
QA host `10.30.210.153:15890` and the portal `dev-qa.konapay.net:10444`.

| Range | What |
|---|---|
| `01`–`06` | the sign-in page: light, dark, KonaRelay in public mode and in flight, create-account |
| `10`–`13` | the console, the TARGET panel, all four affiliate × version combinations |
| `14`–`15` | the portal project list and a loaded project filling ASP ID + access key |
| `16`–`19` | the request panel: Form with AUTO tags, Raw JSON, Extra headers, variant pills |
| `20`–`24` | a live `200 OK · 000_000 Success`, the cURL and sent-header tabs, session chips |
| `25`–`32` | the other five modules, the Auto Recharge variants, the portal card fill |
| `33`–`38` | Run All: controls, selection, a run in flight, a finished run |
| `39`–`43` | How It Works: idle, playing, finished, the diagram alone, a pinned step |
| `44`–`49` | Records with its stat tiles and filter, History with a row open, Settings |
| `50`–`54` | **the full chain, green: "All modules passed — 6/6 modules in 21.7s"** |
| `55` | Records with that run at the top, marked *Physical / Plastic Card · Complete* |
| `56`–`59` | the Theme menu and a custom accent repainting the console |
| `60`–`64` | dark mode: module page, How It Works, Records, Run All, KonaRelay |
| `65`–`81` | KonaRelay: the panel, live counts, the reasoning trace, card stock, error codes, recent runs, the honest "I do not know that one" |
| `82`–`87` | session chips after a full chain, a resolved `{{userId}}`, the sidebar, the Next step column |

### Hero frames, if you only use five

1. `53-run-all-complete.png` — six green rows and the 6/6 summary
2. `41-how-it-works-finished.png` — the whole chain as a diagram
3. `20-response-200-success.png` — a real 200 with `000_000 Success`
4. `68-relay-thinking.png` — the agent, its reasoning trace and live counts
5. `55-records-after-run.png` — 67 users, 35 cards, the ledger

---

## 8. Things not to do

* **Do not invent numbers.** Every figure on screen — 67 users, 21.7 s, 4618 ms, 6 card services,
  `userId 50001170898` — is real and comes from a capture. If a shot is re-staged, keep its numbers.
* **Do not show a failing run.** `37-run-all-finished.png` contains a genuine "no unused ACTIVE
  card" guard message. It is honest engineering and good documentation, but it is not a demo frame.
* **Do not blur or redact the access key and ASP ID.** They are QA credentials on a private network
  and they are what makes the portal-load beat land. (Say so to the video tool, or it will blur them
  on instinct.)
* **Do not crop KonaRelay out** of the frame to tidy up a composition.
* **Do not add stock footage** of people at laptops, server rooms or glowing networks. Every frame
  is the product.
* **Do not use a Postman screenshot** as the "before" — show nothing at all, and let the voiceover
  carry the before.
