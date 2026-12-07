# 10 — Verification

Nine harnesses in `tests/`. They run against `src/` by default, or set `KONA_SRC` to point at a
live checkout:

```bash
cd tests
node topics_test.js                       # bundle's src/
KONA_SRC="D:/path/to/project" node topics_test.js
```

Node and Python only — no test framework, no install.

## The baselines, recorded from this bundle

| Harness | Checks | Expected |
|---|---|---|
| `dom_smoke.js` | Boots `assistant.js` against a stub DOM | `booted with no runtime error`, `elements created: 9/9`, `window.KonaRelay: ready` |
| `agent_test.js` | Intent routing over 30 real phrasings | `topics: 31 \| actions: 10`, `routing: 29/30 correct` |
| `topics_test.js` | Topic graph: duplicate ids, follow-up links, page jumps, every answer renders | `failures: 0` (console 41 topics, sign-in 6) |
| `contrast.js` | WCAG AA on every text/background pair, both themes | light `worst: 4.69 \| below AA: 0`, dark `worst: 5.93 \| below AA: 0` |
| `audit.py` | Every module × affiliate × version: endpoints, `tcIdList`, roles, Run All defaults, history | `NO PROBLEMS FOUND` |
| `overlap_check.py` | Diagram labels leaving their boxes | `0 problem(s)` |
| `flow_audit.py` | Diagram element ids and CSS classes | `missing from the page: none` (`flowtop` is a grouping class with no rule — expected) |
| `flow_render.js` | Renders the diagram SVG | valid XML |
| `video_test.js` | Every frame of the MP4 clip against a mock canvas | `frames drawn: 760`, `bad values: none` |

**The 29/30 is not a defect.** `"how do i run the flow"` lands on "How do I run one module?"
instead of "How do I run everything at once?" — both explanations, neither an action. That is the
intended behaviour: a how-to must never execute.

## Run them all

```bash
cd tests
for f in topics_test.js agent_test.js contrast.js dom_smoke.js flow_render.js video_test.js; do node $f; done
for f in audit.py flow_audit.py overlap_check.py; do python -I -X utf8 $f; done
```

## What they do not cover

- Anything requiring the real API or portal — they are offline by design.
- Browser rendering. The DOM stub proves the code **runs**; it does not prove it looks right.
- Python server logic. `server.py` is checked by live calls, not unit tests.

## Live checks, when you have the network

```bash
# the gate refuses a stranger
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://127.0.0.1:8770/api/bootstrap \
     -H "Content-Type: application/json" -d '{}'              # expect 401

# sign up, then use the token
curl -s -X POST http://127.0.0.1:8770/api/auth/signup -H "Content-Type: application/json" \
     -d '{"username":"qa.tester","password":"kona-console-1"}'

curl -s -X POST http://127.0.0.1:8770/api/bootstrap -H "Content-Type: application/json" \
     -H "X-Kona-Session: <token>" -d '{}'                     # expect 10 modules, 2 affiliates
```

Then in the UI: load a project, run User Registration, and confirm the `userId` appears in the
Session panel, in Records with the project name, and in History.

## Cold start — performed against this bundle

The bundle was copied into an empty folder and walked exactly as `00-START-HERE.md` section A
describes. What happened, so you can compare:

| Step | Result |
|---|---|
| `src/` into an empty folder, `config.example.json` → `config.json` | 25 files, no `__pycache__` |
| Placeholders filled | 6 occurrences, 3 keys |
| `python server.py --port 8781` | Starts clean, no traceback, no pip install |
| `/api/bootstrap` with no token | **401**, likewise `/api/history` and `/api/send` |
| `/`, `/login.html`, `/assistant.js` | **200** — public routes serve before sign-in |
| First `POST /api/auth/signup` | `ok: true`, `role: "owner"`, `first: true`, 43-char token |
| `/api/bootstrap` with the token | **10 features** (6 parents, 4 variants), **2 targets**, roles and `runAllDefault` as `04-business-rules.md` states |
| `tcIdList` per affiliate | Burger King `["664156","664160"]`, iKuka `["668151"]`; the Without CI- Auto Recharge variant keeps them **numeric** |
| Without CI variants after randomising | No `ci` key; `email` on `dispostable.com` |
| `POST /api/send`, User Registration, Burger King V1 | URL built as `http://10.30.210.153:15890/web-view/api/v1/user/registration` — byte-identical to the live install's last real run |
| The same send with a deliberately wrong access key | **404**. Worth knowing: a bad key reads as a missing route, not as 401 |
| The same send with a valid key | **200**, `000_000 Success.`, `userId` returned, `X-KM-User-AspId: 000187000000000` |
| After the run | `history/<timestamp>_user_registration_BURGER_KING_V1.json` and `users.json` written beside `server.py` |

Two documentation defects were found this way and fixed: step 3 listed two placeholders when
there are three (`cardSource.email` was missing), and the schema's `cardSource` block hid the
e-mail placeholder behind `"..."`. If you find a third, fix the document rather than working
around it.

## A correct rebuild

1. All nine harnesses match the baselines above.
2. `python server.py` starts with no config beyond `config.example.json` renamed and filled.
3. `/api/bootstrap` without a token returns 401; with one, 10 modules and 2 affiliates.
4. Loading an iKuka project under Burger King is **refused** with the ASP mismatch message.
5. Run All with the default selection runs six modules; the four variants stay unticked.
6. A user created by a variant appears in Records.
7. KonaRelay answers "what is tcIdList", refuses "tell me a joke", and runs
   *"register a user for &lt;project&gt; on Burger King V2"* after confirming.
