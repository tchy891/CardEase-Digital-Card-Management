"""Resolve the source tree: the bundle's src/ by default, or KONA_SRC if you point it
at a live checkout. Run from anywhere."""
import os
ROOT = os.environ.get('KONA_SRC') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
ROOT = os.path.abspath(ROOT)

import io, re

root = os.path.join(ROOT, 'web') + os.sep
html = io.open(root + "index.html", encoding="utf-8").read()
js = io.open(root + "flowchart.js", encoding="utf-8").read()
css = io.open(root + "flowchart.css", encoding="utf-8").read()

page_ids = set(re.findall('id="([A-Za-z0-9_-]+)"', html))
js_ids = set(re.findall("id=\"([A-Za-z0-9_-]+)\"", js))          # ids the script draws
queried = set(re.findall(r"\$\(\"#([A-Za-z0-9_-]+)\"\)", js))
drawn_prefixes = ("flownode-", "flowlink-", "flowpacket-", "flowchip-", "flowarch-")

missing = []
for name in sorted(queried):
    if name in page_ids or name in js_ids:
        continue
    if any(name.startswith(p) for p in drawn_prefixes):
        continue
    missing.append(name)

print("ids the script looks for :", len(queried))
print("missing from the page    :", missing or "none")

# every class the script emits should exist in the stylesheet
classes = set()
for chunk in re.findall(r'class="([^"]+)"', js):
    for name in chunk.split():
        if name.startswith("flow"):
            classes.add(name)
unstyled = sorted(c for c in classes if c not in css)
print("flow* classes emitted    :", len(classes))
print("with no rule in the css  :", unstyled or "none")

# the two diagrams must be balanced SVG
for name, builder in (("chain", "buildChain"),):
    body = js[js.index("function " + builder):]
    body = body[:body.index("\n}")]
    opens = body.count("<svg")
    closes = body.count("</svg>")
    print("%-5s svg open/close     : %d / %d" % (name, opens, closes))
