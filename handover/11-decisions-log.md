# 11 — Decisions and standing instructions

Choices that are **not derivable from the code**. A rebuild that ignores these will be defensible
and still wrong.

---

## Writing

- **Sentence case everywhere**, with a capital first letter: "Users Registered", "Card Apply No",
  "Next step". This was asked for explicitly and applied across every screen.
- Module labels read as the user says them: "Apply Card", not "ApplyCard" or "APPLY_CARD".
- **Label spelling is literal.** `Auto Recharge- Change Account` and `Without CI- Auto Recharge`
  keep the tight hyphen, because that is how they were written — twice. Do not "fix" the spacing.
- Numbers in the UI say what they are: HTTP status and KONA result code are never conflated.

---

## The console

- **The response panel clears when you switch module.** What is on screen always belongs to the
  module on screen.
- **Long identifiers are shortened on display only** — `CA20261116135151600472` →
  `CA2026111…600472`, both ends kept, full value in the tooltip. The request body, raw JSON,
  response panel, CSV and the Records filter all keep the full value. Only opaque identifiers are
  cut: project names, logins and dates stay whole.
- **The Project box starts empty after each sign-in.** It survives a reload within a session;
  a new sign-in clears it. With none loaded, ASP ID, access key and `serviceId` come from config
  exactly as before.
- **Run All shows one tick box per module**, all ticked by default, choice remembered. The card
  type sits **inside** the Apply Card tick box, because it is a property of that call rather than
  a module of its own.
- **A run including User Registration wipes the session; one without it keeps it.** That is the
  only way a partial run is useful.
- Records offers a **next step** on any row missing a card.
- The sidebar lists parents only; variants are pills on the parent's page.

---

## Sign-in

- **Username and password only.** No Google, GitHub, Apple, OAuth, magic links or passkeys — a
  social login would send the sign-in to an outside service. Asked for explicitly; do not add one.
- The page is deliberately plain: mark, one line, three bullets, two fields.
- **Fields clear on success**, and on load, on return, and on tab switch — the browser's password
  manager and the back/forward cache both refill them otherwise. The cost is that saved passwords
  no longer auto-populate; that was accepted.
- The success toast appears at the **top centre** on this page, not the corner.
- The first account created is the owner.

---

## KonaRelay

- **Say "I do not know" rather than guess.** The single most important rule. A tool that reports
  on test data must not improvise an access key, an error code or a count.
- It is described honestly as an agent, not a language model, including when asked directly.
- Explanations are written text; data answers come from the portal, history or records.
- The reasoning trace shows what actually happened. Nothing is written there that did not happen.
- On the sign-in page it has **no actions and no bridge** — nothing to leak.
- It runs through the same `runAll()` the button uses. One execution path, never two.
- Chips never offer themselves; every answer offers what usually follows.

---

## The mascot

- **Not childish.** An earlier cute version was rejected: "give it a look as AI". The result is a
  card that stands up — visor, chip, antenna — with motion that reads as computation rather than
  personality. No blush, no smile, no eyelashes.
- It wears the theme; only the EMV chip stays gold, because that is what makes it read as a card.
- Placement: bottom-right in the console; beside the sign-in card on the login page (right of it,
  level with its middle, stepping to the gap between columns when the window is too narrow).
- Draggable anywhere, remembered **separately per page**.
- When the panel opens it moves to the panel's bottom-right corner rather than hiding behind it.
- The idle flight belongs to the sign-in page only — in the console there is work on screen.

---

## How It Works

- **Nothing animates until Play is pressed**, and it never loops on its own.
- One button covers Pause / resume / Play again.
- The MP4 carries the per-step panel, not just the animation.
- The diagram shows the six-step chain. Variants are deliberately absent — a seventh node that
  duplicated User Registration would mislead.

---

## Appearance

- Default is the installonair palette; Customised is the user's own.
- **Nothing a user picks may make text unreadable.** Shades are fitted to 4.6:1 by stepping, not
  chosen from a table. Verified across all presets plus pure yellow and near-black.
- Dark mode follows the OS until the toggle is used, then stays pinned.

---

## Things flagged and deliberately left

| Flagged | Status |
|---|---|
| `config.json`, `used_cards.json` and 226 history files with real card numbers were committed to a public GitHub repo | Raised three times. `.gitignore` stops new files; the history remains. The `git rm -r --cached` cleanup and key rotation were never run |
| The two Auto Recharge cURLs are User Registration calls | Flagged each time; built as given. Their `role` is set to match what they actually do |
| iKuka has no access key in config | Works through the portal project instead |
| Vercel hosting | Diagnosed as impossible for the data path; a mock demo build was designed but not built |
