"""The storyboard from VIDEO-PROMPT.md, as data.

Coordinates are normalised to the *capture's own* frame (0..1), not to the video frame, so a
rectangle read off a screenshot can be typed in directly. `frame0`/`frame1` are (cx, cy, scale)
camera positions; scale 1.0 is the whole capture, 2.0 is half of it.

Times inside a shot (`at`, `until`, `cap_at`) are seconds from that shot's own start.
"""

SURFACE = (255, 255, 255)
GROUND = (251, 251, 252)


def shot(scene, src, t0, t1, **kw):
    s = {"scene": scene, "src": src, "t0": t0, "t1": t1}
    s.update(kw)
    s.setdefault("frame0", (0.5, 0.5, 1.0))
    return s


def build():
    S = []

    # ---------------------------------------------------------------- 1 · the hook
    S.append(shot("1 hook", "01-signin-light.png", 0.0, 3.0,
                  frame0=(0.5, 0.46, 1.08), frame1=(0.5, 0.46, 1.0),
                  title="KONA PLATE WebView Console", title_at=0.3, title_y=790))
    S.append(shot("1 hook", "05-signin-relay-flying.png", 3.0, 6.0, fade_in=0.45,
                  frame0=(0.5, 0.48, 1.02), frame1=(0.5, 0.48, 1.09),
                  caption="Run your WebView APIs without the copy-paste.", cap_at=0.3))

    # ---------------------------------------------------------------- 2 · the chain
    S.append(shot("2 chain", "39-how-it-works-idle.png", 6.0, 9.0, fade_in=0.3,
                  frame0=(0.36, 0.40, 1.55), frame1=(0.80, 0.40, 1.55),
                  caption="Six chained API calls", cap_at=0.3))
    S.append(shot("2 chain", "41-how-it-works-finished.png", 9.0, 12.0, fade_in=0.35,
                  frame0=(0.58, 0.43, 1.46), frame1=(0.58, 0.45, 1.38),
                  caption="Each one feeds the next", cap_at=0.3, cap_pos="top",
                  highlights=[
                      {"rect": (0.203, 0.580, 0.296, 0.617), "at": 0.35, "hold": 2.2},
                      {"rect": (0.336, 0.580, 0.430, 0.617), "at": 0.65, "hold": 1.9},
                      {"rect": (0.470, 0.580, 0.563, 0.617), "at": 0.95, "hold": 1.6},
                      {"rect": (0.738, 0.580, 0.832, 0.617), "at": 1.25, "hold": 1.3},
                      {"rect": (0.871, 0.580, 0.965, 0.617), "at": 1.55, "hold": 1.0},
                  ]))

    # ---------------------------------------------------------------- 3 · four targets
    S.append(shot("3 targets", "10-console-user-registration.png", 12.0, 15.0, fade_in=0.35,
                  frame0=(0.5, 0.5, 1.0), frame1=(0.5, 0.47, 1.05),
                  caption="One console. Every module.", cap_at=0.3))
    S.append(shot("3 targets", "12-target-ikuka.png", 15.0, 17.0, fade_in=0.2,
                  frame0=(0.5, 0.5, 1.0), frame1=(0.5, 0.5, 1.04),
                  caption="Burger King · iKuka", cap_at=0.2,
                  highlights=[{"rect": (0.085, 0.165, 0.255, 0.285), "at": 0.25}]))
    S.append(shot("3 targets", "13-target-bk-v2.png", 17.0, 19.0, fade_in=0.2,
                  frame0=(0.5, 0.5, 1.0), frame1=(0.5, 0.5, 1.04),
                  caption="V1 · V2 — four targets", cap_at=0.2,
                  highlights=[{"rect": (0.085, 0.295, 0.190, 0.405), "at": 0.25}]))

    # ---------------------------------------------------------------- 4 · the portal
    S.append(shot("4 portal", "14-project-dropdown.png", 19.0, 23.0, fade_in=0.3,
                  frame0=(0.5, 0.5, 1.0), frame1=(0.5, 0.5, 1.06),
                  caption="Pick a portal project", cap_at=0.3,
                  highlights=[{"rect": (0.085, 0.425, 0.885, 0.525), "at": 0.4}]))
    S.append(shot("4 portal", "15-project-loaded-asp-key.png", 23.0, 26.0, fade_in=0.3,
                  frame0=(0.47, 0.52, 1.42), frame1=(0.45, 0.55, 1.58),
                  caption="ASP ID and access key, loaded", cap_at=0.3,
                  highlights=[
                      {"rect": (0.298, 0.705, 0.448, 0.805), "at": 0.4, "hold": 2.2},
                      {"rect": (0.448, 0.705, 0.692, 0.805), "at": 1.2, "hold": 1.4},
                  ]))
    S.append(shot("4 portal", "15-project-loaded-asp-key.png", 26.0, 28.0,
                  frame0=(0.35, 0.40, 1.85), frame1=(0.35, 0.40, 1.98),
                  caption="ASP · OASL key · 6 card services", cap_at=0.2))

    # ---------------------------------------------------------------- 5 · the request
    S.append(shot("5 request", "20-response-200-success.png", 28.0, 31.0, fade_in=0.3,
                  frame0=(0.33, 0.47, 1.85), frame1=(0.33, 0.50, 1.95),
                  caption="Regenerated every send", cap_at=0.3,
                  highlights=[
                      {"rect": (0.203, 0.425, 0.232, 0.457), "at": 0.4},
                      {"rect": (0.220, 0.475, 0.254, 0.505), "at": 0.8},
                  ]))
    S.append(shot("5 request", "17-request-raw-json.png", 31.0, 33.0, fade_in=0.35,
                  frame0=(0.5, 0.40, 1.55), frame1=(0.5, 0.46, 1.70),
                  caption="Form or raw JSON — in sync", cap_at=0.2))
    S.append(shot("5 request", "18-request-extra-headers.png", 33.0, 34.2, fade_in=0.2,
                  frame0=(0.5, 0.48, 1.48), frame1=(0.5, 0.48, 1.58),
                  caption="Your own headers", cap_at=0.1))
    S.append(shot("5 request", "20-response-200-success.png", 34.2, 35.0, fade_in=0.2,
                  frame0=(0.37, 0.16, 2.0), frame1=(0.37, 0.16, 2.1),
                  caption="Three cURLs, one page", cap_at=0.05))

    # ---------------------------------------------------------------- 6 · a live call
    S.append(shot("6 send", "20-response-200-success.png", 35.0, 37.0, fade_in=0.25,
                  frame0=(0.34, 0.82, 1.55), frame1=(0.30, 0.90, 1.65),
                  cursor={"from": (0.70, 0.32), "to": (0.385, 0.915), "at": 0.1, "dur": 1.1,
                          "click": 1.3}))
    S.append(shot("6 send", "20-response-200-success.png", 37.0, 40.0, fade_in=0.12,
                  frame0=(0.74, 0.30, 1.42), frame1=(0.74, 0.33, 1.48),
                  caption="200 OK · 4618 ms", cap_at=0.3,
                  highlights=[{"rect": (0.596, 0.140, 0.650, 0.176), "at": 0.15}]))
    S.append(shot("6 send", "20-response-200-success.png", 40.0, 42.0,
                  frame0=(0.68, 0.46, 2.1), frame1=(0.68, 0.46, 2.25),
                  caption="000_000 Success", cap_at=0.2,
                  highlights=[{"rect": (0.608, 0.438, 0.752, 0.497), "at": 0.25}]))

    # ---------------------------------------------------------------- 7 · nothing retyped
    S.append(shot("7 session", "83-session-panel.png", 42.0, 45.0, fade_in=0.3,
                  frame0=(0.5, 0.5, 1.02), frame1=(0.46, 0.5, 1.10),
                  caption="Captured into the session", cap_at=1.6,
                  masks=[
                      {"rect": (0.015, 0.250, 0.985, 0.780), "until": 0.45, "colour": SURFACE},
                      {"rect": (0.015, 0.412, 0.985, 0.780), "until": 0.95, "colour": SURFACE},
                      {"rect": (0.015, 0.574, 0.985, 0.780), "until": 1.45, "colour": SURFACE},
                  ]))
    S.append(shot("7 session", "85-request-with-placeholder.png", 45.0, 47.0, fade_in=0.3,
                  frame0=(0.5, 0.5, 1.02), frame1=(0.5, 0.5, 1.08),
                  caption="{{userId}} resolves itself", cap_at=0.2))

    # ---------------------------------------------------------------- 8 · run all
    S.append(shot("8 runall", "50-run-all-ready.png", 47.0, 50.0, fade_in=0.35,
                  frame0=(0.52, 0.34, 1.22), frame1=(0.47, 0.42, 1.28),
                  caption="Run All Modules", cap_at=1.6,
                  highlights=[
                      {"rect": (0.238, 0.348, 0.892, 0.410), "at": 0.3, "hold": 1.2},
                      {"rect": (0.190, 0.543, 0.291, 0.587), "at": 1.6},
                  ]))
    S.append(shot("8 runall", "52-run-all-live.png", 50.0, 52.0, fade_in=0.25,
                  frame0=(0.56, 0.62, 1.20), frame1=(0.56, 0.68, 1.22)))
    S.append(shot("8 runall", "53-run-all-complete.png", 52.0, 57.0, fade_in=0.25,
                  frame0=(0.58, 0.74, 1.22), frame1=(0.58, 0.80, 1.24),
                  caption="200 Success × 6", cap_at=3.4, cap_pos="top",
                  masks=[
                      {"rect": (0.191, 0.711, 0.985, 1.0), "until": 0.6, "colour": SURFACE},
                      {"rect": (0.191, 0.761, 0.985, 1.0), "until": 1.2, "colour": SURFACE},
                      {"rect": (0.191, 0.811, 0.985, 1.0), "until": 1.8, "colour": SURFACE},
                      {"rect": (0.191, 0.861, 0.985, 1.0), "until": 2.4, "colour": SURFACE},
                      {"rect": (0.191, 0.911, 0.985, 1.0), "until": 3.0, "colour": SURFACE},
                      {"rect": (0.191, 0.960, 0.985, 1.0), "until": 3.5, "colour": SURFACE},
                  ]))
    S.append(shot("8 runall", "54-run-all-results.png", 57.0, 59.0, fade_in=0.3,
                  frame0=(0.5, 0.50, 1.05), frame1=(0.5, 0.62, 1.14),
                  caption="All modules passed — 6/6 in 21.7s", cap_at=0.3, cap_pos="top",
                  highlights=[{"rect": (0.012, 0.858, 0.988, 0.992), "at": 0.35}]))

    # ---------------------------------------------------------------- 9 · real cards
    S.append(shot("9 cards", "31-card-registration-portal-fill.png", 59.0, 62.0, fade_in=0.35,
                  frame0=(0.41, 0.78, 1.95), frame1=(0.41, 0.80, 2.08),
                  caption="A real ACTIVE card, from the portal", cap_at=0.3, cap_pos="top",
                  highlights=[{"rect": (0.183, 0.768, 0.578, 0.948), "at": 0.5}]))
    S.append(shot("9 cards", "54-run-all-results.png", 62.0, 65.0, fade_in=0.3,
                  frame0=(0.5, 0.50, 1.05), frame1=(0.5, 0.58, 1.14),
                  caption="003_027? It retries itself.", cap_at=0.3, cap_pos="top",
                  highlights=[{"rect": (0.012, 0.736, 0.988, 0.850), "at": 0.35}]))

    # ---------------------------------------------------------------- 10 · kept
    S.append(shot("10 records", "55-records-after-run.png", 65.0, 68.0, fade_in=0.35,
                  frame0=(0.44, 0.25, 1.42), frame1=(0.46, 0.32, 1.38),
                  caption="67 users · 35 cards · 27 physical", cap_at=0.3,
                  highlights=[
                      {"rect": (0.190, 0.162, 0.570, 0.215), "at": 0.3, "hold": 1.4},
                      {"rect": (0.190, 0.333, 0.980, 0.395), "at": 1.6},
                  ]))
    S.append(shot("10 records", "55-records-after-run.png", 68.0, 70.0, fade_in=0.25,
                  frame0=(0.84, 0.55, 1.45), frame1=(0.86, 0.55, 1.55),
                  caption="Carry on from any row", cap_at=0.2,
                  highlights=[{"rect": (0.900, 0.280, 0.985, 0.865), "at": 0.3}]))
    S.append(shot("10 records", "48-history-detail.png", 70.0, 72.0, fade_in=0.3,
                  frame0=(0.5, 0.55, 1.08), frame1=(0.5, 0.60, 1.18),
                  caption="Every call, kept in full", cap_at=0.2))

    # ---------------------------------------------------------------- 11 · theme
    S.append(shot("11 theme", "56-theme-menu.png", 72.0, 74.0, fade_in=0.3,
                  frame0=(0.80, 0.30, 1.55), frame1=(0.80, 0.33, 1.62),
                  caption="Your accent, your font", cap_at=0.2))
    S.append(shot("11 theme", "58-theme-custom-accent.png", 74.0, 75.2, fade_in=0.7,
                  frame0=(0.80, 0.33, 1.62), frame1=(0.72, 0.36, 1.50)))
    S.append(shot("11 theme", "61-dark-how-it-works.png", 75.2, 77.0, fade_in=0.5,
                  frame0=(0.5, 0.48, 1.04), frame1=(0.5, 0.48, 1.10),
                  caption="Light or dark. Both audited AA.", cap_at=0.2))

    # ---------------------------------------------------------------- 12 · KonaRelay
    S.append(shot("12 relay", "65-relay-open.png", 77.0, 79.0, fade_in=0.4,
                  frame0=(0.80, 0.52, 1.25), frame1=(0.82, 0.52, 1.38),
                  caption="Meet KonaRelay", cap_at=0.2))
    S.append(shot("12 relay", "68-relay-thinking.png", 79.0, 81.0, fade_in=0.25,
                  frame0=(0.86, 0.60, 1.50), frame1=(0.86, 0.62, 1.58),
                  caption="Ask about your own data", cap_at=0.2,
                  highlights=[{"rect": (0.772, 0.560, 0.970, 0.750), "at": 0.4}]))
    S.append(shot("12 relay", "68-relay-thinking.png", 81.0, 83.0,
                  frame0=(0.855, 0.39, 1.75), frame1=(0.855, 0.42, 1.85),
                  caption="It shows its reasoning", cap_at=0.2,
                  highlights=[{"rect": (0.770, 0.328, 0.905, 0.370), "at": 0.3}]))
    S.append(shot("12 relay", "69-relay-card-stock.png", 83.0, 84.2, fade_in=0.25,
                  frame0=(0.86, 0.52, 1.50), frame1=(0.86, 0.56, 1.58),
                  caption="How many cards are left?", cap_at=0.1))
    S.append(shot("12 relay", "70-relay-error-code.png", 84.2, 85.4, fade_in=0.25,
                  frame0=(0.86, 0.52, 1.50), frame1=(0.86, 0.56, 1.58),
                  caption="And what the errors mean", cap_at=0.1))
    S.append(shot("12 relay", "74-relay-unknown.png", 85.4, 86.6, fade_in=0.25,
                  frame0=(0.86, 0.52, 1.50), frame1=(0.86, 0.56, 1.58),
                  caption="It never guesses", cap_at=0.1))

    # ---------------------------------------------------------------- 13 · end card
    S.append({"scene": "13 end", "src": None, "card": True, "t0": 86.6, "t1": 90.0,
              "fade_in": 0.5, "bg": GROUND,
              "title": "KONA PLATE WebView Console",
              "subtitle": "Six calls. Four targets. Twenty-one seconds.",
              "footer": "python server.py",
              "title_y": 470,
              "stamps": [
                  ("10-console-user-registration.png", (0.010, 0.015, 0.136, 0.070),
                   (96, 165, 2.55)),
                  ("10-console-user-registration.png", (0.922, 0.868, 0.980, 0.982),
                   (1360, 430, 2.2)),
              ]})

    return S
