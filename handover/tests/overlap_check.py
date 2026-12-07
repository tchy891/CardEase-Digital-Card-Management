"""Resolve the source tree: the bundle's src/ by default, or KONA_SRC if you point it
at a live checkout. Run from anywhere."""
import os
ROOT = os.environ.get('KONA_SRC') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
ROOT = os.path.abspath(ROOT)

"""Estimate every text's extent in the rendered diagrams and flag anything that leaves its box.

Widths are estimates (sans ~0.55 x font size per char, mono ~0.61), so the check is deliberately
pessimistic: it reports a problem a little before a real renderer would.
"""
import os
import xml.dom.minidom

FONT = {                      # class -> (size, mono?, anchor default)
    "flowbox__t": (15, False),
    "flowbox__s": (12, False),
    "flownode__t": (14.5, False),
    "flownode__p": (10, True),
    "flownode__n": (12.5, False),
    "flowlink__tag": (11.5, False),
    "flowlink__tag--mid": (10.5, True),
    "flowsession__t": (14, False),
    "flowsession__s": (11.5, False),
    "flowchip__t": (12, True),
    "flowfoot": (12, False),
}


def width(text, cls):
    size, mono = FONT.get(cls.split()[-1], FONT.get(cls.split()[0], (12, False)))
    return len(text) * size * (0.61 if mono else 0.56)


def boxes(doc, want_class):
    out = []
    for node in doc.getElementsByTagName("rect"):
        cls = node.getAttribute("class")
        if want_class in cls.split():
            out.append((float(node.getAttribute("x")), float(node.getAttribute("y")),
                        float(node.getAttribute("width")), float(node.getAttribute("height")), cls))
    return out


def check(path, view_w):
    doc = xml.dom.minidom.parse(path)
    nodes = boxes(doc, "flownode__box")
    chips = boxes(doc, "flowchip__box")
    problems = []

    for text in doc.getElementsByTagName("text"):
        cls = text.getAttribute("class")
        content = "".join(n.data for n in text.childNodes if n.nodeType == n.TEXT_NODE)
        if not content.strip():
            continue
        x = float(text.getAttribute("x"))
        y = float(text.getAttribute("y"))
        w = width(content, cls)
        anchor = text.getAttribute("text-anchor")
        left = x - w / 2 if anchor == "middle" else x
        right = left + w

        if left < 0 or right > view_w:
            problems.append("outside the canvas: %r (%.0f..%.0f)" % (content, left, right))

        # a label inside a module box must stay inside it
        for bx, by, bw, bh, _ in nodes:
            if bx <= x <= bx + bw and by <= y <= by + bh:
                if left < bx + 4 or right > bx + bw - 4:
                    problems.append("spills out of its module box: %r (%.0f..%.0f vs %.0f..%.0f)"
                                    % (content, left, right, bx, bx + bw))
        for bx, by, bw, bh, _ in chips:
            if bx <= x <= bx + bw and by <= y <= by + bh:
                if left < bx + 4 or right > bx + bw - 4:
                    problems.append("spills out of its chip: %r" % content)

    # a mid-arrow label must not reach into either module it sits between
    for text in doc.getElementsByTagName("text"):
        if "flowlink__tag--mid" not in text.getAttribute("class"):
            continue
        content = "".join(n.data for n in text.childNodes if n.nodeType == n.TEXT_NODE)
        x = float(text.getAttribute("x"))
        w = width(content, "flowlink__tag--mid")
        left, right = x - w / 2, x + w / 2
        for bx, by, bw, bh, _ in nodes:
            if right > bx and left < bx + bw:
                problems.append("value label %r overlaps a module box" % content)

    # boxes must not overlap each other
    allrects = [r for r in boxes(doc, "flowbox")] + nodes + chips
    for i, a in enumerate(allrects):
        for b in allrects[i + 1:]:
            if (a[0] < b[0] + b[2] and b[0] < a[0] + a[2]
                    and a[1] < b[1] + b[3] and b[1] < a[1] + a[3]):
                problems.append("boxes overlap: %s / %s" % (a[4], b[4]))

    print(os.path.basename(path), "->", len(problems), "problem(s)")
    for line in problems:
        print("   ", line)


d = os.path.join(os.environ["TEMP"], "kona_flow")
check(os.path.join(d, "chain.svg"), 1420)
check(os.path.join(d, "arch.svg"), 1320)
