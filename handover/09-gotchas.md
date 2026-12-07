# 09 — Gotchas

Each of these cost real time. The symptom is given first, because that is how you will meet it
again.

---

## Portal and API

### `serviceList` must be a list of objects
**Symptom:** `POST /api/test-data/card/list` returns a bare `422` with no message, and the card
endpoint looks broken.
**Cause:** the body needs `[{"serviceId": "000187000010000"}]`. Plain strings — or objects keyed
`cardServiceId` — are rejected silently.

### The portal's project filter is case-sensitive on the e-mail
**Symptom:** `GET /api/project?userEmail=Kona2@…` returns zero projects for an account that
clearly has 25.
**Fix:** lowercase it. `core/card_source.py` does this on every call.

### `X-KM-Accept-Language` is mandatory
**Symptom:** every portal call fails with `30_999_028 Required Header is missing` and no clue
which header.

### OASL, never OMCS
Two keys sit on the Credentials tab. **OASL** is the WebView/OpenAPI key — verified against both
configured projects. **OMCS** belongs to another service entirely. Picking the wrong one gives
plausible-looking failures.

### The project list carries no `aspId`
`GET /api/project` does not return it, so classifying 25 projects by affiliate needs one
`details` call each. They run in a small thread pool and are cached for 10 minutes; the first
load of an affiliate takes ~5 s.

---

## Cards

### ACTIVE does not mean free — the whole `003_027` story
**Symptom:** `003_027 User is already mapped to card` over and over, on cards the portal lists
as ACTIVE.
**Cause:** the portal keeps showing a card as ACTIVE after it has been handed out. Status alone
cannot tell you what is spent.
**Three layers of fix:** every card this tool sends is written to `used_cards.json` and never
offered again; a card that still answers `003_027` is swapped for the next free one
automatically (up to `maxCardAttempts`); the retry is reported in the response note. One real run
walked five already-mapped cards before succeeding.

### Never substitute a card from another service
If no ACTIVE card is free for the service the card was applied on, the fetch **stops** and names
the services that do have cards. Handing back any other card registers the wrong product and the
mistake surfaces much later.

---

## Timing

### The ARS record is not visible immediately
**Symptom:** Bank Account Inquiry answers `200` with every field `null`, so `bankCode` is empty,
so PG Info sends a literal `{{bankCode}}` and fails `000_015`.
**Fix:** the Settle pause (8 s) after step 2, plus a few inquiry retries, plus the placeholder
guard as a backstop.

---

## Code traps

### `set_by_path` creates the key
**Symptom:** a body that must not contain `ci` gets one anyway.
**Cause:** `apply_random_fields` writes by path and creates what is missing. Listing a field in
`randomize` that the body does not have **adds** it. The Without CI variants list only `loginId`
and `email`.

### A wrong access key answers 404, not 401
**Symptom:** every module returns `404` and you go looking for a broken path or a renamed
endpoint.
**Cause:** the gateway rejects an unrecognised access key by not routing the request at all.
The URL is fine. Confirmed during the cold start of this bundle: the same request returned
`404` with a placeholder key and `200 000_000 Success.` with a real one.
**Check first:** did you replace `REPLACE_WITH_YOUR_ACCESS_KEY` in all four places?

### A literal placeholder reads as a length error
`000_015` almost always means an unresolved `{{...}}` went out, not a field-length problem.

### Strict mode turns a typo into a blank screen
**Symptom:** the whole assistant widget vanished — no mascot, no panel, no error anyone noticed.
**Cause:** `if (built) return;` where `built` was never declared. Under `"use strict"` reading an
undeclared name throws, and `node --check` cannot catch it — the syntax is valid.
**Fix, and the lesson:** `tests/dom_smoke.js` boots the file against a stub DOM. Every check
before it was a *parser* check.

### SVG presentation attributes do not read `var()`
`fill="var(--brand)"` silently does nothing. Use `style="fill:var(--brand)"`. The mascot's
theming depends on this.

### Global `input:focus` leaks into a custom field
**Symptom:** a second box drawn inside the chat composer, but only while focused.
**Cause:** the console styles every `input` with a focus `box-shadow`. Clearing `border` was not
enough — the shadow draws a ring. Clear `box-shadow`, `outline`, `border` and `border-radius` in
the normal, hover **and** focus states.

### A fixed panel anchored to a draggable thing
Anchoring the chat panel above the mascot made it shrink as the mascot moved up. Fix the **size**
and move the **position**: clamp so it always fits, overlapping rather than shrinking.

---

## Environment

### Stale listener processes serve old code
**Symptom:** a change is verified in the file, the file is served correctly, and the behaviour is
still old. Worse: a fix "does not work" and you go looking in the wrong place.
**Cause:** several `python server.py` processes alive at once; the oldest still owns the port.
**Fix:** find the PID that owns 8770, stop that one, then confirm the port is free before
starting a new one. Four stale processes were found once, the live one 40 minutes old.

### `/api/config/reload` does not reload code
It re-reads `config.json` only. A change to `server.py` needs a restart. This wasted a
verification cycle: the grouping feature "did not work" because the running process predated it.

### UTF-8 and the shell
Korean values (`기충종`, `카카오뱅크`, `이지혜`) and `·` corrupt when written through a shell
heredoc. Write them through a UTF-8 file, or copy them from existing config values, and verify
with code points afterwards.

### Backslashes vanish in heredocs
Regexes written as `\b` or `\n` inside a shell heredoc arrive with the backslash eaten — `\b`
becomes a literal backspace character. Build such strings with `chr(92)`, use `new RegExp("…")`,
or write the file with a file-writing tool instead of the shell.

---

## Hosting

### The API is on a private address
`10.30.210.153` is RFC1918 — it exists only inside KONA's network. **No cloud host can ever
reach it.** Static files deploy fine; the data does not follow. A hosted page must call a
`server.py` running on a machine inside that network, which also means mixed content
(HTTPS page → HTTP localhost) and Private Network Access preflights.

### Never wildcard the CORS allow-list
`*.vercel.app` would let anyone who publishes there drive this server and use its access keys.
Wildcard support was removed from the code, not just from the config.
