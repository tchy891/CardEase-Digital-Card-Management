# 01 — What this is

A local web console for testing the **KONA PLATE WebView APIs**. It replaces a Postman or cURL
workflow where each request depends on a value only the previous one can produce.

## The problem it solves

Testing the WebView APIs by hand means six requests in a fixed order:

1. Register a user → copy the `userId`
2. Register a bank account with that `userId` → get a registration number
3. Read the account back → copy the `bankCode`
4. Check the payment gateway with that `bankCode`
5. Apply for a card → copy the `cardApplyNo`
6. Register a plastic card against that application

Every run also needs a **fresh identity**, because the API rejects a user that already exists.
And step 6 needs a real card number, which lives on a different system entirely — the QA portal.

By hand that is roughly ten minutes of copy-paste, and one mistyped field sends you back to the
start. The console does the whole pass in about twenty seconds and keeps a record of every one.

## Who uses it

QA engineers at KONA testing the WebView APIs for two affiliates (Burger King, iKuka) across two
WebView versions (V1, V2). One person, one machine, one network — it was never built to be a
multi-tenant service.

## What it does beyond sending requests

| | |
|---|---|
| **Chains values** | Captures `userId`, `bankCode`, `cardApplyNo` and ~18 others from each response and substitutes them into later requests |
| **Generates identities** | `ci`, `loginId` and `email` are regenerated on every send |
| **Reads the QA portal** | Signs in, finds a project, and pulls its ASP ID, access key, service IDs and ACTIVE test cards |
| **Tracks spent cards** | The portal keeps showing a used card as ACTIVE; the console remembers what it has sent and never offers it twice |
| **Keeps a ledger** | Every send is saved; Records is built from that history, with a CSV export |
| **Runs the whole chain** | One button, any subset of modules, one or both versions, one or both affiliates |
| **Has an assistant** | KonaRelay — explains the console and *runs* it on instruction |
| **Is gated** | Accounts with hashed passwords; every data endpoint refuses an unauthenticated call |

## What it is not

- Not a service. It binds to `127.0.0.1` by default and holds credentials in a local file.
- Not deployable to a cloud host — the API lives on a private address. See `09-gotchas.md`.
- Not dependent on anything: Python standard library and plain HTML/CSS/JavaScript. No pip
  install, no npm, no build step, no framework.

## Vocabulary

| Term | Meaning |
|---|---|
| **Affiliate** | A brand whose cards are being tested: Burger King or iKuka. Corresponds to an ASP on the KONA side |
| **WebView version** | V1 or V2. Same endpoint paths; different access key and project |
| **Module** | One API call with a saved request body — "User Registration", "Apply Card" |
| **Variant** | A module that shares another module's page — a second cURL for the same step |
| **Target** | An affiliate × version pair, e.g. Burger King V1. The unit everything is scoped by |
| **Project** | A project on the QA portal. Supplies ASP ID, access key, service IDs and test cards |
| **Session** | The captured values for one target, which later modules substitute from |
| **ASP** | The KONA-side identity of an affiliate, a 15-digit id such as `000187000000000` |
