"""Resolve the source tree: the bundle's src/ by default, or KONA_SRC if you point it
at a live checkout. Run from anywhere."""
import os
ROOT = os.environ.get('KONA_SRC') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')
ROOT = os.path.abspath(ROOT)

"""Audit: is every module wired for every affiliate and version, and does everything
downstream - Records, History, Run All - know about it?"""
import io
import json
import os
import sys


sys.path.insert(0, ROOT)
from core.config_store import ConfigStore

# the bundle ships config.example.json; a live checkout has config.json
CONFIG = os.path.join(ROOT, "config.json")
if not os.path.isfile(CONFIG):
    CONFIG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "config.example.json")
store = ConfigStore(os.path.abspath(CONFIG))
problems = []
features = store.feature_keys()
pairs = [(t, v) for t in store.target_keys() for v in store.version_keys(t)]

print("=" * 78)
print("1. ENDPOINTS - every module, every affiliate, every version")
print("=" * 78)
for key in features:
    row = []
    for target, version in pairs:
        path = store.endpoint(target, version, key)
        row.append("ok" if path else "MISSING")
        if not path:
            problems.append("no endpoint for {0} on {1} {2}".format(key, target, version))
    print("  %-46s %s" % (store.feature(key)["label"], "  ".join(row)))
print("  columns:", ", ".join(t + " " + v for t, v in pairs))

print()
print("=" * 78)
print("2. BODIES - per-affiliate values resolve, and types are preserved")
print("=" * 78)
for key in features:
    line = []
    for target, version in pairs:
        body = store.resolved_body(key, target, version)
        tc = body.get("tcIdList")
        if tc is None:
            line.append("-")
            continue
        kind = type(tc[0]).__name__ if tc else "empty"
        line.append("{0}/{1}".format(",".join(str(x) for x in tc), kind))
    print("  %-46s" % store.feature(key)["label"])
    for (target, version), text in zip(pairs, line):
        print("      %-12s %-4s tcIdList %s" % (target, version, text))
    # an affiliate must never carry another one's test case ids
    for (target, version), text in zip(pairs, line):
        if text == "-":
            continue
        ids = text.split("/")[0]
        if target == "IKUKA" and "664156" in ids:
            problems.append("{0} on iKuka carries Burger King tcIdList".format(key))
        if target == "BURGER_KING" and "668151" in ids:
            problems.append("{0} on Burger King carries iKuka tcIdList".format(key))

print()
print("=" * 78)
print("3. RECORDS + SESSION - which features they actually look at")
print("=" * 78)
server = io.open(os.path.join(ROOT, "server.py"), encoding="utf-8").read()
for name, marker in (("build_records", 'if feature == "user_registration":'),
                     ("latest_session", 'if record.get("feature") == "user_registration":')):
    print("  %-16s keys on the literal 'user_registration': %s" % (name, marker in server))

reg_like = [k for k in features
            if store.endpoint("BURGER_KING", "V1", k).endswith("/user/registration")]
print("  modules that actually register a user:", len(reg_like))
for key in reg_like:
    role = store.feature(key).get("role") or store.feature(key).get("parent") or key
    counted = role == "user_registration"
    print("      %-46s role=%-28s counted in Records: %s"
          % (store.feature(key)["label"], role, counted))
    if not counted:
        problems.append("{0} creates a user but Records ignores it".format(key))

print()
print("=" * 78)
print("4. HISTORY - what is already on disk for the new modules")
print("=" * 78)
hist = os.path.join(ROOT, "history")
counts = {}
for name in os.listdir(hist) if os.path.isdir(hist) else []:
    if not name.endswith(".json"):
        continue
    try:
        rec = json.load(io.open(os.path.join(hist, name), encoding="utf-8"))
    except Exception:
        continue
    key = (rec.get("feature", "?"), rec.get("target", "?"), rec.get("version", "?"))
    counts[key] = counts.get(key, 0) + 1
for key in features:
    rows = {(t, v): counts.get((key, t, v), 0) for t, v in pairs}
    total = sum(rows.values())
    if total:
        print("  %-46s %s" % (store.feature(key)["label"],
                              "  ".join("%s %s:%d" % (t[:2], v, n) for (t, v), n in rows.items())))

print()
print("=" * 78)
print("5. RUN ALL - what is ticked by default")
print("=" * 78)
for key in features:
    f = store.feature(key)
    print("  %-46s default %-5s  parent %s"
          % (f["label"], f.get("runAllDefault", True), f.get("parent") or "-"))

print()
print("=" * 78)
print(("PROBLEMS FOUND: %d" % len(problems)) if problems else "NO PROBLEMS FOUND")
for line in problems:
    print("   -", line)
