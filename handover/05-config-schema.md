# 05 — `config.json`

One file holds every input the console sends. `config.example.json` in this bundle is the real
file with credentials replaced.

## Top level

```
_README        a sentence telling whoever opens it what it is
server         CORS allow-list for a hosted copy of the UI
defaults       time zone, content type, timeout, captureKeys
randomFields   how each randomised field is generated
cardSource     the QA portal account and card rules
targets        affiliate -> version -> connection + endpoints
features       module -> label, method, body, overrides, behaviour flags
```

## `server`

```json
"server": { "allowedOrigins": ["https://your-deployment.example.com"] }
```

Exact origins only. Localhost is always allowed and needs no entry. **Never a wildcard such as
`*.vercel.app`** — anyone can publish there and would then be able to drive this server. The
code has no wildcard support; that was removed deliberately.

## `defaults`

```json
{ "timeZone": "KST", "contentType": "application/json", "timeoutSeconds": 30,
  "captureKeys": ["userId", "bankCode", "cardApplyNo", …21 in all] }
```

`captureKeys` is what gets harvested from every response into the session.

## `randomFields`

Rules by field name. Types: `token`, `email`, `mobile`, `digits`, `uuid`, `fixed`.

```json
"ci":          { "type": "token", "length": 88, "prefix": "KONAPL", "charset": "alphanumeric" },
"loginId":     { "type": "email", "localLength": 8, "domain": "yahoo.com", "charset": "lower_alphanumeric" },
"email":       { "type": "email", "localLength": 9, "domain": "yahoo.com", "charset": "lower_alphanumeric" },
"mobileNumber":{ "type": "mobile", "prefix": "010", "digits": 8 }
```

`length` for a token is the **total** including the prefix. A feature may override any of these
with its own `randomFields` block.

## `cardSource`

```json
{ "enabled": true, "autoFetch": true,
  "baseUrl": "https://dev-qa.konapay.net:10444",
  "email": "REPLACE_WITH_PORTAL_EMAIL", "password": "REPLACE_WITH_PORTAL_PASSWORD",
  "verifyTls": false, "timeoutSeconds": 45, "language": "en",
  "statusFilter": "ACTIVE", "maxCardAttempts": 12,
  "projects":        { "V1": { "name": "...", "projectId": "..." }, "V2": { … } },
  "projectsByTarget": { },
  "fieldMap": { "physicalCardNo": "cardNo", "physicalCardExpDate": "expiryDate",
                "physicalCardCVC": "cvc", "extMobileCardPar": "par" } }
```

| Key | Note |
|---|---|
| `email` | The portal login. **Must be all lower case** — the portal's project filter is case-sensitive and a capital returns 0 projects with no error. See `09-gotchas.md` |
| `password` | The portal login's password. Never sent to the browser |
| `verifyTls` | `false` — the QA portal's certificate does not validate |
| `statusFilter` | Which portal status counts as usable. ACTIVE |
| `maxCardAttempts` | How many cards to walk through when `003_027` keeps coming back |
| `projects` | The fallback project per version when none is loaded in the UI |
| `projectsByTarget` | Optional per-affiliate override of the above. Empty today |
| `fieldMap` | Request field ← portal column |

## `targets`

```json
"BURGER_KING": {
  "label": "Burger King",
  "versions": {
    "V1": {
      "baseUrl":   "http://10.30.210.153:15890",
      "aspId":     "000187000000000",
      "accessKey": "REPLACE_WITH_YOUR_ACCESS_KEY",
      "endpoints": { "user_registration": "/web-view/api/v1/user/registration", … }
    },
    "V2": { … }
  }
}
```

Every feature needs an `endpoints` entry on **every** target and version — 10 × 4 = 40. A
missing one shows the module greyed out with "no endpoint configured yet".

iKuka's `accessKey` may stay `CHANGE_ME`: loading one of its portal projects supplies a real key
at runtime.

## `features`

```json
"user_registration_without_ci": {
  "order": 1.1,
  "label": "Without CI",
  "method": "POST",
  "parent": "user_registration",
  "runAllDefault": false,
  "randomize": ["loginId", "email"],
  "randomFields": { "loginId": { … }, "email": { … } },
  "body": { … },
  "overrides": {
    "BURGER_KING": { "V1": { "tcIdList": ["664156","664160"] }, "V2": { … } },
    "IKUKA":       { "V1": { "tcIdList": ["668151"] },          "V2": { … } }
  }
}
```

| Key | Meaning |
|---|---|
| `order` | Sidebar and Run All order. Fractions nest a variant under its parent (`2.1`) |
| `label` | What the user sees |
| `method` | `POST` for all of them today |
| `body` | The default request body. `{{name}}` substitutes from the session |
| `overrides` | Per target+version values, deep-merged over `body`. Where `tcIdList` lives |
| `randomize` | Which fields to regenerate. **Only name fields the body actually has** |
| `randomFields` | Optional per-feature random rules, merged over the global ones |
| `parent` | Makes this a variant on that module's page |
| `role` | What it counts as for Records, session and Run All |
| `runAllDefault` | `false` keeps it out of the default Run All selection |
| `tooltip` | Lines shown on hover |
| `options` | Turns a field into a picker: `{ "serviceId": [{ "value": …, "label": … }] }` |
| `cardSource` | `true` on Card Registration: fetch a portal card before sending |

Merge order for a body: `features[x].body` → `overrides[TARGET][VERSION]` → whatever is typed in
the form. Lists replace wholesale; objects merge key by key (`deep_merge`).

## Editing it

Three ways, in increasing permanence: type into the form (not saved) → **Save body → this
target** / **shared default** → edit `config.json` in Settings. `/api/config/reload` re-reads
the file without restarting, but **does not reload Python code**.
