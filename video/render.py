"""Render the KONA PLATE WebView Console demo video from the captures in Product Shots.

    python video/render.py --preview     one PNG per shot, with a coordinate grid, for checking
    python video/render.py               the full 90 s MP4

Everything on screen comes from a real capture. Nothing here invents a number, a label or a
screen; it crops, moves, highlights and captions what the tool actually showed.

The timeline lives in video/timeline.py. Change a caption, a rectangle or a time there and run
this again - the build is repeatable and takes about two minutes.
"""

import argparse
import math
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SHOTS = os.path.join(ROOT, "Product Shots")
PREVIEW = os.path.join(HERE, "preview")

sys.path.insert(0, HERE)
import timeline as TL                                             # noqa: E402

OUT_W, OUT_H = 1920, 1080
FPS = 30

# the console's own palette - web/styles.css
BRAND = (20, 159, 255)
ACCENT = (10, 111, 184)
INK = (15, 60, 75)
TEAL = (57, 191, 211)
GROUND = (251, 251, 252)
SURFACE = (255, 255, 255)
MUTED = (85, 115, 127)

FONT_DIR = r"C:\Windows\Fonts"
F_BOLD = os.path.join(FONT_DIR, "segoeuib.ttf")
F_REG = os.path.join(FONT_DIR, "segoeui.ttf")
F_MONO = os.path.join(FONT_DIR, "consolab.ttf")

PLATE_W, PLATE_H = 3200, 1800

_fonts = {}
_images = {}
_order = []
_plates = {}
_plate_order = []


def font(path, size):
    key = (path, size)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(path, size)
    return _fonts[key]


def source(name):
    """Load a capture, keeping only a few in memory - they are 3200x1800 apiece."""
    if name not in _images:
        _images[name] = Image.open(os.path.join(SHOTS, name)).convert("RGB")
        _order.append(name)
        while len(_order) > 5:
            _images.pop(_order.pop(0), None)
    return _images[name]


def plate(name):
    """Every capture becomes one 3200x1800 plate, so the camera has a single geometry.

    A full-screen capture already is 16:9 and is used as it stands. A panel crop is laid on
    the console's own page colour as a card, with the soft shadow the product uses - which is
    what makes a 2576x482 session strip read as a deliberate detail shot rather than a mistake.

    Returns (image, place) where place is where the capture itself landed on the plate, so a
    rectangle given in the capture's own coordinates can be found again.
    """
    if name in _plates:
        return _plates[name]
    img = source(name)
    w, h = img.size
    if abs(w / h - PLATE_W / PLATE_H) < 0.01:
        made = (img.resize((PLATE_W, PLATE_H), Image.LANCZOS) if (w, h) != (PLATE_W, PLATE_H)
                else img.copy())
        place = (0, 0, PLATE_W, PLATE_H)
    else:
        max_w, max_h = PLATE_W * 0.86, PLATE_H * 0.80
        k = min(max_w / w, max_h / h)
        sw, sh = int(round(w * k)), int(round(h * k))
        ox, oy = (PLATE_W - sw) // 2, (PLATE_H - sh) // 2
        canvas = Image.new("RGB", (PLATE_W, PLATE_H), GROUND)
        shade = Image.new("L", (PLATE_W, PLATE_H), 0)
        ImageDraw.Draw(shade).rounded_rectangle(
            (ox + 6, oy + 18, ox + sw + 6, oy + sh + 26), radius=26, fill=60)
        shade = shade.filter(ImageFilter.GaussianBlur(26))
        canvas.paste(Image.new("RGB", (PLATE_W, PLATE_H), INK), (0, 0), shade)
        card = img.resize((sw, sh), Image.LANCZOS)
        mask = Image.new("L", (sw, sh), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw - 1, sh - 1), radius=20, fill=255)
        canvas.paste(card, (ox, oy), mask)
        made, place = canvas, (ox, oy, sw, sh)
    _plates[name] = (made, place)
    _plate_order.append(name)
    while len(_plate_order) > 5:
        _plates.pop(_plate_order.pop(0), None)
    return _plates[name]


def on_plate(place, r):
    """A rect in the capture's own normalised coordinates -> the plate's."""
    ox, oy, sw, sh = place
    return ((ox + r[0] * sw) / PLATE_W, (oy + r[1] * sh) / PLATE_H,
            (ox + r[2] * sw) / PLATE_W, (oy + r[3] * sh) / PLATE_H)


def point_on_plate(place, cx, cy):
    ox, oy, sw, sh = place
    return (ox + cx * sw) / PLATE_W, (oy + cy * sh) / PLATE_H


# --------------------------------------------------------------------------- easing
def ease_out(t):
    return 1 - (1 - t) ** 3


def ease_in_out(t):
    return 3 * t * t - 2 * t * t * t


def lerp(a, b, t):
    return a + (b - a) * t


# --------------------------------------------------------------------------- framing
def frame_of(img, box, t):
    """Crop the capture to a 16:9 window and scale it to 1920x1080.

    box is (cx, cy, scale) in normalised image coordinates; scale 1.0 is the whole frame.
    """
    iw, ih = img.size
    cx, cy, scale = box
    cw, ch = iw / scale, ih / scale
    x0 = cx * iw - cw / 2
    y0 = cy * ih - ch / 2
    x0 = max(0, min(iw - cw, x0))
    y0 = max(0, min(ih - ch, y0))
    crop = img.crop((int(round(x0)), int(round(y0)),
                     int(round(x0 + cw)), int(round(y0 + ch))))
    if crop.size != (OUT_W, OUT_H):
        crop = crop.resize((OUT_W, OUT_H), Image.LANCZOS)
    return crop, (x0, y0, cw, ch)


def to_screen(rect, window, img_size):
    """A normalised image rect -> pixel rect in the rendered 1920x1080 frame."""
    iw, ih = img_size
    x0, y0, cw, ch = window
    sx, sy = OUT_W / cw, OUT_H / ch
    return (round((rect[0] * iw - x0) * sx), round((rect[1] * ih - y0) * sy),
            round((rect[2] * iw - x0) * sx), round((rect[3] * ih - y0) * sy))


# --------------------------------------------------------------------------- overlays
def rounded(draw, box, radius, outline, width, fill=None):
    draw.rounded_rectangle(box, radius=radius, outline=outline, width=width, fill=fill)


def draw_highlight(frame, box, alpha, grow):
    """The product's own focus ring: a 4 px brand-blue rounded rect with a soft glow."""
    if alpha <= 0.01:
        return frame
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    w, h = (x1 - x0) * grow, (y1 - y0) * grow
    box = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
    layer = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, (pad, a) in enumerate(((16, 0.07), (11, 0.10), (6, 0.16))):
        rounded(d, (box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad),
                18 + pad, (*BRAND, int(255 * a * alpha)), 10)
    rounded(d, box, 16, (*BRAND, int(255 * alpha)), 5)
    return Image.alpha_composite(frame.convert("RGBA"), layer).convert("RGB")


def draw_mask(frame, boxes):
    """Cover part of the capture with its own panel colour, so content can be revealed."""
    if not boxes:
        return frame
    d = ImageDraw.Draw(frame)
    for box, colour in boxes:
        d.rectangle(box, fill=colour)
    return frame


def draw_caption(frame, text, alpha, pos="bottom"):
    if not text or alpha <= 0.01:
        return frame
    f = font(F_BOLD, 40)
    layer = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    tw = d.textlength(text, font=f)
    pad_x, pad_y = 30, 18
    x = 72
    y = 72 if pos == "top" else OUT_H - 72 - (40 + pad_y * 2)
    box = (x, y, x + tw + pad_x * 2, y + 40 + pad_y * 2)
    rounded(d, box, 14, None, 0, fill=(*SURFACE, int(235 * alpha)))
    rounded(d, box, 14, (*BRAND, int(70 * alpha)), 2)
    d.text((x + pad_x, y + pad_y - 4), text, font=f, fill=(*INK, int(255 * alpha)))
    return Image.alpha_composite(frame.convert("RGBA"), layer).convert("RGB")


def draw_title(frame, title, subtitle, alpha, y=None):
    if alpha <= 0.01:
        return frame
    layer = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    ft = font(F_BOLD, 76)
    fs = font(F_REG, 38)
    y = OUT_H - 250 if y is None else y
    d.text((96, y), title, font=ft, fill=(*INK, int(255 * alpha)))
    if subtitle:
        d.text((98, y + 96), subtitle, font=fs, fill=(*ACCENT, int(240 * alpha)))
    return Image.alpha_composite(frame.convert("RGBA"), layer).convert("RGB")


def draw_cursor(frame, pos, click):
    """A plain arrow pointer, with the console's own blue ripple on a click."""
    layer = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x, y = pos
    if click > 0:
        r = 14 + 54 * ease_out(click)
        a = int(170 * (1 - click))
        d.ellipse((x - r, y - r, x + r, y + r), outline=(*BRAND, a), width=5)
    arrow = [(0, 0), (0, 38), (9, 29), (15, 43), (22, 40), (16, 26), (27, 26)]
    pts = [(x + px, y + py) for px, py in arrow]
    d.polygon(pts, fill=(255, 255, 255, 255), outline=(20, 30, 40, 235))
    d.line(pts + [pts[0]], fill=(20, 30, 40, 235), width=3, joint="curve")
    return Image.alpha_composite(frame.convert("RGBA"), layer).convert("RGB")


def draw_grid(frame):
    """Preview only: a 10 % grid, so rectangles can be read off and corrected."""
    d = ImageDraw.Draw(frame)
    f = font(F_MONO, 22)
    for i in range(1, 10):
        x, y = OUT_W * i / 10, OUT_H * i / 10
        d.line((x, 0, x, OUT_H), fill=(255, 0, 90), width=1)
        d.line((0, y, OUT_W, y), fill=(255, 0, 90), width=1)
        d.text((x + 4, 4), ".%d" % i, font=f, fill=(255, 0, 90))
        d.text((4, y + 4), ".%d" % i, font=f, fill=(255, 0, 90))
    return frame


# --------------------------------------------------------------------------- one frame
def render_shot_frame(shot, local_t):
    """One frame of one shot, before any cross-dissolve with its predecessor."""
    dur = shot["t1"] - shot["t0"]
    p = 0.0 if dur <= 0 else max(0.0, min(1.0, local_t / dur))
    eased = ease_out(p)

    if shot.get("card"):
        frame = Image.new("RGB", (OUT_W, OUT_H), shot.get("bg", GROUND))
        for name, rect, grow in shot.get("stamps", []):
            art = source(name)
            iw, ih = art.size
            cut = art.crop((round(rect[0] * iw), round(rect[1] * ih),
                            round(rect[2] * iw), round(rect[3] * ih)))
            w = round(cut.width * grow[2])
            h = round(cut.height * grow[2])
            cut = cut.resize((max(1, w), max(1, h)), Image.LANCZOS)
            # lift the capture's own page colour out, so the crop does not read as a pasted box
            base = cut.getpixel((1, 1))
            px = cut.load()
            alpha = Image.new("L", cut.size, 255)
            ap = alpha.load()
            for yy in range(cut.height):
                for xx in range(cut.width):
                    r, g, b = px[xx, yy]
                    if abs(r - base[0]) + abs(g - base[1]) + abs(b - base[2]) <= 14:
                        ap[xx, yy] = 0
            frame.paste(cut, (round(grow[0]), round(grow[1])), alpha)
        frame = draw_title(frame, shot.get("title", ""), shot.get("subtitle", ""),
                           min(1.0, local_t / 0.5), y=shot.get("title_y", 380))
        if shot.get("footer"):
            d = ImageDraw.Draw(frame)
            d.text((98, shot.get("title_y", 380) + 200), shot["footer"],
                   font=font(F_MONO, 30), fill=MUTED)
        return frame

    img, place = plate(shot["src"])
    a, b = shot["frame0"], shot.get("frame1", shot["frame0"])
    pa = point_on_plate(place, a[0], a[1])
    pb = point_on_plate(place, b[0], b[1])
    box = (lerp(pa[0], pb[0], eased), lerp(pa[1], pb[1], eased), lerp(a[2], b[2], eased))
    frame, window = frame_of(img, box, p)
    size = img.size

    masks = []
    for m in shot.get("masks", []):
        if local_t < m.get("until", 1e9):
            masks.append((to_screen(on_plate(place, m["rect"]), window, size),
                          m.get("colour", SURFACE)))
    frame = draw_mask(frame, masks)

    for h in shot.get("highlights", []):
        at, dur_h = h.get("at", 0.0), h.get("dur", 0.3)
        hold = h.get("hold", 1e9)
        if local_t < at:
            continue
        k = min(1.0, (local_t - at) / dur_h)
        alpha = ease_out(k)
        if local_t > at + hold:
            alpha *= max(0.0, 1 - (local_t - at - hold) / 0.3)
        frame = draw_highlight(frame, to_screen(on_plate(place, h["rect"]), window, size),
                               alpha, lerp(1.07, 1.0, ease_out(k)))

    cur = shot.get("cursor")
    if cur:
        k = max(0.0, min(1.0, (local_t - cur.get("at", 0.0)) / cur.get("dur", 1.0)))
        e = ease_in_out(k)
        pos = (lerp(cur["from"][0], cur["to"][0], e) * OUT_W,
               lerp(cur["from"][1], cur["to"][1], e) * OUT_H)
        click = 0.0
        ct = cur.get("click")
        if ct is not None and local_t >= ct:
            click = min(1.0, (local_t - ct) / 0.55)
            if click >= 1.0:
                click = 0.0
        frame = draw_cursor(frame, pos, click)

    if shot.get("title"):
        frame = draw_title(frame, shot["title"], shot.get("subtitle", ""),
                           min(1.0, max(0.0, (local_t - shot.get("title_at", 0.0)) / 0.5)),
                           y=shot.get("title_y"))

    cap = shot.get("caption")
    if cap:
        at = shot.get("cap_at", 0.25)
        k = max(0.0, min(1.0, (local_t - at) / 0.3))
        alpha = ease_out(k)
        out = shot.get("cap_out")
        if out is not None and local_t > out:
            alpha *= max(0.0, 1 - (local_t - out) / 0.3)
        frame = draw_caption(frame, cap, alpha, shot.get("cap_pos", "bottom"))
    return frame


def render_frame(shots, n, t):
    idx = 0
    for i, s in enumerate(shots):
        if s["t0"] <= t < s["t1"]:
            idx = i
            break
    else:
        idx = len(shots) - 1
    shot = shots[idx]
    frame = render_shot_frame(shot, t - shot["t0"])

    fade = shot.get("fade_in", 0.0)
    if fade > 0 and idx > 0 and (t - shot["t0"]) < fade:
        prev = shots[idx - 1]
        back = render_shot_frame(prev, prev["t1"] - prev["t0"])
        k = (t - shot["t0"]) / fade
        frame = Image.blend(back, frame, ease_in_out(k))
    return frame


# --------------------------------------------------------------------------- drivers
def preview(shots):
    os.makedirs(PREVIEW, exist_ok=True)
    for f in os.listdir(PREVIEW):
        os.remove(os.path.join(PREVIEW, f))
    for i, shot in enumerate(shots):
        mid = (shot["t1"] - shot["t0"]) * 0.72
        frame = render_shot_frame(shot, mid)
        frame = draw_grid(frame)
        d = ImageDraw.Draw(frame)
        label = "%02d  %s  %.1f-%.1fs  %s" % (i, shot.get("scene", ""), shot["t0"], shot["t1"],
                                              shot.get("src") or "CARD")
        d.rectangle((0, 0, OUT_W, 44), fill=(15, 60, 75))
        d.text((12, 8), label, font=font(F_MONO, 26), fill=(255, 255, 255))
        frame.save(os.path.join(PREVIEW, "%02d.png" % i))
        print("  %s" % label)
    print("\n%d preview frames in %s" % (len(shots), PREVIEW))


def ffmpeg_path():
    for p in (os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages",
                           "Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe",
                           "ffmpeg-9.1-full_build", "bin", "ffmpeg.exe"), "ffmpeg"):
        if p == "ffmpeg" or os.path.isfile(p):
            return p
    return "ffmpeg"


def render(shots, out_path, crf):
    total = max(s["t1"] for s in shots)
    frames = int(round(total * FPS))
    cmd = [ffmpeg_path(), "-y", "-loglevel", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (OUT_W, OUT_H),
           "-r", str(FPS), "-i", "-",
           "-an",
           "-c:v", "libx264", "-profile:v", "high", "-preset", "slow",
           "-crf", str(crf), "-maxrate", "2600k", "-bufsize", "5200k",
           "-pix_fmt", "yuv420p", "-g", str(FPS * 2),
           "-movflags", "+faststart", out_path]
    print("rendering %d frames (%.1f s) -> %s" % (frames, total, out_path))
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for n in range(frames):
        t = n / FPS
        proc.stdin.write(render_frame(shots, n, t).tobytes())
        if n % (FPS * 5) == 0:
            print("   %5.1f s / %.1f s" % (t, total), flush=True)
    proc.stdin.close()
    code = proc.wait()
    if code != 0:
        raise SystemExit("ffmpeg exited %d" % code)
    size = os.path.getsize(out_path)
    print("\ndone - %.1f MB  (%s)" % (size / 1e6,
          "fits Gmail's 25 MB limit" if size < 24.5e6 else "TOO BIG, raise --crf"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true", help="one checkable PNG per shot")
    ap.add_argument("--at", nargs="*", default=None,
                    help="check a moment inside a shot, as index:seconds (e.g. 21:1.0)")
    ap.add_argument("--crf", type=int, default=21)
    ap.add_argument("--out", default=os.path.join(ROOT, "web", "media",
                                              "KONA-WebView-Console-demo.mp4"),
                    help="where the clip lands; web/media is what login.html serves")
    args = ap.parse_args()

    shots = TL.build()
    span = max(s["t1"] for s in shots)
    print("timeline: %d shots, %.1f s\n" % (len(shots), span))

    gaps = [(shots[i]["t1"], shots[i + 1]["t0"]) for i in range(len(shots) - 1)
            if abs(shots[i]["t1"] - shots[i + 1]["t0"]) > 1e-6]
    if gaps:
        print("  WARNING - gaps or overlaps in the timeline: %s\n" % gaps)

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    if args.at:
        os.makedirs(PREVIEW, exist_ok=True)
        for spec in args.at:
            i, _, sec = spec.partition(":")
            i, sec = int(i), float(sec or 0)
            frame = draw_grid(render_shot_frame(shots[i], sec))
            out = os.path.join(PREVIEW, "at-%02d-%.2f.png" % (i, sec))
            frame.save(out)
            print("  %s" % out)
    elif args.preview:
        preview(shots)
    else:
        render(shots, args.out, args.crf)


if __name__ == "__main__":
    main()
