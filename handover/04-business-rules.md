# 04 — Business rules

The rules the code encodes. If a rebuild gets these wrong it will look right and behave wrongly.

---

## 1. Affiliates, versions, and the ASP code

| Affiliate | Key | ASP ID | Services start |
|---|---|---|---|
| Burger King | `BURGER_KING` | `000187000000000` | `000187…` |
| iKuka | `IKUKA` | `000163000000000` | `000163…` |

Each has two WebView versions, **V1** and **V2**. Four targets in total.

**The rule that matters:** an ASP ID and a card service ID are both 15 digits opening with the
same **6-digit ASP code**. That code — not a name — is what ties a project and its services to
an affiliate.

This is not cosmetic. `P1-P2-Tim Hortons-V1` is a **Burger King** project; nothing in its name
says so. Scoping by name would be wrong. `core/card_source.py: asp_code()` takes the first six
digits, and three things depend on it:

- the Project dropdown lists only that affiliate's projects
- loading a project from another ASP is **refused outright**, not filtered
- the `serviceId` picker shows only services whose ASP code matches the project's

> `'Revamped-P1 to P2-iKuka' belongs to ASP 000163000000000, but the selected affiliate is ASP
> 000187000000000. Pick one of this affiliate's own projects, or switch the affiliate first.`

V1 and V2 differ by **access key and project only**. The endpoint paths are identical — both
versions call `/web-view/api/v1/...`. This surprised everyone; do not "fix" it to `/v2/`.

---

## 2. The module chain

Six modules in order. Each needs something only the previous one produced.

| # | Module | Endpoint (after `/web-view/api/v1`) | Needs | Captures |
|---|---|---|---|---|
| 1 | User Registration | `/user/registration` | — | `userId` (+ a mobile `cardNo`, `par`) |
| 2 | Bank Account Registration | `/bankaccounts/ars/register` | `userId` | `bankAccRegNo` |
| 3 | Bank Account Inquiry | `/bankaccounts/inquiry` | `userId` | `bankCode`, `bankAccount`, `bankName` |
| 4 | PG Info Inquiry | `/bankaccounts/pg-info/inquiry` | `bankCode` | nothing new — it confirms |
| 5 | Apply Card | `/prepay-card/issue/delivery` | `userId`, `serviceId` | `cardApplyNo` (+ mobile card fields) |
| 6 | Card Registration | `/prepay-card/physical/register` | `cardApplyNo`, `userId`, a live card | — |

Dependencies are written in the body as `{{userId}}`, `{{bankCode}}`, `{{cardApplyNo}}` and
substituted at send time from the session.

### Four variants

A **variant** is a separate feature that shares another module's page. It has its own endpoint,
body, overrides and history entries — nothing is merged.

| Variant | Parent | Note |
|---|---|---|
| Without CI | User Registration | Body has **no `ci` field** |
| Without CI- Auto Recharge | User Registration | No `ci`; `tcIdList` is **numbers**, not strings |
| Auto Recharge | Bank Account Registration | Has a tooltip with its ARS test account |
| Auto Recharge- Change Account | Bank Account Registration | Its cURL used a key from a different project |

A feature becomes a variant by declaring `"parent": "<key>"`. The sidebar then lists the parent
only, and the parent's page grows a **Request** row of pills.

---

## 3. Three per-feature mechanisms

### `parent` — share a page
Covered above. Also makes `navKeyFor()` highlight the parent in the sidebar.

### `role` — what a module *counts as*
`role` → `parent` → its own key, in that order (`server.py: feature_role()`).

Records, the session seed and the Run All loop all go by role, so:

- a user created by **Without CI** appears in Records as a user registration
- a variant of Apply Card would still get `isDeliveryRequired` and the settle pause

Both Auto Recharge modules carry an explicit `"role": "user_registration"` because the cURLs
they were built from call `/user/registration` and return a `userId`. **Change that field when
their real endpoint is supplied.**

> Why it exists: before `role`, 52 users had been created but Records showed 46. Six users were
> registered on the real system and invisible in the tool.

### `runAllDefault` — opt out of the chain
`false` means the module is unticked in Run All unless the user ticks it. All four variants set
it, so the six-step chain behaves exactly as it did before they existed.

### `tooltip` — free text on hover
A list of lines shown on the variant pill and the Run All tick box, marked with a small (i).
Only **Auto Recharge** has one: the ARS test account it expects (bank code 090, 카카오뱅크,
account 3333030304630, name 이지혜, a mobile number that can receive ARS calls).

---

## 4. Test case IDs

`tcIdList` reports a run against the affiliate's QA test cases. **Per affiliate, set as an
override** so neither inherits the other's:

| Affiliate | `tcIdList` |
|---|---|
| Burger King | `664156`, `664160` |
| iKuka | `668151` |

Only User Registration and its variants carry it — the other APIs do not take the field.

**Type matters.** In `Without CI- Auto Recharge` the list is **numbers** (`[664156, 664160]`);
everywhere else **strings**. That is how the cURLs were given; preserve it.

---

## 5. Randomisation

`ci`, `loginId` and `email` are regenerated on **every** send so a run never collides with an
existing user. `ci` keeps its total length (88) and `KONAPL` prefix.

Two traps:

1. **`set_by_path` creates a missing key.** Listing `ci` in `randomize` for a body that has no
   `ci` would *add* one — defeating the whole point of the Without CI variants. Their randomize
   list is `loginId`, `email` only.
2. **A feature can carry its own `randomFields`**, deep-merged over the global rules. The
   Without CI pair use `dispostable.com` addresses while everything else uses `yahoo.com`.

---

## 6. The session

Captured values are kept **per affiliate × version**, keyed `TARGET|VERSION`. A `userId` from
Burger King V1 never leaks into V2 or into iKuka. Switching target loads that target's own last
user, seeded from history by `latest_session()`.

`defaults.captureKeys` lists what is harvested from a response: `userId`, `userKey`, `userNo`,
`ciKey`, `accessToken`, `refreshToken`, `accountId`, `bankAccRegNo`, `bankCode`, `bankAccount`,
`bankName`, `cardId`, `cardNo`, `par`, `applyId`, `applicationId`, `cardApplyNo`, `mobileCardNo`,
`mobileCardCVC`, `mobileCardPar`, `mobileCardExpiryDate`.

**The placeholder guard:** if a body still contains `{{...}}` at send time the server refuses.
This exists because a literal `{{bankCode}}` went out once and came back as `000_015`, which
reads like a length problem and sends you hunting in the wrong place.

---

## 7. Cards

Card Registration needs a real plastic card: number, expiry, CVC, PAR. Those live on the QA
portal under **Test Data → Card Data**, mapped by `cardSource.fieldMap`:

```
physicalCardNo    <- cardNo
physicalCardExpDate <- expiryDate
physicalCardCVC   <- cvc
extMobileCardPar  <- par
```

A card is only offered if **all three** hold:

1. status is **ACTIVE**
2. it belongs to the **same service** the card was applied for
3. this tool has **never sent it before**

Rule 3 is the whole `003_027` story — see `09-gotchas.md`. Rule 2 matters because handing back a
card from another service registers the wrong product, and the failure surfaces much later. If
no card matches, the fetch **stops and names the services that still have cards**; it never
substitutes.

Which service to prefer, in order: an explicit `serviceId` → the serviceId of the most recent
successful Apply Card for that target → the config default.

---

## 8. The portal

`https://dev-qa.konapay.net:10444`, signed in with the account in `cardSource`.

| Call | Path |
|---|---|
| Login | `POST /api/login` → `X-KM-AUTH-TOKEN` response header |
| Projects | `GET /api/project?userEmail=<lowercase>&pageNum=1&pageSize=N` |
| Project summary | `GET /api/project/{id}/details` → `aspId` |
| Credentials | `GET /api/project/keys/{id}` → the **OASL** key |
| Services | `GET /api/card-service/project/{id}` |
| Cards | `POST /api/test-data/card/list` |

Four hard-won details:

- `X-KM-Accept-Language` is **mandatory** — without it everything fails `30_999_028`.
- The project filter is **case-sensitive on the e-mail**: lowercase it or you get zero projects.
- `serviceList` must be `[{"serviceId": "…"}]`. Plain strings give a bare 422.
- **OASL** is the WebView key. **OMCS** on the same screen belongs to another service — never use it.

Loading a project fills `X-KM-User-AspId` and `X-KM-Access-Key` and populates the `serviceId`
dropdown. This is how iKuka works without a key in config at all.

---

## 9. Timing

An ARS bank registration is not visible to the inquiry immediately. Run All pauses (**Settle**,
8 s by default) after step 2, and if the inquiry still answers 200 with every field null it
retries a few times rather than carrying an empty `bankCode` into step 4.

---

## 10. Error codes

| Code | Means | Handling |
|---|---|---|
| `000_000` | Success | — |
| `003_027` | Card already mapped to a user | Retry with the next free card, automatically |
| `003_029` | Card not found | The number does not belong to this project |
| `000_015` | A field is the wrong length | Usually an unresolved placeholder |
| `30_999_028` | Required header missing | Usually a blank ASP ID or access key |

The HTTP status and the KONA result code are different things. A call can answer `200` and still
carry a refusal. History keeps both.
