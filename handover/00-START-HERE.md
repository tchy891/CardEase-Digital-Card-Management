# Handover bundle — KONA WebView API Console

Everything needed to stand this project up again, or to rebuild it from nothing.

Two ways to use this folder. Pick one.

---

## A. You want the working console (10 minutes)

```
1. Copy  src/  into an empty folder.
2. Copy  config.example.json  into it as  config.json
3. Open config.json and replace every REPLACE_WITH_ placeholder - there are three keys,
   six occurrences:
     targets.*.versions.*.accessKey   ->  REPLACE_WITH_YOUR_ACCESS_KEY      (4 places)
     cardSource.email                 ->  REPLACE_WITH_PORTAL_EMAIL         (lower case - see 09-gotchas)
     cardSource.password              ->  REPLACE_WITH_PORTAL_PASSWORD
   Check you got them all:  grep REPLACE_WITH config.json   (must print nothing)
4. python server.py          (Python 3.8+, no pip install, no npm)
5. The browser opens on the sign-in page. Create the first account — it becomes the owner.
6. First run writes users.json and history/ beside server.py. Both are git-ignored.
```

The console needs network access to the KONA API host and the QA portal. Both are internal:
it will not work from outside that network. See `02-architecture.md`.

---

## B. You want it rebuilt from scratch by an AI agent

Hand the agent `12-rebuild-prompt.md`. It names the build order and points at the other
documents. Everything the agent needs is in this folder — nothing refers to a conversation it
cannot see.

Give it `src/` as the reference implementation unless you deliberately want a clean-room
rebuild, in which case withhold `src/` and keep the documents.

---

## What is in here

| File | What it answers |
|---|---|
| `01-overview.md` | What this is and the problem it solves |
| `02-architecture.md` | How the pieces fit; why it has no dependencies |
| `03-file-map.md` | Every file, its job, what depends on it |
| **`04-business-rules.md`** | **The rules the code encodes. Read this one properly.** |
| `05-config-schema.md` | Every key in `config.json` |
| `06-server-api.md` | All 24 endpoints |
| `07-frontend.md` | Pages, state, the bridge, theming |
| `08-konarelay.md` | The built-in assistant |
| `09-gotchas.md` | What cost the most time to discover |
| `10-verification.md` | How to prove a rebuild is correct |
| `11-decisions-log.md` | Choices that are not derivable from the code |
| `12-rebuild-prompt.md` | One prompt for an agent in an empty folder |
| `src/` | Sanitised copy of the whole project |
| `tests/` | Nine harnesses that check it |
| `config.example.json` | Real structure, placeholder credentials |

---

## What is deliberately missing

| Not here | Why |
|---|---|
| The four access keys, the portal password | Credentials. Placeholders in `config.example.json` |
| `users.json` | Account hashes, machine-local |
| `used_cards.json`, `history/` (226 records) | Real test-card numbers, CVCs, PARs and user IDs |

Business values — affiliate names, ASP IDs, endpoints, `tcIdList`s, project names, service IDs —
**are** kept. They are the rules, not secrets; without them the rebuild is wrong.

---

## Reading order if you have 20 minutes

`01-overview` → `04-business-rules` → `09-gotchas`. That is 80% of what matters. The rest is
reference you can read when you touch that part.
