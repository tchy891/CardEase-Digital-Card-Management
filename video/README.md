# video/ — the demo video build

Renders `../web/media/KONA-WebView-Console-demo.mp4` from the captures in
`../Product Shots`, following the storyboard in `../VIDEO-PROMPT.md`.

That is also where the sign-in page plays it from, so a rebuild is live on the next page load —
`web/login.html` embeds it and `server.py` serves it with byte-range support.

Nothing is generated or imagined. Every frame is a crop of a real screenshot of the console
running against the QA host, moved, highlighted and captioned.

```powershell
python video/render.py --preview        # one checkable PNG per shot, with a 10 % grid
python video/render.py --at 21:1.5      # one moment inside shot 21, for timing a reveal
python video/render.py                  # the 90 s MP4  (about 5 minutes)
```

| | |
|---|---|
| Output | `web/media/KONA-WebView-Console-demo.mp4`, 1920×1080, 30 fps, H.264 High, `+faststart` |
| Size | **19.5 MB** — attaches to a Gmail message, which caps at 25 MB |
| Audio | **none.** The clip is silent; see *Adding sound* below |
| Needs | Python with Pillow, and ffmpeg (`winget install Gyan.FFmpeg`) |

## The two files

* **`timeline.py`** — the storyboard as data: 38 shots, one dict each. This is the file to edit.
* **`render.py`** — the camera. Plates, easing, highlights, masks, captions, cursor, the encode.

## Changing something

Every shot is a dict in `timeline.py`:

```python
S.append(shot("6 send", "20-response-200-success.png", 37.0, 40.0, fade_in=0.12,
              frame0=(0.74, 0.30, 1.42), frame1=(0.74, 0.33, 1.48),
              caption="200 OK · 4618 ms", cap_at=0.3,
              highlights=[{"rect": (0.596, 0.140, 0.650, 0.176), "at": 0.15}]))
```

| Key | Meaning |
|---|---|
| `t0`, `t1` | where the shot sits in the 90 s, in seconds |
| `frame0`, `frame1` | the camera at the shot's start and end: `(cx, cy, scale)`, normalised to **the capture's own frame**. `scale` 1.0 is the whole capture, 2.0 is half of it. Eased out, so the move settles rather than stops |
| `fade_in` | seconds of cross-dissolve from the shot before. Leave it out for a hard cut |
| `caption`, `cap_at`, `cap_out`, `cap_pos` | the burned-in caption, when it appears, when it leaves, and `"top"` if the bottom-left is busy |
| `highlights` | the product's own focus ring. `rect` is `(x0, y0, x1, y1)` in the capture's coordinates; `at` is when it draws, `hold` how long before it fades |
| `masks` | cover part of the capture with its own panel colour until `until` seconds — this is how the six green rows arrive one at a time, and how the session chips land |
| `cursor` | `from`/`to` in **video-frame** coordinates, with `click` for the ripple |

Rectangles are read straight off a screenshot: open it, note the fraction across and down, type
it in. `--preview` draws a 10 % grid over every shot so a wrong one is obvious, and
`--at <shot>:<seconds>` renders any single moment, which is how the reveal timings were set.

Sizes are **measured, not guessed** where it matters: the six result rows in
`53-run-all-complete.png` and the three chip bands in `83-session-panel.png` were found by
searching those captures for the console's own `--ok` green and `--surface-2` blue.

## A capture that is not 16:9

Most captures are full screens, 3200×1800. Some are panel crops — `83-session-panel.png` is
2576×482, `17-request-raw-json.png` is 1272×1564. `render.py` lays those on the console's own
page colour as a card, with the shadow the product uses, so they read as deliberate detail shots.
Coordinates still refer to the capture itself, so nothing changes when you type a rectangle in.

## Adding sound

The clip is silent on purpose: the music and the voiceover in `../VIDEO-PROMPT.md` §3 and §5 are
not mine to generate. Record or licence them, then mux without re-encoding the picture:

```bash
ffmpeg -i web/media/KONA-WebView-Console-demo.mp4 -i voice.wav -i music.wav \
  -filter_complex "[2:a]volume=-18dB[m];[1:a][m]amix=inputs=2:duration=first[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 128k -movflags +faststart \
  web/media/KONA-WebView-Console-demo.mp4.new
```

Then swap it in and delete the `<i>Silent: ...</i>` line from the figcaption in `web/login.html`.

128 kbps of AAC over 90 s adds about 1.4 MB, so the result still lands near 21 MB.

## If the file comes out too big

`render.py` reports the size and whether it fits. The encode is CRF 21 with a 2600 kbps ceiling;
raise the CRF to shrink it:

```powershell
python video/render.py --crf 24
```

## Rebuilding the screenshots

The captures were taken by driving the console with Playwright against the live QA host and the
KONA PLATE portal. They are checked in under `../Product Shots` with `INDEX.md` describing each
one. If the UI changes, re-capture that screen at a **1600×900 window, 2× device pixel ratio**
(so 3200×1800) and keep the filename — the timeline refers to files by name.
