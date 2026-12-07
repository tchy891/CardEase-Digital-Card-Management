# tests

Nine offline harnesses. No test framework, no install — Node and Python only.

They check `../src` by default. Point them at a live checkout with `KONA_SRC`:

```bash
node topics_test.js
KONA_SRC="D:/Project Claude/KonaPlateWebview" node topics_test.js
python -I -X utf8 audit.py
```

| File | Checks | Expected output |
|---|---|---|
| `dom_smoke.js` | Boots `assistant.js` against a stub DOM — catches runtime errors a parser cannot | `booted with no runtime error`, `elements created: 9/9`, `window.KonaRelay: ready` |
| `agent_test.js` | Intent routing over 30 phrasings, entity extraction, slot plans | `routing: 29/30 correct` |
| `topics_test.js` | Duplicate ids, follow-up links, page jumps, every answer renders, starters exist | `failures: 0` |
| `contrast.js` | WCAG AA for every text/background pair in both themes | `below AA: 0` in both |
| `audit.py` | Every module × affiliate × version: endpoints, `tcIdList` isolation, roles, Run All defaults | `NO PROBLEMS FOUND` |
| `overlap_check.py` | Diagram text leaving its box | `0 problem(s)` |
| `flow_audit.py` | Diagram ids and CSS classes | `missing from the page: none` |
| `flow_render.js` | Renders the diagram SVG to `%TEMP%/kona_flow` | valid XML |
| `video_test.js` | Every frame of the MP4 clip against a mock canvas | `bad values: none` |

Run them all:

```bash
for f in topics_test.js agent_test.js contrast.js dom_smoke.js flow_render.js video_test.js; do node $f; done
for f in audit.py flow_audit.py overlap_check.py; do python -I -X utf8 $f; done
```

## One side effect

`audit.py` imports `src/core`, so running it recreates `src/core/__pycache__/`. That is harmless
and already covered by `src/.gitignore`. Delete it if you are about to copy `src/` somewhere.

## Two notes

**`agent_test.js` reports 29/30, and that is correct.** `"how do i run the flow"` lands on a
neighbouring how-to topic instead of the expected one. Both are explanations; neither runs
anything. A how-to must never execute — see `../08-konarelay.md`.

**`flow_audit.py` reports `flowtop` as unstyled.** It is a grouping `<g>` with no rule of its
own. Expected.

## Why `dom_smoke.js` exists

The whole assistant once vanished from the page because of `if (built) return;` where `built`
was never declared. Under `"use strict"` that throws at runtime; `node --check` passes it, because
the syntax is fine. Every check in place at the time was a parser check. This one executes the
file, builds the DOM and confirms all nine elements plus `window.KonaRelay` exist.
