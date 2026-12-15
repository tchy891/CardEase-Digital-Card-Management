/* ============================================================================
   KONA WebView API Console - DEMO mock layer.

   Installed as the FIRST script on every page, before any application code, so
   that window.fetch and XMLHttpRequest are already replaced by the time app.js
   or login.js issues its first call.

   Everything under /api/* is answered from memory with synthetic data whose
   shapes are identical to server.py's. Nothing leaves the browser: not even the
   absolute http://127.0.0.1:8770 base that login.js and discoverApi() reach for
   is allowed out - it is matched on pathname and answered here, which is what
   makes the demo work from file:// with an empty network tab.

   No real card number, PAN, PAR, userId, ASP id, access key, project name,
   portal URL or private host appears anywhere in this file. See
   demo-build/MOCK_COVERAGE.md section 6 for the synthetic number space.
   ========================================================================== */
(function () {
"use strict";

/* ------------------------------------------------------------------ setup */
var STORE_KEY = "konaDemoMock.v1";
var MOCK_HEADER = "X-Demo-Mock";

var memoryOnly = false;          /* set when localStorage is unavailable */
var memoryBlob = null;

function readStore() {
  if (memoryOnly) return memoryBlob;
  try {
    var raw = window.localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    memoryOnly = true;
    return memoryBlob;
  }
}

function writeStore(value) {
  memoryBlob = value;
  if (memoryOnly) return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(value));
  } catch (error) {
    memoryOnly = true;
  }
}

/* -------------------------------------------------------- deterministic rng */
/* One seed, one data set: a rehearsed demo shows the same figures every time. */
function rng(seed) {
  var a = seed >>> 0;
  return function () {
    a += 0x6D2B79F5;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function digits(next, count) {
  var out = "";
  for (var i = 0; i < count; i += 1) out += String(Math.floor(next() * 10));
  return out;
}

function hex(next, count) {
  var pool = "0123456789ABCDEF", out = "";
  for (var i = 0; i < count; i += 1) out += pool.charAt(Math.floor(next() * 16));
  return out;
}

function pick(next, list) { return list[Math.floor(next() * list.length)]; }

/* A demo card number can never be mistaken for a real PAN: it opens 9999 and is
   deliberately made to FAIL the Luhn check, which is also what lets the build's
   leak scan treat ANY Luhn-valid 13-19 digit run as a finding. */
function luhnOk(number) {
  var sum = 0, flip = false;
  for (var i = number.length - 1; i >= 0; i -= 1) {
    var d = number.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (flip) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    flip = !flip;
  }
  return sum % 10 === 0;
}

function demoCardNo(next) {
  var number = "9999" + digits(next, 12);
  if (luhnOk(number)) {
    number = number.slice(0, 15) + String((Number(number.charAt(15)) + 1) % 10);
  }
  return number;
}

function demoAccountNo(next) {
  var number = "9" + digits(next, 12);
  if (luhnOk(number)) {
    number = number.slice(0, 12) + String((Number(number.charAt(12)) + 1) % 10);
  }
  return number;
}

function demoPar(next) { return "Q9" + hex(next, 25); }

function demoUserId(next) { return Number("9" + digits(next, 10)); }

function demoCi(next) {
  var pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", out = "DEMOCI";
  while (out.length < 88) out += pool.charAt(Math.floor(next() * pool.length));
  return out;
}

/* --------------------------------------------------------------- date help */
function pad(value, width) {
  var text = String(value);
  while (text.length < width) text = "0" + text;
  return text;
}

function stamp(date) {               /* yyyyMMddHHmmss */
  return String(date.getFullYear()) + pad(date.getMonth() + 1, 2) + pad(date.getDate(), 2)
    + pad(date.getHours(), 2) + pad(date.getMinutes(), 2) + pad(date.getSeconds(), 2);
}

function isoSeconds(date) {
  return String(date.getFullYear()) + "-" + pad(date.getMonth() + 1, 2) + "-" + pad(date.getDate(), 2)
    + "T" + pad(date.getHours(), 2) + ":" + pad(date.getMinutes(), 2) + ":" + pad(date.getSeconds(), 2);
}

function historyName(date, feature, target, version) {
  return String(date.getFullYear()) + pad(date.getMonth() + 1, 2) + pad(date.getDate(), 2)
    + "_" + pad(date.getHours(), 2) + pad(date.getMinutes(), 2) + pad(date.getSeconds(), 2)
    + "_" + pad(date.getMilliseconds(), 3)
    + "_" + feature + "_" + target + "_" + version + ".json";
}

function correlationId(date) {
  return String(date.getFullYear()).slice(2) + pad(date.getMonth() + 1, 2) + pad(date.getDate(), 2)
    + pad(date.getHours(), 2) + pad(date.getMinutes(), 2) + pad(date.getSeconds(), 2)
    + "-" + pad(Math.floor(Math.random() * 10000000), 7);
}

/* ------------------------------------------------------ config.json port */
function clone(value) { return value === undefined ? value : JSON.parse(JSON.stringify(value)); }

function deepMerge(base, override) {
  var result = clone(base);
  Object.keys(override || {}).forEach(function (key) {
    var value = override[key];
    if (value && typeof value === "object" && !Array.isArray(value)
        && result[key] && typeof result[key] === "object" && !Array.isArray(result[key])) {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = clone(value);
    }
  });
  return result;
}

function setByPath(obj, path, value) {
  var parts = String(path).split("."), cursor = obj, i;
  for (i = 0; i < parts.length - 1; i += 1) {
    if (!cursor[parts[i]] || typeof cursor[parts[i]] !== "object") cursor[parts[i]] = {};
    cursor = cursor[parts[i]];
  }
  cursor[parts[parts.length - 1]] = value;
}

/* First value found for each wanted key, nulls and containers ignored -
   core/config_store.py find_values(), walk order included. */
function findValues(node, keys, found) {
  found = found || {};
  if (node && typeof node === "object" && !Array.isArray(node)) {
    Object.keys(node).forEach(function (key) {
      var value = node[key];
      if (keys.indexOf(key) !== -1 && !(key in found) && value !== null && value !== undefined
          && typeof value !== "object") {
        found[key] = value;
      }
      findValues(value, keys, found);
    });
  } else if (Array.isArray(node)) {
    node.forEach(function (item) { findValues(item, keys, found); });
  }
  return found;
}

function findPlaceholders(value, found) {
  found = found || [];
  if (typeof value === "string") {
    (value.match(/\{\{(\w+)\}\}/g) || []).forEach(function (hit) {
      var name = hit.slice(2, -2);
      if (found.indexOf(name) === -1) found.push(name);
    });
  } else if (Array.isArray(value)) {
    value.forEach(function (item) { findPlaceholders(item, found); });
  } else if (value && typeof value === "object") {
    Object.keys(value).forEach(function (key) { findPlaceholders(value[key], found); });
  }
  return found;
}

/* ----------------------------------------------------- randomizer port */
var CHARSETS = {
  alphanumeric: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
  lower_alphanumeric: "abcdefghijklmnopqrstuvwxyz0123456789",
  upper_alphanumeric: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
  letters: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
  digits: "0123456789"
};

function randomString(length, charset) {
  var pool = CHARSETS[charset] || CHARSETS.alphanumeric, out = "";
  for (var i = 0; i < Math.max(0, length); i += 1) {
    out += pool.charAt(Math.floor(Math.random() * pool.length));
  }
  return out;
}

function generateValue(spec) {
  var kind = (spec || {}).type || "token";
  if (kind === "token") {
    var total = Number(spec.length || 32);
    var prefix = String(spec.prefix || "").slice(0, total);
    return prefix + randomString(total - prefix.length, spec.charset || "alphanumeric");
  }
  if (kind === "email") {
    return String(spec.prefix || "")
      + randomString(Number(spec.localLength || 8), spec.charset || "lower_alphanumeric")
      + "@" + (spec.domain || "demo.invalid");
  }
  if (kind === "mobile") {
    return String(spec.prefix || "010") + randomString(Number(spec.digits || 8), "digits");
  }
  if (kind === "digits") return randomString(Number(spec.length || 6), "digits");
  if (kind === "uuid") {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = Math.floor(Math.random() * 16);
      return (c === "x" ? r : ((r & 0x3) | 0x8)).toString(16);
    });
  }
  if (kind === "fixed") return spec.value || "";
  throw new MockError(400, "ValueError: Unknown random field type: " + kind);
}

function applyRandomFields(body, fieldNames, specs) {
  var generated = {};
  (fieldNames || []).forEach(function (name) {
    var spec = specs[name];
    if (spec === undefined || spec === null) return;
    var value = generateValue(spec);
    setByPath(body, name, value);
    generated[name] = value;
  });
  return generated;
}

/* ------------------------------------------------------ api_client port */
function buildHeaders(aspId, accessKey, timeZone, contentType, extra) {
  var now = new Date();
  var headers = {
    "X-KM-User-AspId": aspId || "",
    "X-KM-Correlation-Id": correlationId(now),
    "X-KM-Access-Key": accessKey || "",
    "X-KM-Tran-Time": stamp(now),
    "X-KM-Time-Zone": timeZone || "KST",
    "Content-Type": contentType || "application/json"
  };
  Object.keys(extra || {}).forEach(function (key) {
    if (key && extra[key] !== null && extra[key] !== undefined) headers[key] = extra[key];
  });
  return headers;
}

function parseHeaderLines(text) {
  var headers = {};
  String(text || "").split(/\r?\n/).forEach(function (raw) {
    var line = raw.trim();
    if (!line || line.charAt(0) === "#" || line.indexOf(":") === -1) return;
    var at = line.indexOf(":");
    headers[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  });
  return headers;
}

function toCurl(url, method, headers, body) {
  var parts = ["curl --location --request " + String(method || "POST").toUpperCase() + " '" + url + "'"];
  Object.keys(headers || {}).forEach(function (key) {
    parts.push("  --header '" + key + ": " + headers[key] + "'");
  });
  if (body !== null && body !== undefined) {
    parts.push("  --data-raw '" + JSON.stringify(body, null, 4) + "'");
  }
  return parts.join(" \\\n");
}

/* --------------------------------------------------------------- errors */
function MockError(status, message, extra) {
  this.status = status;
  this.message = message;
  this.extra = extra || null;
}
MockError.prototype = Object.create(Error.prototype);

/* =========================================================================
   The demo's config.json - fictional affiliates, projects, ASP ids and keys.
   Same schema as the real file, so Settings, bootstrap and /api/body behave
   exactly as they do against server.py.
   ========================================================================= */
var ENDPOINTS = {
  user_registration: "/web-view/api/v1/user/registration",
  bank_account_registration: "/web-view/api/v1/bankaccounts/ars/register",
  bank_account_inquiry: "/web-view/api/v1/bankaccounts/inquiry",
  pg_info_inquiry: "/web-view/api/v1/bankaccounts/pg-info/inquiry",
  apply_card: "/web-view/api/v1/prepay-card/issue/delivery",
  card_registration: "/web-view/api/v1/prepay-card/physical/register",
  auto_recharge_bank_registration: "/web-view/api/v1/user/registration",
  auto_recharge_bank_registration_change_account: "/web-view/api/v1/user/registration",
  user_registration_without_ci: "/web-view/api/v1/user/registration",
  user_registration_without_ci_auto_recharge: "/web-view/api/v1/user/registration"
};

var DEMO_BASE_URL = "https://webview.demo.invalid";
var NW_ASP = "900001000000000";
var CR_ASP = "900002000000000";

var ADDRESS = { zipCode: "10000", address: "서울특별시 데모구 데모로 1", addressDetail: "데모타워 10층" };

function registrationBody(options) {
  var body = {
    ci: "DEMOCI5K9WELg9LKDLNKS9l0sSNgVNdEuRYRsDFcr05JTGxG2Mp27kvSiMpH5oO475Gegfc43gDOLwmNh36rt",
    loginId: "demo0001@demo.invalid",
    loginPassword: "demo1234",
    birthDate: "19920211",
    nationality: "Korean",
    gender: "Male",
    userName: "홍길동",
    mobileNumber: "01000000001",
    email: "demo0001x@demo.invalid",
    joinChannel: "OPENAPI",
    addressInfo: clone(ADDRESS),
    tcIdList: ["900101", "900102"]
  };
  Object.keys(options || {}).forEach(function (key) { body[key] = options[key]; });
  if (options && options.withoutCi) { delete body.ci; delete body.withoutCi; }
  return body;
}

function tcOverrides(nwList, crList) {
  return {
    NORTHWIND: { V1: { tcIdList: clone(nwList) }, V2: { tcIdList: clone(nwList) } },
    CONTOSO: { V1: { tcIdList: clone(crList) }, V2: { tcIdList: clone(crList) } }
  };
}

function baseConfig() {
  return {
    _README: "DEMO BUILD - every value here is synthetic. Edit anything: the mock layer reads "
      + "this exactly as server.py reads config.json. 'targets' = per-affiliate / per-webview-version "
      + "connection + headers. 'features[x].body' = the default request body. "
      + "'features[x].overrides.<TARGET>.<VERSION>' = values deep-merged on top of it. "
      + "'features[x].randomize' = which fields are re-generated on every send.",
    server: { allowedOrigins: [] },
    defaults: {
      timeZone: "KST",
      contentType: "application/json",
      timeoutSeconds: 30,
      captureKeys: ["userId", "userKey", "userNo", "ciKey", "accessToken", "refreshToken",
        "accountId", "bankAccRegNo", "bankCode", "bankAccount", "bankName", "cardId", "cardNo",
        "par", "applyId", "applicationId", "cardApplyNo", "mobileCardNo", "mobileCardCVC",
        "mobileCardPar", "mobileCardExpiryDate"]
    },
    randomFields: {
      ci: { type: "token", length: 88, prefix: "DEMOCI", charset: "alphanumeric",
            _note: "length is the TOTAL length including the prefix" },
      loginId: { type: "email", localLength: 8, domain: "demo.invalid", charset: "lower_alphanumeric" },
      email: { type: "email", localLength: 9, domain: "demo.invalid", charset: "lower_alphanumeric" },
      mobileNumber: { type: "mobile", prefix: "010", digits: 8,
                      _note: "not randomized by default" }
    },
    cardSource: {
      _README: "DEMO - the 'portal' is in-memory. No credentials are stored and none are needed.",
      enabled: true,
      autoFetch: true,
      baseUrl: "https://portal.demo.invalid",
      email: "qa@demo.invalid",
      password: "",
      verifyTls: false,
      timeoutSeconds: 45,
      language: "en",
      statusFilter: "ACTIVE",
      maxCardAttempts: 12,
      projects: {
        V1: { name: "Demo-P1-P2-NW", projectId: "99000100000000001" },
        V2: { name: "Demo-P3-P4-NW", projectId: "99000100000000002" }
      },
      projectsByTarget: {
        NORTHWIND: { V1: { name: "Demo-P1-P2-NW" }, V2: { name: "Demo-P3-P4-NW" } },
        CONTOSO: { V1: { name: "Contoso-Revamp-P1-P2" }, V2: { name: "Demo-P1-P2-CR" } }
      },
      fieldMap: {
        physicalCardNo: "cardNo",
        physicalCardExpDate: "expiryDate",
        physicalCardCVC: "cvc",
        extMobileCardPar: "par"
      }
    },
    targets: {
      NORTHWIND: {
        label: "Northwind Foods",
        versions: {
          V1: { baseUrl: DEMO_BASE_URL, aspId: NW_ASP,
                accessKey: "demo_key_4a1f7c92e85b30d6", endpoints: clone(ENDPOINTS) },
          V2: { _note: "V2 uses the same path and AspId as V1 - only the access key differs",
                baseUrl: DEMO_BASE_URL, aspId: NW_ASP,
                accessKey: "demo_key_b7e2095d13ca8f44", endpoints: clone(ENDPOINTS) }
        }
      },
      CONTOSO: {
        label: "Contoso Retail",
        versions: {
          V1: { baseUrl: DEMO_BASE_URL, aspId: CR_ASP,
                accessKey: "demo_key_6c5309aef21b7d80", endpoints: clone(ENDPOINTS) },
          V2: { baseUrl: DEMO_BASE_URL, aspId: CR_ASP,
                accessKey: "demo_key_e083b14f7a62c9d5", endpoints: clone(ENDPOINTS) }
        }
      }
    },
    features: {
      user_registration: {
        order: 1, label: "User Registration", method: "POST",
        randomize: ["ci", "loginId", "email"],
        body: registrationBody({}),
        overrides: tcOverrides(["900101", "900102"], ["900201"])
      },
      user_registration_without_ci: {
        order: 1.1, label: "Without CI", method: "POST", parent: "user_registration",
        runAllDefault: false, randomize: ["loginId", "email"],
        randomFields: {
          loginId: { type: "email", localLength: 8, domain: "mail.invalid", charset: "lower_alphanumeric" },
          email: { type: "email", localLength: 9, domain: "mail.invalid", charset: "lower_alphanumeric" }
        },
        body: registrationBody({ withoutCi: true, loginId: "demo0002@mail.invalid",
          email: "demo0002x@mail.invalid", birthDate: "19811128", userName: "김철수" }),
        overrides: tcOverrides(["900101", "900102"], ["900201"])
      },
      user_registration_without_ci_auto_recharge: {
        order: 1.2, label: "Without CI- Auto Recharge", method: "POST", parent: "user_registration",
        runAllDefault: false, randomize: ["loginId", "email"],
        randomFields: {
          loginId: { type: "email", localLength: 8, domain: "mail.invalid", charset: "lower_alphanumeric" },
          email: { type: "email", localLength: 9, domain: "mail.invalid", charset: "lower_alphanumeric" }
        },
        body: registrationBody({ withoutCi: true, loginId: "demo0003@mail.invalid",
          email: "demo0003x@mail.invalid" }),
        overrides: tcOverrides([900101, 900102], [900201])
      },
      bank_account_registration: {
        order: 2, label: "Bank Account Registration", method: "POST", randomize: [],
        _note: "{{userId}} is filled from the Session of the SELECTED affiliate + webview version.",
        body: {
          userId: "{{userId}}", bankAccount: "9000000000012", bankCode: "999",
          bankName: "데모은행", userName: "홍길동", birthDate: "19920211",
          langCode: "ko", userType: "NORMAL", creationType: "FACE"
        },
        overrides: { NORTHWIND: { V1: {}, V2: {} }, CONTOSO: { V1: {}, V2: {} } }
      },
      auto_recharge_bank_registration: {
        order: 2.1, label: "Auto Recharge", method: "POST",
        randomize: ["ci", "loginId", "email"], runAllDefault: false,
        parent: "bank_account_registration", role: "user_registration",
        _roleNote: "The cURL this was built from calls /user/registration and returns a userId, "
          + "so it counts as a user registration in Records and in the session.",
        tooltip: ["Auto Recharge - ARS test account", "", "bankCode      998",
          "bankName      테스트은행", "dateOfBirth   19900101", "bankAccount   9000000000998",
          "name          김철수", "mobileNumber  a number that can receive ARS calls"],
        body: registrationBody({ loginId: "demo0004@demo.invalid", email: "demo0004x@demo.invalid" }),
        overrides: tcOverrides(["900101", "900102"], ["900201"])
      },
      auto_recharge_bank_registration_change_account: {
        order: 2.2, label: "Auto Recharge- Change Account", method: "POST",
        randomize: ["ci", "loginId", "email"], runAllDefault: false,
        parent: "bank_account_registration", role: "user_registration",
        _note: "Built from a pasted cURL whose access key belongs to a second demo project.",
        body: registrationBody({ loginId: "demo0005@demo.invalid", email: "demo0005x@demo.invalid",
          birthDate: "19820716", userName: "김철수" }),
        overrides: tcOverrides(["900101", "900102"], ["900201"])
      },
      bank_account_inquiry: {
        order: 3, label: "Bank Account Inquiry", method: "POST", randomize: [],
        _note: "{{userId}} = the user whose bank account was registered in step 2. NOTE: the ARS "
          + "registration in step 2 is not instantly visible here - fired within a second it can "
          + "answer 200 with every bankAcc* field null. Wait a few seconds and send again; "
          + "bankCode is what step 4 needs.",
        body: { userId: "{{userId}}" },
        overrides: { NORTHWIND: { V1: {}, V2: {} }, CONTOSO: { V1: {}, V2: {} } }
      },
      pg_info_inquiry: {
        order: 4, label: "PG Info Inquiry", method: "POST", randomize: [],
        _note: "{{bankCode}} comes from the step 3 response (bankAccForNormalRcg.bankCode).",
        body: { bankCode: "{{bankCode}}" },
        overrides: { NORTHWIND: { V1: {}, V2: {} }, CONTOSO: { V1: {}, V2: {} } }
      },
      apply_card: {
        order: 5, label: "Apply Card", method: "POST", randomize: [],
        _note: "{{userId}} comes from step 1 on the selected target. serviceId picks the product; "
          + "isDeliveryRequired true = physical/plastic card, false = virtual card.",
        body: {
          userInfo: { userId: "{{userId}}", addressInfo: clone(ADDRESS) },
          serviceId: "900001000010000",
          isDeliveryRequired: true
        },
        options: {
          serviceId: [
            { value: "900001000010000", label: "900001000010000 — Northwind Prepay Classic" },
            { value: "900001000020000", label: "900001000020000 — Northwind Prepay Gold" },
            { value: "900001000030000", label: "900001000030000 — Northwind Payroll" },
            { value: "900002000013000", label: "900002000013000 — Contoso Retail Card" },
            { value: "900002000042000", label: "900002000042000 — Contoso Gift Card" }
          ],
          isDeliveryRequired: [
            { value: true, label: "true — physical / plastic card (delivery)" },
            { value: false, label: "false — virtual card (no delivery)" }
          ]
        },
        overrides: {
          NORTHWIND: { V1: {}, V2: {} },
          CONTOSO: { V1: { serviceId: "900002000013000" }, V2: { serviceId: "900002000013000" } }
        }
      },
      card_registration: {
        order: 6, label: "Card Registration", method: "POST", randomize: [], cardSource: true,
        _note: "{{cardApplyNo}} comes from step 5 and {{userId}} from step 1 - they must belong "
          + "to the same user. The three physicalCard* fields identify the actual plastic card "
          + "and are filled from the portal.",
        body: {
          cardApplyNo: "{{cardApplyNo}}", userId: "{{userId}}",
          physicalCardNo: "", physicalCardExpDate: "", physicalCardCVC: "",
          tcList: [], extMobileCardPar: ""
        },
        options: {},
        overrides: { NORTHWIND: { V1: {}, V2: {} }, CONTOSO: { V1: {}, V2: {} } }
      }
    }
  };
}

/* ------------------------------------------------------- the demo portal */
var PROJECTS = [
  { projectId: "99000100000000001", name: "Demo-P1-P2-NW", aspId: NW_ASP, projectStatus: "ACTIVE",
    keyType: "OASL", accessKey: "demo_key_4a1f7c92e85b30d6",
    services: [
      { serviceId: "900001000010000", name: "Northwind Prepay Classic", cards: 180 },
      { serviceId: "900001000020000", name: "Northwind Prepay Gold", cards: 120 }
    ] },
  { projectId: "99000100000000002", name: "Demo-P3-P4-NW", aspId: NW_ASP, projectStatus: "ACTIVE",
    keyType: "OASL", accessKey: "demo_key_b7e2095d13ca8f44",
    services: [
      { serviceId: "900001000010000", name: "Northwind Prepay Classic", cards: 96 },
      { serviceId: "900001000030000", name: "Northwind Payroll", cards: 84 }
    ] },
  { projectId: "99000100000000003", name: "Northwind-Pilot-2026", aspId: NW_ASP, projectStatus: "DRAFT",
    keyType: "OASL", accessKey: "demo_key_2d9c6a0b58e4f371",
    services: [
      { serviceId: "900001000040000", name: "Northwind Pilot", cards: 42 }
    ] },
  { projectId: "99000200000000001", name: "Contoso-Revamp-P1-P2", aspId: CR_ASP, projectStatus: "ACTIVE",
    keyType: "OASL", accessKey: "demo_key_6c5309aef21b7d80",
    services: [
      { serviceId: "900002000013000", name: "Contoso Retail Card", cards: 150 },
      { serviceId: "900002000042000", name: "Contoso Gift Card", cards: 110 }
    ] },
  { projectId: "99000200000000002", name: "Demo-P1-P2-CR", aspId: CR_ASP, projectStatus: "ACTIVE",
    keyType: "OASL", accessKey: "demo_key_e083b14f7a62c9d5",
    services: [
      { serviceId: "900002000013000", name: "Contoso Retail Card", cards: 92 },
      { serviceId: "900002000011000", name: "Contoso Starter", cards: 75 }
    ] }
];

/* The card pool, rebuilt from one fixed seed - identical on every load and after
   every Reset, so a rehearsed demo quotes the same numbers twice. */
function buildCards() {
  var next = rng(20261215);
  var byProject = {};
  PROJECTS.forEach(function (project) {
    var rows = [];
    project.services.forEach(function (service) {
      for (var i = 0; i < service.cards; i += 1) {
        var roll = next();
        var status = roll < 0.72 ? "ACTIVE" : (roll < 0.94 ? "TERMINATED" : "SUSPENDED");
        rows.push({
          cardNo: demoCardNo(next),
          expiryDate: pick(next, ["3012", "3112", "3212", "3308", "3608", "3712"]),
          cvc: digits(next, 3),
          par: demoPar(next),
          status: status,
          serviceId: service.serviceId
        });
      }
    });
    byProject[project.name] = rows;
  });
  return byProject;
}

var CARD_POOL = buildCards();

function projectByName(name) {
  var wanted = String(name || "").trim();
  for (var i = 0; i < PROJECTS.length; i += 1) {
    if (PROJECTS[i].name === wanted) return PROJECTS[i];
  }
  return null;
}

function aspCode(value) {
  var text = String(value === null || value === undefined ? "" : value).trim();
  return text.length >= 6 && /^\d+$/.test(text) ? text.slice(0, 6) : "";
}

/* =========================================================================
   Seed state: a believable ledger so Records, History, filters, pagination
   and the CSV export are never looking at an empty table.
   ========================================================================= */
var SUCCESS = { code: "000_000", description: "Success." };

function respHeaders(date, aspId, userId, length) {
  return {
    "X-KM-Response-Count": "1",
    "X-KM-User-MpaId": userId ? (String(userId) + "246813579").repeat(4).slice(0, 32) : "",
    "X-KM-UserId": userId ? String(userId) : "",
    "X-KM-Request-Count": "1",
    "Date": date.toUTCString(),
    "X-KM-Correlation-Id": correlationId(date),
    "X-KM-User-AspId": aspId,
    "Content-Type": "application/json;charset=UTF-8",
    "X-KM-UserName": "",
    "Content-Length": String(length || 128),
    "connection": "close"
  };
}

function makeRecord(config, options) {
  var target = options.target, version = options.version, feature = options.feature;
  var conn = config.targets[target].versions[version];
  var date = options.date;
  var path = conn.endpoints[feature] || "";
  var record = {
    timestamp: isoSeconds(date),
    feature: feature,
    target: target,
    version: version,
    affiliate: config.targets[target].label,
    projectName: options.projectName || "",
    request: {
      url: conn.baseUrl.replace(/\/+$/, "") + path,
      method: "POST",
      headers: buildHeaders(conn.aspId, conn.accessKey, "KST", "application/json"),
      body: options.body
    },
    response: {
      status: options.status === undefined ? 200 : options.status,
      reason: options.reason === undefined ? "OK" : options.reason,
      headers: respHeaders(date, conn.aspId, options.userId, JSON.stringify(options.responseBody || "").length),
      body: options.responseBody,
      elapsedMs: options.elapsedMs || (420 + Math.floor(Math.random() * 900))
    },
    _file: historyName(date, feature, target, version)
  };
  record.request.headers["X-KM-Tran-Time"] = stamp(date);
  record.request.headers["X-KM-Correlation-Id"] = correlationId(date);
  return record;
}

/* One scripted flow, as deep as `depth` takes it:
   1 user only | 2 + bank reg | 3 + inquiry | 4 + pg info | 5 + apply card | 6 + card registration */
function seedFlow(config, state, next, options) {
  var target = options.target, version = options.version, project = options.projectName;
  var at = new Date(options.at);
  var records = [];
  var userId = demoUserId(next);
  var loginId = "demo" + digits(next, 4) + "@demo.invalid";
  var email = "demo" + digits(next, 5) + "@demo.invalid";
  var mobile = "010" + digits(next, 8);
  var serviceId = options.serviceId;
  var feature = options.feature || "user_registration";

  function step(seconds) { at = new Date(at.getTime() + seconds * 1000); return at; }

  var regBody = registrationBody({
    ci: demoCi(next), loginId: loginId, email: email, mobileNumber: mobile,
    tcIdList: target === "NORTHWIND" ? ["900101", "900102"] : ["900201"]
  });
  records.push(makeRecord(config, {
    target: target, version: version, feature: feature, date: at, projectName: project,
    userId: userId, body: regBody,
    responseBody: {
      userId: userId,
      basicCardInfo: { par: demoPar(next), cardNo: demoCardNo(next), expiryDate: "991231",
                       serviceId: serviceId },
      response: clone(SUCCESS)
    }
  }));

  if (options.depth >= 2) {
    var account = demoAccountNo(next);
    records.push(makeRecord(config, {
      target: target, version: version, feature: "bank_account_registration", date: step(4),
      projectName: project, userId: userId,
      body: { userId: userId, bankAccount: account, bankCode: "999", bankName: "데모은행",
              userName: "홍길동", birthDate: "19920211", langCode: "ko", userType: "NORMAL",
              creationType: "FACE" },
      responseBody: { bankAccRegNo: "AR" + stamp(at) + digits(next, 6),
                      response: { code: "000_000", description: "Success.", detailDescription: null } }
    }));
    if (options.depth >= 3) {
      records.push(makeRecord(config, {
        target: target, version: version, feature: "bank_account_inquiry", date: step(9),
        projectName: project, userId: userId, body: { userId: userId },
        responseBody: {
          bankAccForNormalRcg: { bankCode: "999", bankAccount: account, bankName: "데모은행" },
          bankAccForAutoRcg: target === "CONTOSO" ? null
            : { bankCode: "999", bankAccount: account, bankName: "데모은행" },
          bankAccForAccTransferPay: null,
          isAutoRcgAccRegAllowed: target === "CONTOSO",
          isAccTransferPayRegAllowed: true,
          response: clone(SUCCESS)
        }
      }));
    }
    if (options.depth >= 4) {
      records.push(makeRecord(config, {
        target: target, version: version, feature: "pg_info_inquiry", date: step(1),
        projectName: project, userId: userId, body: { bankCode: "999" },
        responseBody: { normalRcg: "FIRM_BANK", autoRcg: "FIRM_BANK", response: clone(SUCCESS) }
      }));
    }
  }

  var applyNo = null;
  if (options.depth >= 5) {
    applyNo = "CA" + stamp(step(2)) + digits(next, 6);
    records.push(makeRecord(config, {
      target: target, version: version, feature: "apply_card", date: at, projectName: project,
      userId: userId,
      body: { userInfo: { userId: userId, addressInfo: clone(ADDRESS) },
              serviceId: serviceId, isDeliveryRequired: options.depth >= 6 },
      responseBody: {
        cardApplyNo: applyNo, mobileCardNo: demoCardNo(next), mobileCardCVC: digits(next, 3),
        mobileCardPar: demoPar(next), mobileCardExpiryDate: "20361231", response: clone(SUCCESS)
      }
    }));
  }

  if (options.depth >= 6 && applyNo) {
    var pool = (CARD_POOL[project] || []).filter(function (card) {
      return card.status === "ACTIVE" && card.serviceId === serviceId
        && !state.usedCards[card.cardNo];
    });
    var card = pool[0];
    if (card) {
      state.usedCards[card.cardNo] = { code: "000_000", at: isoSeconds(at) };
      records.push(makeRecord(config, {
        target: target, version: version, feature: "card_registration", date: step(11),
        projectName: project, userId: userId,
        body: { cardApplyNo: applyNo, userId: userId, physicalCardNo: card.cardNo,
                physicalCardExpDate: card.expiryDate, physicalCardCVC: card.cvc,
                tcList: [], extMobileCardPar: card.par },
        responseBody: { mobileCardNo: null, par: null, response: clone(SUCCESS) }
      }));
    }
  }

  return records;
}

function seedState() {
  var config = baseConfig();
  var state = {
    version: 1,
    config: config,
    accounts: { demo: { username: "demo", display: "Demo User", role: "owner",
                        created: "2026-12-01T09:00:00" } },
    token: null,
    tokenUser: null,
    history: [],
    usedCards: {},
    failures: true,
    counter: 1
  };

  var next = rng(777001);
  var day = 24 * 3600 * 1000;
  var base = Date.now() - 11 * day;

  var flows = [
    { target: "NORTHWIND", version: "V1", projectName: "Demo-P1-P2-NW", serviceId: "900001000010000", depth: 6, at: base + 0 * day + 9.2 * 3600000 },
    { target: "NORTHWIND", version: "V1", projectName: "Demo-P1-P2-NW", serviceId: "900001000010000", depth: 5, at: base + 0 * day + 11.6 * 3600000 },
    { target: "CONTOSO", version: "V1", projectName: "Contoso-Revamp-P1-P2", serviceId: "900002000013000", depth: 6, at: base + 1 * day + 10.1 * 3600000 },
    { target: "NORTHWIND", version: "V2", projectName: "Demo-P3-P4-NW", serviceId: "900001000010000", depth: 4, at: base + 2 * day + 14.4 * 3600000 },
    { target: "NORTHWIND", version: "V1", projectName: "Demo-P1-P2-NW", serviceId: "900001000020000", depth: 6, at: base + 3 * day + 9.8 * 3600000 },
    { target: "CONTOSO", version: "V2", projectName: "Demo-P1-P2-CR", serviceId: "900002000013000", depth: 5, at: base + 3 * day + 16.2 * 3600000 },
    { target: "NORTHWIND", version: "V1", projectName: "Demo-P1-P2-NW", serviceId: "900001000010000", depth: 1, at: base + 4 * day + 11.0 * 3600000, feature: "user_registration_without_ci" },
    { target: "CONTOSO", version: "V1", projectName: "Contoso-Revamp-P1-P2", serviceId: "900002000042000", depth: 6, at: base + 5 * day + 10.7 * 3600000 },
    { target: "NORTHWIND", version: "V2", projectName: "Demo-P3-P4-NW", serviceId: "900001000010000", depth: 6, at: base + 6 * day + 13.3 * 3600000 },
    { target: "NORTHWIND", version: "V1", projectName: "Demo-P1-P2-NW", serviceId: "900001000010000", depth: 2, at: base + 7 * day + 9.4 * 3600000, feature: "auto_recharge_bank_registration" },
    { target: "CONTOSO", version: "V2", projectName: "Demo-P1-P2-CR", serviceId: "900002000011000", depth: 5, at: base + 8 * day + 15.1 * 3600000 },
    { target: "NORTHWIND", version: "V1", projectName: "Demo-P1-P2-NW", serviceId: "900001000010000", depth: 6, at: base + 9 * day + 10.2 * 3600000 },
    { target: "NORTHWIND", version: "V1", projectName: "Demo-P1-P2-NW", serviceId: "900001000010000", depth: 3, at: base + 10 * day + 11.9 * 3600000 },
    { target: "CONTOSO", version: "V1", projectName: "Contoso-Revamp-P1-P2", serviceId: "900002000013000", depth: 6, at: base + 10 * day + 14.8 * 3600000 }
  ];

  flows.forEach(function (flow) {
    seedFlow(config, state, next, flow).forEach(function (record) { state.history.push(record); });
  });

  /* three recorded failures, so the History table is not uniformly green */
  var failAt = new Date(base + 2 * day + 15.9 * 3600000);
  state.history.push(makeRecord(config, {
    target: "CONTOSO", version: "V1", feature: "user_registration", date: failAt,
    projectName: "Contoso-Revamp-P1-P2",
    body: registrationBody({ ci: demoCi(next), tcIdList: [] }),
    responseBody: { response: { code: "001_008", description: "Invalid terms and conditions data." } }
  }));
  failAt = new Date(base + 6 * day + 13.9 * 3600000);
  state.history.push(makeRecord(config, {
    target: "NORTHWIND", version: "V2", feature: "pg_info_inquiry", date: failAt,
    projectName: "Demo-P3-P4-NW", body: { bankCode: "99" },
    responseBody: { response: { code: "000_015",
      description: "The length of value does not match. bankCode (size must be between 3 and 3)" } }
  }));
  failAt = new Date(base + 9 * day + 10.6 * 3600000);
  var mapped = (CARD_POOL["Demo-P1-P2-NW"] || []).filter(function (c) {
    return c.status === "ACTIVE" && c.serviceId === "900001000010000" && !state.usedCards[c.cardNo];
  })[0];
  if (mapped) {
    /* on a user who really was registered, so the ledger holds no row without a
       registration behind it - the API answers 200 with an error code, which
       build_records counts, exactly as server.py does */
    var owner = null;
    state.history.forEach(function (record) {
      if (owner === null && record.target === "NORTHWIND" && record.version === "V1"
          && featureRoleIn(config, record.feature) === "user_registration"
          && asDict(asDict(record.response).body).userId) {
        owner = asDict(asDict(record.response).body).userId;
      }
    });
    state.usedCards[mapped.cardNo] = { code: "003_027", at: isoSeconds(failAt) };
    state.history.push(makeRecord(config, {
      target: "NORTHWIND", version: "V1", feature: "card_registration", date: failAt,
      projectName: "Demo-P1-P2-NW",
      body: { cardApplyNo: "CA" + stamp(failAt) + digits(next, 6), userId: owner,
              physicalCardNo: mapped.cardNo, physicalCardExpDate: mapped.expiryDate,
              physicalCardCVC: mapped.cvc, tcList: [], extMobileCardPar: mapped.par },
      responseBody: { response: { code: "003_029", description: "Card not found." } }
    }));
  }

  /* a handful of cards marked as spent by earlier testing, so `usedHere` is never 0 */
  PROJECTS.forEach(function (project) {
    var free = (CARD_POOL[project.name] || []).filter(function (c) {
      return c.status === "ACTIVE" && !state.usedCards[c.cardNo];
    });
    free.slice(0, Math.max(3, Math.floor(free.length * 0.06))).forEach(function (card) {
      state.usedCards[card.cardNo] = { code: "003_027", at: "2026-12-05T10:00:00" };
    });
  });

  state.history.sort(function (a, b) { return a._file < b._file ? -1 : (a._file > b._file ? 1 : 0); });
  return state;
}

/* featureRole() reads the live config; the seed builder needs the same answer
   against the config it is still assembling. */
function featureRoleIn(config, key) {
  var found = (config.features || {})[key];
  if (!found) return key;
  return found.role || found.parent || key;
}

function emptyState() {
  var state = seedState();
  state.history = [];
  state.usedCards = {};
  return state;
}

/* ------------------------------------------------------------- live state */
var DB = readStore();
if (!DB || DB.version !== 1) {
  DB = seedState();
  writeStore(DB);
}
if (!DB.usedCards) DB.usedCards = {};
if (!DB.accounts) DB.accounts = {};

function save() { writeStore(DB); }

/* flags that live for one page load, which is what makes a rehearsal repeatable:
   open the page, run the flow, watch 003_027 recover - every time. */
var runtime = { firstCardRegDone: false, inquired: {} };

/* =========================================================================
   config_store.py port
   ========================================================================= */
function cfg() { return DB.config; }

function targetKeys() { return Object.keys(cfg().targets); }

function targetLabel(key) { return (cfg().targets[key] || {}).label || key; }

function versionKeys(target) { return Object.keys(cfg().targets[target].versions); }

function connection(target, version) {
  var entry = cfg().targets[target];
  if (!entry) throw new MockError(400, "KeyError: '" + target + "'");
  var conn = entry.versions[version];
  if (!conn) throw new MockError(400, "KeyError: '" + version + "'");
  return conn;
}

function endpointOf(target, version, feature) {
  return (connection(target, version).endpoints || {})[feature] || "";
}

function featureKeys() {
  var features = cfg().features;
  return Object.keys(features).sort(function (a, b) {
    return (features[a].order === undefined ? 99 : features[a].order)
      - (features[b].order === undefined ? 99 : features[b].order);
  });
}

function featureOf(key) {
  var found = cfg().features[key];
  if (!found) throw new MockError(400, "KeyError: '" + key + "'");
  return found;
}

function featureRole(key) {
  var found = cfg().features[key];
  if (!found) return key;
  return found.role || found.parent || key;
}

function resolvedBody(feature, target, version) {
  var entry = featureOf(feature);
  var override = (((entry.overrides || {})[target] || {})[version]) || {};
  return deepMerge(entry.body || {}, override);
}

function randomSpecs(feature) {
  var own = (cfg().features[feature] || {}).randomFields || {};
  return deepMerge(cfg().randomFields, own);
}

function bootstrapPayload() {
  return {
    targets: targetKeys().map(function (key) {
      return {
        key: key,
        label: targetLabel(key),
        versions: versionKeys(key).map(function (version) {
          var conn = connection(key, version);
          var out = { key: version };
          Object.keys(conn).forEach(function (field) { out[field] = clone(conn[field]); });
          return out;
        })
      };
    }),
    features: featureKeys().map(function (key) {
      var entry = featureOf(key);
      return {
        key: key,
        label: entry.label || key,
        method: entry.method || "POST",
        randomize: entry.randomize || [],
        runAllDefault: entry.runAllDefault === undefined ? true : entry.runAllDefault,
        parent: entry.parent || "",
        tooltip: entry.tooltip || "",
        role: featureRole(key)
      };
    }),
    defaults: clone(cfg().defaults),
    randomFields: clone(cfg().randomFields)
  };
}

/* =========================================================================
   history / records / session-seed - server.py ports
   ========================================================================= */
function historySorted() {                 /* newest first, as sorted(listdir, reverse=True) */
  return DB.history.slice().sort(function (a, b) {
    return a._file < b._file ? 1 : (a._file > b._file ? -1 : 0);
  });
}

function historyList(limit) {
  return historySorted().slice(0, limit || 300).map(function (record) {
    return {
      file: record._file,
      timestamp: record.timestamp || "",
      feature: record.feature || "",
      affiliate: record.affiliate || record.target || "",
      version: record.version || "",
      projectName: record.projectName || "",
      status: (record.response || {}).status === undefined ? null : record.response.status,
      elapsedMs: (record.response || {}).elapsedMs === undefined ? null : record.response.elapsedMs
    };
  });
}

function asDict(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function okStatus(status) {
  return typeof status === "number" && status >= 200 && status < 300;
}

function buildRecords() {
  var users = {}, order = [];

  function userSlot(userId, record) {
    var key = String(userId);
    if (!users[key]) {
      order.push(key);
      users[key] = {
        userId: userId, affiliate: record.affiliate || "", target: record.target || "",
        version: record.version || "", registeredAt: "", loginId: "", email: "",
        mobileNumber: "", basicCardNo: "", projectName: "", cards: {}, cardOrder: []
      };
    }
    return users[key];
  }

  /* oldest first, exactly as sorted(os.listdir(HISTORY_DIR)) gives them */
  DB.history.slice().sort(function (a, b) {
    return a._file < b._file ? -1 : (a._file > b._file ? 1 : 0);
  }).forEach(function (record) {
    if (!okStatus(asDict(record.response).status)) return;
    var role = featureRole(record.feature || "");
    var requestBody = asDict(asDict(record.request).body);
    var responseBody = asDict(asDict(record.response).body);

    if (role === "user_registration") {
      var userId = responseBody.userId;
      if (userId === undefined || userId === null) return;
      var slot = userSlot(userId, record);
      slot.projectName = record.projectName || slot.projectName;
      slot.registeredAt = record.timestamp || "";
      slot.affiliate = record.affiliate || slot.affiliate;
      slot.target = record.target || slot.target;
      slot.version = record.version || slot.version;
      slot.loginId = requestBody.loginId || "";
      slot.email = requestBody.email || "";
      slot.mobileNumber = requestBody.mobileNumber || "";
      slot.basicCardNo = asDict(responseBody.basicCardInfo).cardNo || "";
    } else if (role === "apply_card") {
      var owner = asDict(requestBody.userInfo).userId;
      if (owner === undefined) owner = requestBody.userId;
      var applyNo = responseBody.cardApplyNo;
      if (owner === undefined || owner === null || !applyNo) return;
      var applySlot = userSlot(owner, record);
      if (!applySlot.projectName) applySlot.projectName = record.projectName || "";
      if (!applySlot.cards[applyNo]) applySlot.cardOrder.push(applyNo);
      applySlot.cards[applyNo] = {
        cardApplyNo: applyNo,
        appliedAt: record.timestamp || "",
        serviceId: requestBody.serviceId || "",
        isDeliveryRequired: requestBody.isDeliveryRequired === undefined
          ? null : requestBody.isDeliveryRequired,
        mobileCardNo: responseBody.mobileCardNo || "",
        mobileCardCVC: responseBody.mobileCardCVC || "",
        mobileCardExpiry: responseBody.mobileCardExpiryDate || "",
        physicalCardNo: "", physicalCardExpDate: "", physicalCardCVC: "", registeredAt: ""
      };
    } else if (role === "card_registration") {
      var cardUser = requestBody.userId;
      var cardApplyNo = requestBody.cardApplyNo;
      if (cardUser === undefined || cardUser === null || !cardApplyNo) return;
      var regSlot = userSlot(cardUser, record);
      if (!regSlot.cards[cardApplyNo]) {
        regSlot.cardOrder.push(cardApplyNo);
        regSlot.cards[cardApplyNo] = {
          cardApplyNo: cardApplyNo, appliedAt: "", serviceId: "", isDeliveryRequired: null,
          mobileCardNo: "", mobileCardCVC: "", mobileCardExpiry: ""
        };
      }
      var card = regSlot.cards[cardApplyNo];
      card.physicalCardNo = requestBody.physicalCardNo || "";
      card.physicalCardExpDate = requestBody.physicalCardExpDate || "";
      card.physicalCardCVC = requestBody.physicalCardCVC || "";
      card.registeredAt = record.timestamp || "";
    }
  });

  var rows = [];
  order.forEach(function (key) {
    var slot = users[key];
    var base = {
      userId: slot.userId, affiliate: slot.affiliate, target: slot.target, version: slot.version,
      projectName: slot.projectName, registeredAt: slot.registeredAt, loginId: slot.loginId,
      email: slot.email, mobileNumber: slot.mobileNumber, basicCardNo: slot.basicCardNo
    };
    if (!slot.cardOrder.length) {
      rows.push(deepMerge(base, { cardType: "No card", cardApplyNo: "", appliedAt: "",
        mobileCardNo: "", physicalCardNo: "", serviceId: "", isDeliveryRequired: null,
        cardRegisteredAt: "" }));
      return;
    }
    slot.cardOrder.forEach(function (applyNo) {
      var card = slot.cards[applyNo];
      rows.push(deepMerge(base, {
        cardType: card.physicalCardNo ? "Physical / Plastic Card" : "Mobile / Virtual Card",
        cardApplyNo: card.cardApplyNo || "",
        appliedAt: card.appliedAt || "",
        serviceId: card.serviceId || "",
        isDeliveryRequired: card.isDeliveryRequired === undefined ? null : card.isDeliveryRequired,
        mobileCardNo: card.mobileCardNo || "",
        physicalCardNo: card.physicalCardNo || "",
        cardRegisteredAt: card.registeredAt || ""
      }));
    });
  });

  /* server.py sorts on the TUPLE (registeredAt or "", str(userId)), reversed.
     Comparing a joined string instead would be wrong: any separator that ranks
     above a digit lifts an empty date to the top rather than dropping it to the
     bottom. Compare the fields in order, as Python does. */
  rows.sort(function (a, b) {
    var leftDate = a.registeredAt || "", rightDate = b.registeredAt || "";
    if (leftDate !== rightDate) return leftDate < rightDate ? 1 : -1;
    var leftId = String(a.userId), rightId = String(b.userId);
    if (leftId !== rightId) return leftId < rightId ? 1 : -1;
    return 0;
  });
  return rows;
}

function latestSession(target, version) {
  var captureKeys = (cfg().defaults || {}).captureKeys || [];
  var records = historySorted().slice(0, 250).filter(function (record) {
    return record.target === target && record.version === version
      && okStatus(asDict(record.response).status);
  });

  var anchor = null, seed = {};
  for (var i = 0; i < records.length; i += 1) {
    if (featureRole(records[i].feature) !== "user_registration") continue;
    var responseBody = asDict(asDict(records[i].response).body);
    anchor = responseBody.userId;
    var requestBody = asDict(asDict(records[i].request).body);
    ["ci", "loginId", "email", "mobileNumber"].forEach(function (key) {
      if (typeof requestBody[key] === "string") seed[key] = requestBody[key];
    });
    var captured = findValues(responseBody, captureKeys);
    Object.keys(captured).forEach(function (key) { seed[key] = captured[key]; });
    seed.userId = anchor;
    break;
  }
  if (anchor === null || anchor === undefined) return {};

  records.forEach(function (record) {
    if (featureRole(record.feature) === "user_registration") return;
    var requestBody = asDict(asDict(record.request).body);
    var owner = requestBody.userId;
    if (owner === undefined || owner === null) owner = asDict(requestBody.userInfo).userId;
    if (owner !== undefined && owner !== null && owner !== anchor) return;
    var found = findValues(asDict(asDict(record.response).body), captureKeys);
    Object.keys(found).forEach(function (key) {
      if (!(key in seed)) seed[key] = found[key];
    });
  });
  return seed;
}

/* =========================================================================
   portal: cards, projects, stock
   ========================================================================= */
function attemptedPhysicalCards() {
  var used = {};
  Object.keys(DB.usedCards).forEach(function (number) { used[number] = true; });
  DB.history.forEach(function (record) {
    if (String(record._file).indexOf("card_registration") === -1) return;
    var number = asDict(asDict(record.request).body).physicalCardNo;
    if (number) used[String(number)] = true;
  });
  return used;
}

function rememberUsedCard(number, code) {
  if (!number) return;
  DB.usedCards[String(number)] = { code: code, at: isoSeconds(new Date()) };
  save();
}

function lastAppliedService(target, version) {
  var records = historySorted();
  for (var i = 0; i < records.length; i += 1) {
    var record = records[i];
    if (String(record._file).indexOf("apply_card") === -1) continue;
    if (record.target !== target || record.version !== version) continue;
    if (!okStatus(asDict(record.response).status)) continue;
    var service = asDict(asDict(record.request).body).serviceId;
    if (service) return String(service);
  }
  return null;
}

function chosenProjectFor(target, version) {
  var source = cfg().cardSource || {};
  var byTarget = ((source.projectsByTarget || {})[target] || {})[version];
  return byTarget || (source.projects || {})[version] || null;
}

function selectedAsp(payload) {
  var explicit = String(payload.aspId || "").trim();
  if (aspCode(explicit)) return explicit;
  try {
    return String(connection(payload.target || "", payload.version || "").aspId || "").trim();
  } catch (error) {
    return "";
  }
}

function pickPortalCard(target, version, extraExclude, projectName, prefer) {
  var source = cfg().cardSource || {};
  if (!source.enabled) throw new MockError(400, "ValueError: cardSource is disabled in config.json");

  var chosen = projectName ? { name: projectName } : chosenProjectFor(target, version);
  if (!chosen) {
    throw new MockError(400, "ValueError: no portal project configured for " + target + " / "
      + version + " - type a Project Name in the Target panel, or add one to config.json");
  }
  var name = chosen.name;
  var project = projectByName(name);
  if (!project) throw new PortalError("project '" + name + "' not found for this portal account");

  var used = attemptedPhysicalCards();
  (extraExclude || []).forEach(function (value) { if (value) used[String(value)] = true; });

  if (!prefer) prefer = lastAppliedService(target, version);
  if (!prefer) {
    try { prefer = resolvedBody("apply_card", target, version).serviceId; } catch (error) { prefer = null; }
  }

  var rows = CARD_POOL[name] || [];
  var wanted = String(source.statusFilter || "ACTIVE").toUpperCase();
  var active = [], skipped = 0, byStatus = {};
  rows.forEach(function (row) {
    var status = String(row.status || "").toUpperCase();
    byStatus[status] = (byStatus[status] || 0) + 1;
    if (status !== wanted) return;
    if (used[String(row.cardNo)]) { skipped += 1; return; }
    active.push(row);
  });

  if (!active.length) {
    throw new PortalError("no unused " + wanted + " card in '" + name + "' - " + rows.length
      + " cards: " + Object.keys(byStatus).sort().map(function (key) {
        return byStatus[key] + " " + (key || "?");
      }).join(", ") + (skipped ? " (" + skipped + " skipped as already used here)" : ""));
  }

  var matched = active.filter(function (row) {
    return String(row.serviceId || "").trim() === String(prefer || "").trim();
  });
  if (prefer && !matched.length) {
    var perService = {};
    active.forEach(function (row) {
      var key = String(row.serviceId || "?");
      perService[key] = (perService[key] || 0) + 1;
    });
    throw new PortalError("no unused " + wanted + " card for service " + prefer + " in '" + name
      + "'. Services with cards free right now: "
      + (Object.keys(perService).sort().map(function (key) {
          return key + " (" + perService[key] + ")";
        }).join(", ") || "none"));
  }

  var card = (matched.length ? matched : active)[0];
  var mapping = source.fieldMap || {};
  var fields = {};
  Object.keys(mapping).forEach(function (field) {
    fields[field] = String(card[mapping[field]] === undefined || card[mapping[field]] === null
      ? "" : card[mapping[field]]);
  });
  return {
    fields: fields,
    card: clone(card),
    project: name,
    source: {
      project: name, projectId: project.projectId,
      services: project.services.map(function (s) { return s.serviceId; }),
      totalCards: rows.length, usableCards: active.length, skippedUsed: skipped,
      statusCounts: byStatus, serviceId: card.serviceId,
      preferredService: prefer || null,
      serviceMatched: prefer ? matched.length > 0 : null,
      matchingCards: matched.length
    }
  };
}

function PortalError(message) { this.message = message; this.portal = true; }
PortalError.prototype = Object.create(Error.prototype);

/* =========================================================================
   Scripted failures. Deterministic, so a demo can be rehearsed.
   S1 and S2 are switched by the badge menu; S3-S5 are input validation and
   stay on, because turning them off would mean accepting invalid requests.
   ========================================================================= */
var CARD_IN_USE_CODES = ["003_027"];

function failuresOn() { return DB.failures !== false; }

function allowedTcIds(target, version) {
  var body = {};
  try { body = resolvedBody("user_registration", target, version); } catch (error) { body = {}; }
  return (body.tcIdList || []).map(String);
}

function userBankAccount(userId) {
  var records = historySorted();
  for (var i = 0; i < records.length; i += 1) {
    var record = records[i];
    if (featureRole(record.feature) !== "bank_account_registration") continue;
    if (!okStatus(asDict(record.response).status)) continue;
    var body = asDict(asDict(record.request).body);
    if (String(body.userId) !== String(userId)) continue;
    return { bankCode: body.bankCode || "999", bankAccount: body.bankAccount || "",
             bankName: body.bankName || "데모은행" };
  }
  return null;
}

/* Has this user's bank account been asked for before? That - not whether an
   earlier answer carried data - is what decides S2. Asking twice is exactly what
   the real flow does while the ARS registration catches up, and the condition
   has to be able to turn true, or the retry loop would never find anything.
   The in-memory half covers a send with history saving switched off. */
function inquiryAttemptedFor(userId) {
  if (runtime.inquired[String(userId)]) return true;
  var records = historySorted();
  for (var i = 0; i < records.length; i += 1) {
    var record = records[i];
    if (featureRole(record.feature) !== "bank_account_inquiry") continue;
    if (!okStatus(asDict(record.response).status)) continue;
    if (String(asDict(asDict(record.request).body).userId) !== String(userId)) continue;
    return true;
  }
  return false;
}

function envelope(code, description, extra) {
  var body = extra ? clone(extra) : {};
  body.response = { code: code, description: description };
  return body;
}

/* The one place a "WebView API answer" is invented. */
function simulate(feature, payload, body) {
  var role = featureRole(feature);
  var target = payload.target || "", version = payload.version || "";
  var next = Math.random;
  var out = { status: 200, reason: "OK", elapsedMs: 0, json: null };

  if (role === "user_registration") {
    var allowed = allowedTcIds(target, version);
    var given = (body.tcIdList || []).map(String);
    var bad = given.filter(function (id) { return allowed.length && allowed.indexOf(id) === -1; });
    if (!given.length || bad.length) {
      out.json = envelope("001_008", "Invalid terms and conditions data.");
      return out;
    }
    var asp = "";
    try { asp = aspCode(connection(target, version).aspId); } catch (error) { asp = ""; }
    out.json = envelope("000_000", "Success.", {
      userId: demoUserId(next),
      basicCardInfo: {
        par: demoPar(next), cardNo: demoCardNo(next), expiryDate: "991231",
        serviceId: (asp || "900001") + "000001000"
      }
    });
    return out;
  }

  if (role === "bank_account_registration") {
    out.json = {
      bankAccRegNo: "AR" + stamp(new Date()) + digits(next, 6),
      response: { code: "000_000", description: "Success.", detailDescription: null }
    };
    return out;
  }

  if (role === "bank_account_inquiry") {
    var account = userBankAccount(body.userId);
    /* S2: the ARS registration is not visible to the inquiry straight away. The first
       inquiry for a user answers 200 with every field null - which is exactly what the
       retry loop and the settle pause in Run All are built to survive. */
    var settled = !failuresOn() || inquiryAttemptedFor(body.userId);
    runtime.inquired[String(body.userId)] = true;
    if (!account || !settled) {
      out.json = {
        bankAccForNormalRcg: null, bankAccForAutoRcg: null, bankAccForAccTransferPay: null,
        isAutoRcgAccRegAllowed: false, isAccTransferPayRegAllowed: false,
        response: clone(SUCCESS)
      };
      return out;
    }
    out.json = {
      bankAccForNormalRcg: clone(account),
      bankAccForAutoRcg: target === "CONTOSO" ? null : clone(account),
      bankAccForAccTransferPay: null,
      isAutoRcgAccRegAllowed: target === "CONTOSO",
      isAccTransferPayRegAllowed: true,
      response: clone(SUCCESS)
    };
    return out;
  }

  if (role === "pg_info_inquiry") {
    /* S3: the real server's own validation - bankCode is exactly three characters */
    if (String(body.bankCode === undefined || body.bankCode === null ? "" : body.bankCode).length !== 3) {
      out.json = envelope("000_015",
        "The length of value does not match. bankCode (size must be between 3 and 3)");
      return out;
    }
    out.json = { normalRcg: "FIRM_BANK", autoRcg: "FIRM_BANK", response: clone(SUCCESS) };
    return out;
  }

  if (role === "apply_card") {
    out.json = envelope("000_000", "Success.", {
      cardApplyNo: "CA" + stamp(new Date()) + digits(next, 6),
      mobileCardNo: demoCardNo(next),
      mobileCardCVC: digits(next, 3),
      mobileCardPar: demoPar(next),
      mobileCardExpiryDate: "20361231"
    });
    /* reorder so the keys land in the same order the real API sends them */
    out.json = {
      cardApplyNo: out.json.cardApplyNo, mobileCardNo: out.json.mobileCardNo,
      mobileCardCVC: out.json.mobileCardCVC, mobileCardPar: out.json.mobileCardPar,
      mobileCardExpiryDate: out.json.mobileCardExpiryDate, response: out.json.response
    };
    return out;
  }

  if (role === "card_registration") {
    /* S5: a cardApplyNo that is not one of ours was never issued */
    if (!/^CA\d{20}$/.test(String(body.cardApplyNo || ""))) {
      out.json = envelope("003_029", "Card not found.");
      return out;
    }
    /* S1: the first Card Registration of this page load hits a card the portal still
       lists as ACTIVE but that is already mapped. /api/send then takes the next card
       and succeeds - the retry is reported in cardAttempts[]. */
    if (failuresOn() && !runtime.firstCardRegDone) {
      runtime.firstCardRegDone = true;
      out.json = envelope("003_027", "User is already mapped to card error.");
      return out;
    }
    out.json = { mobileCardNo: null, par: null, response: clone(SUCCESS) };
    return out;
  }

  out.json = envelope("000_000", "Success.");
  return out;
}

function responseCode(result) {
  var payload = result.json;
  if (payload && typeof payload === "object" && payload.response
      && typeof payload.response === "object") {
    return payload.response.code;
  }
  return null;
}

/* =========================================================================
   Route handlers
   ========================================================================= */
function sleep(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }

function requireSession(token) {
  if (!DB.token || token !== DB.token) {
    throw new MockError(401, "Sign in to use this.", { signedOut: true });
  }
}

function publicUser(username) {
  var account = DB.accounts[String(username || "").toLowerCase()];
  if (!account) return null;
  return { username: account.username, display: account.display || account.username,
           role: account.role || "member" };
}

function newToken() {
  var pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", out = "";
  for (var i = 0; i < 43; i += 1) out += pool.charAt(Math.floor(Math.random() * pool.length));
  return out;
}

var NAME_RE = /^[A-Za-z0-9._@-]{3,40}$/;

var HANDLERS = {
  "/api/auth/me": function (payload) {
    var user = (DB.token && payload.token === DB.token) ? publicUser(DB.tokenUser) : null;
    return { ok: true, user: user, signedIn: !!user,
             hasAccounts: Object.keys(DB.accounts).length > 0 };
  },

  "/api/auth/login": function (payload) {
    var username = String(payload.username || "").trim();
    var password = String(payload.password === undefined ? "" : payload.password);
    if (!username || !password) {
      return { ok: false, error: "That username and password do not match." };
    }
    var key = username.toLowerCase();
    if (!DB.accounts[key]) {
      /* the demo lets anyone in, and remembers them, so Records and the top bar
         show the name that was typed rather than a stranger's */
      DB.accounts[key] = { username: username, display: username, role: "member",
                           created: isoSeconds(new Date()) };
    }
    DB.token = newToken();
    DB.tokenUser = key;
    save();
    return { ok: true, user: publicUser(key), token: DB.token };
  },

  "/api/auth/signup": function (payload) {
    var username = String(payload.username || "").trim();
    var password = String(payload.password === undefined ? "" : payload.password);
    if (!NAME_RE.test(username)) {
      return { ok: false, error: "A username is 3 to 40 characters: letters, digits, . _ - or @." };
    }
    if (password.length < 8) {
      return { ok: false, error: "Use a password of at least 8 characters." };
    }
    var key = username.toLowerCase();
    if (DB.accounts[key]) return { ok: false, error: "That username is taken." };
    var first = Object.keys(DB.accounts).length === 0;
    DB.accounts[key] = {
      username: username, display: (String(payload.display || username)).trim().slice(0, 60),
      role: first ? "owner" : "member", created: isoSeconds(new Date())
    };
    DB.token = newToken();
    DB.tokenUser = key;
    save();
    return { ok: true, user: publicUser(key), token: DB.token, first: first };
  },

  "/api/auth/logout": function (payload) {
    if (payload.token && payload.token === DB.token) { DB.token = null; DB.tokenUser = null; save(); }
    return { ok: true };
  },

  "/api/bootstrap": function () { return bootstrapPayload(); },

  "/api/body": function (payload) {
    if (!payload.feature) throw new MockError(400, "KeyError: 'feature'");
    var entry = featureOf(payload.feature);
    var source = cfg().cardSource || {};
    return {
      body: resolvedBody(payload.feature, payload.target, payload.version),
      path: endpointOf(payload.target, payload.version, payload.feature),
      method: entry.method || "POST",
      randomize: entry.randomize || [],
      options: entry.options || {},
      cardSource: !!(entry.cardSource && source.enabled),
      autoFetchCard: !!(entry.cardSource && source.autoFetch)
    };
  },

  "/api/randomize": function (payload) {
    var body = payload.body || {};
    var fields = payload.fields;
    if (fields === undefined || fields === null) fields = featureOf(payload.feature).randomize || [];
    var generated = applyRandomFields(body, fields, randomSpecs(payload.feature));
    return { body: body, generated: generated };
  },

  "/api/preview": function (payload) {
    var headers = buildHeaders(payload.aspId || "", payload.accessKey || "",
      payload.timeZone || "KST", (cfg().defaults || {}).contentType || "application/json",
      parseHeaderLines(payload.extraHeaders || ""));
    var url = String(payload.baseUrl || "").replace(/\/+$/, "") + (payload.path || "");
    return { headers: headers, url: url,
             curl: toCurl(url, payload.method || "POST", headers, payload.body) };
  },

  "/api/save-body": function (payload) {
    var entry = featureOf(payload.feature);
    if (payload.scope === "default") {
      entry.body = clone(payload.body);
      save();
      return { saved: "shared default body" };
    }
    if (!entry.overrides) entry.overrides = {};
    if (!entry.overrides[payload.target]) entry.overrides[payload.target] = {};
    entry.overrides[payload.target][payload.version] = clone(payload.body);
    save();
    return { saved: "override for " + payload.target + " / " + payload.version };
  },

  "/api/save-connection": function (payload) {
    var conn = connection(payload.target, payload.version);
    ["baseUrl", "aspId", "accessKey"].forEach(function (field) {
      if (field in payload) conn[field] = payload[field];
    });
    if (payload.path !== undefined && payload.path !== null) {
      if (!conn.endpoints) conn.endpoints = {};
      conn.endpoints[payload.feature] = payload.path;
    }
    var name = String(payload.projectName || "").trim();
    if (name) {
      var source = cfg().cardSource || (cfg().cardSource = {});
      var byTarget = source.projectsByTarget || (source.projectsByTarget = {});
      if (!byTarget[payload.target]) byTarget[payload.target] = {};
      byTarget[payload.target][payload.version] = { name: name };
    }
    save();
    return { saved: "connection for " + payload.target + " / " + payload.version };
  },

  "/api/config": function () { return { raw: JSON.stringify(cfg(), null, 2) + "\n" }; },

  "/api/config/save": function (payload) {
    var parsed;
    try {
      parsed = JSON.parse(payload.raw || "");
    } catch (error) {
      throw new MockError(400, "JSONDecodeError: " + error.message);
    }
    DB.config = parsed;
    save();
    return { saved: "config.json", bootstrap: bootstrapPayload() };
  },

  "/api/config/reload": function () { return { bootstrap: bootstrapPayload() }; },

  "/api/ping": function (payload) {
    var raw = String(payload.baseUrl || "");
    if (!raw) return { ok: false, detail: "no host" };
    var withScheme = raw.indexOf("://") === -1 ? "http://" + raw : raw;
    var host = "", port = "";
    try {
      var parsed = new URL(withScheme);
      host = parsed.hostname;
      port = parsed.port || (parsed.protocol === "https:" ? "443" : "80");
    } catch (error) {
      return { ok: false, detail: "no host" };
    }
    if (!host) return { ok: false, detail: "no host" };
    return { ok: true, detail: host + ":" + port + " reachable" };
  },

  "/api/history": function () { return { rows: historyList() }; },

  "/api/records": function () {
    var rows = buildRecords();
    var users = {};
    rows.forEach(function (row) { users[String(row.userId)] = true; });
    return {
      rows: rows,
      summary: {
        users: Object.keys(users).length,
        applied: rows.filter(function (row) { return !!row.cardApplyNo; }).length,
        physical: rows.filter(function (row) { return row.cardType === "Physical / Plastic Card"; }).length,
        virtual: rows.filter(function (row) { return row.cardType === "Mobile / Virtual Card"; }).length
      }
    };
  },

  "/api/session-seed": function (payload) {
    var seed = latestSession(payload.target || "", payload.version || "");
    return { session: seed, found: Object.keys(seed).length > 0 };
  },

  "/api/portal-projects": function (payload) {
    var source = cfg().cardSource || {};
    if (!source.enabled) throw new MockError(400, "ValueError: cardSource is disabled in config.json");
    var asp = selectedAsp(payload);
    var code = aspCode(asp);
    var rows = PROJECTS.map(function (project) {
      return { projectId: project.projectId, name: project.name,
               projectStatus: project.projectStatus, aspId: project.aspId };
    }).sort(function (a, b) {
      return a.name.toLowerCase() < b.name.toLowerCase() ? -1
        : (a.name.toLowerCase() > b.name.toLowerCase() ? 1 : 0);
    });
    var filtered = !!code;
    if (code) rows = rows.filter(function (row) { return aspCode(row.aspId) === code; });
    return {
      ok: true, aspId: asp, filtered: filtered, projects: rows,
      note: filtered ? "" : "This affiliate has no ASP ID in config.json yet, so every project on "
        + "the portal account is listed. Set its aspId to narrow this down."
    };
  },

  "/api/project-lookup": function (payload) {
    var source = cfg().cardSource || {};
    if (!source.enabled) throw new MockError(400, "ValueError: cardSource is disabled in config.json");
    var name = String(payload.projectName || "").trim();
    if (!name) throw new MockError(400, "ValueError: no project name given");
    var project = projectByName(name);
    if (!project) {
      return { ok: false, projectName: name,
               error: "project '" + name + "' not found for this portal account" };
    }
    var expected = selectedAsp(payload);
    var wantedCode = aspCode(expected), foundCode = aspCode(project.aspId);
    if (wantedCode && foundCode && wantedCode !== foundCode) {
      return { ok: false, projectName: name,
        error: "'" + name + "' belongs to ASP " + project.aspId + ", but the selected affiliate is "
          + "ASP " + expected + ". Pick one of this affiliate's own projects, or switch the "
          + "affiliate first." };
    }
    var services = project.services.map(function (service) {
      return { serviceId: service.serviceId, name: service.name, status: "ACTIVE",
               productType: "PREPAID" };
    });
    var warnings = [];
    var foreign = services.filter(function (service) {
      return foundCode && aspCode(service.serviceId) !== foundCode;
    });
    if (foreign.length) {
      services = services.filter(function (service) { return foreign.indexOf(service) === -1; });
      warnings.push("Hid " + foreign.length + " card service(s) that belong to another ASP: "
        + foreign.map(function (s) { return s.serviceId; }).join(", ") + ".");
    }
    if (project.projectStatus === "DRAFT") {
      warnings.push("This project is still a DRAFT on the portal.");
    }
    return {
      ok: true, projectId: project.projectId, projectName: project.name,
      projectStatus: project.projectStatus, aspId: project.aspId,
      accessKey: project.accessKey, keyType: project.keyType,
      availableKeys: [{ keyType: "OASL", keyStatus: "ACTIVE" },
                      { keyType: "OMCS", keyStatus: "ACTIVE" }],
      services: services, warnings: warnings
    };
  },

  "/api/card-stock": function (payload) {
    var source = cfg().cardSource || {};
    if (!source.enabled) throw new MockError(400, "ValueError: cardSource is disabled in config.json");
    var name = String(payload.projectName || "").trim();
    if (!name) name = (chosenProjectFor(payload.target, payload.version) || {}).name || "";
    if (!name) return { ok: false, error: "No project to look at - load one first." };
    var project = projectByName(name);
    if (!project) {
      return { ok: false, projectName: name,
               error: "project '" + name + "' not found for this portal account" };
    }

    var wanted = String(source.statusFilter || "ACTIVE").toUpperCase();
    var numberKey = (source.fieldMap || {}).physicalCardNo || "cardNo";
    var expiryKey = (source.fieldMap || {}).physicalCardExpDate || "expiryDate";
    var used = attemptedPhysicalCards();
    var wantCards = !!payload.detail;
    var limit = Number(payload.limit || 12);

    var byService = {};
    function slot(serviceId, serviceName) {
      return { serviceId: serviceId, name: serviceName || "", total: 0, active: 0, free: 0,
               usedHere: 0, statuses: {}, freeCards: [], usedCards: [], deadCards: [] };
    }
    project.services.forEach(function (service) {
      if (!byService[service.serviceId]) byService[service.serviceId] = slot(service.serviceId, service.name);
    });

    (CARD_POOL[name] || []).forEach(function (row) {
      var key = String(row.serviceId || "");
      if (!byService[key]) byService[key] = slot(key, "(not in this project)");
      var entry = byService[key];
      var status = String(row.status || "").toUpperCase();
      var number = String(row[numberKey] || "");
      var card = { cardNo: number, expiry: String(row[expiryKey] || ""), status: status };
      entry.total += 1;
      entry.statuses[status || "?"] = (entry.statuses[status || "?"] || 0) + 1;
      if (status !== wanted) {
        if (wantCards && entry.deadCards.length < limit) entry.deadCards.push(card);
        return;
      }
      entry.active += 1;
      if (used[number]) {
        entry.usedHere += 1;
        if (wantCards && entry.usedCards.length < limit) entry.usedCards.push(card);
      } else {
        entry.free += 1;
        if (wantCards && entry.freeCards.length < limit) entry.freeCards.push(card);
      }
    });

    var services = Object.keys(byService).sort().map(function (key) { return byService[key]; });
    function total(field) {
      return services.reduce(function (sum, service) { return sum + service[field]; }, 0);
    }
    return {
      ok: true, projectName: name, projectId: project.projectId, statusFilter: wanted,
      truncated: false, services: services,
      totals: {
        services: services.length, total: total("total"), active: total("active"),
        free: total("free"), usedHere: total("usedHere"),
        dead: total("total") - total("active")
      },
      detail: wantCards, limitPerService: limit
    };
  },

  "/api/card-source": async function (payload) {
    await sleep(240 + Math.random() * 220);
    try {
      var result = pickPortalCard(payload.target || "", payload.version || "",
        payload.exclude || [], payload.projectName, payload.serviceId);
      result.ok = true;
      return result;
    } catch (error) {
      if (error instanceof MockError) throw error;
      return { ok: false, error: error.message };
    }
  },

  "/api/send": async function (payload) {
    var body = payload.body;
    var feature = payload.feature || "";
    var generated = {};
    if (payload.randomizeBeforeSend && feature) {
      generated = applyRandomFields(body, featureOf(feature).randomize || [], randomSpecs(feature));
    }

    var unresolved = findPlaceholders(body).sort();
    if (unresolved.length) {
      throw new MockError(400, "ValueError: unresolved placeholder(s) "
        + unresolved.map(function (name) { return "{{" + name + "}}"; }).join(", ")
        + " in the request body - run the earlier step that produces them for this affiliate + "
        + "webview version first");
    }

    var headers = buildHeaders(payload.aspId || "", payload.accessKey || "",
      payload.timeZone || "KST", (cfg().defaults || {}).contentType || "application/json",
      parseHeaderLines(payload.extraHeaders || ""));
    var url = String(payload.baseUrl || "").replace(/\/+$/, "") + (payload.path || "");
    var method = payload.method || "POST";

    var started = Date.now();
    await sleep(600 + Math.random() * 400);
    var result = simulate(feature, payload, body);

    /* the already-mapped-card retry, exactly as api_send does it */
    var cardAttempts = [];
    var entry = cfg().features[feature] || {};
    if (entry.cardSource) {
      var tried = [String((body || {}).physicalCardNo || "")];
      var limit = Number((cfg().cardSource || {}).maxCardAttempts || 6);
      while (cardAttempts.length < limit - 1
             && CARD_IN_USE_CODES.indexOf(responseCode(result)) !== -1) {
        cardAttempts.push({ physicalCardNo: tried[tried.length - 1], code: responseCode(result) });
        rememberUsedCard(tried[tried.length - 1], responseCode(result));
        var nxt;
        try {
          nxt = pickPortalCard(payload.target || "", payload.version || "", tried,
            payload.projectName, undefined);
        } catch (error) {
          cardAttempts.push({ error: error.message });
          break;
        }
        Object.keys(nxt.fields).forEach(function (key) { body[key] = nxt.fields[key]; });
        tried.push(String(nxt.fields.physicalCardNo || ""));
        headers["X-KM-Correlation-Id"] = buildHeaders("", "")["X-KM-Correlation-Id"];
        await sleep(650 + Math.random() * 350);
        result = simulate(feature, payload, body);
      }
    }

    var status = result.status;
    var ok = okStatus(status);
    if (cardAttempts.length && ok) rememberUsedCard((body || {}).physicalCardNo, "000_000");

    var captured = {};
    if (ok) {
      Object.keys(generated).concat(["ci", "loginId", "email", "mobileNumber"]).forEach(function (name) {
        if (typeof (body || {})[name] === "string") captured[name] = body[name];
      });
      if (result.json !== null && result.json !== undefined) {
        var found = findValues(result.json, (cfg().defaults || {}).captureKeys || []);
        Object.keys(found).forEach(function (key) { captured[key] = found[key]; });
      }
    }

    var elapsedMs = Date.now() - started;
    var now = new Date();
    var userId = (result.json || {}).userId || (body || {}).userId
      || asDict((body || {}).userInfo).userId || "";
    var responseHeaders = respHeaders(now, payload.aspId || "", userId,
      JSON.stringify(result.json || "").length);

    var historyFile = null;
    if (payload.saveHistory !== false) {
      var record = {
        timestamp: isoSeconds(now),
        feature: feature,
        target: payload.target || "",
        version: payload.version || "",
        affiliate: targetKeys().indexOf(payload.target) !== -1
          ? targetLabel(payload.target) : (payload.target || ""),
        projectName: payload.projectName || "",
        request: { url: url, method: method, headers: clone(headers), body: clone(body) },
        response: {
          status: status, reason: result.reason, headers: responseHeaders,
          body: clone(result.json), elapsedMs: elapsedMs
        },
        _file: historyName(now, feature, payload.target || "", payload.version || "")
      };
      DB.history.push(record);
      if (DB.history.length > 600) DB.history = DB.history.slice(DB.history.length - 600);
      save();
      historyFile = record._file;
    }

    return {
      ok: ok, status: status, reason: result.reason, elapsedMs: elapsedMs,
      responseHeaders: responseHeaders,
      responseBody: result.json, isJson: result.json !== null && result.json !== undefined,
      sentHeaders: headers, sentBody: body, generated: generated, captured: captured,
      curl: toCurl(url, method, headers, body), historyFile: historyFile,
      cardAttempts: cardAttempts, url: url
    };
  }
};

var PUBLIC_ROUTES = ["/api/auth/signup", "/api/auth/login", "/api/auth/logout", "/api/auth/me"];
var READ_ROUTES = ["/api/bootstrap", "/api/body", "/api/history", "/api/records",
  "/api/session-seed", "/api/config", "/api/ping", "/api/portal-projects", "/api/card-stock"];

/* =========================================================================
   Router
   ========================================================================= */
function tokenFrom(headers) {
  var value = headers["x-kona-session"];
  if (value) return String(value).trim();
  var cookie = headers.cookie || "";
  var found = "";
  cookie.split(";").forEach(function (piece) {
    var at = piece.indexOf("=");
    if (at === -1) return;
    if (piece.slice(0, at).trim() === "konaSession") found = piece.slice(at + 1).trim();
  });
  return found;
}

async function route(path, method, rawBody, headers) {
  var token = tokenFrom(headers);

  if (path.indexOf("/api/history/") === 0) {
    if (!DB.token || token !== DB.token) {
      return { status: 401, body: { error: "Sign in to use this.", signedOut: true } };
    }
    await sleep(120 + Math.random() * 180);
    var name = decodeURIComponent(path.slice("/api/history/".length));
    var record = null;
    DB.history.forEach(function (row) { if (row._file === name) record = row; });
    if (!record) return { status: 404, body: { error: "no such history record" } };
    var out = clone(record);
    delete out._file;
    return { status: 200, body: out };
  }

  var handler = HANDLERS[path];
  if (!handler) {
    /* loud, and never a silent empty answer - this is how a missed route shows itself */
    window.console.error("[KONA DEMO] No mock handler for " + method + " " + path
      + ". Add one in demo-build/mock/mock-api.js and list it in MOCK_COVERAGE.md.");
    return {
      status: 501,
      body: {
        error: "Not implemented in the demo mock: " + method + " " + path
          + ". This route is not in MOCK_COVERAGE.md - nothing was sent anywhere.",
        demoMock: true, path: path, method: method
      }
    };
  }

  if (PUBLIC_ROUTES.indexOf(path) === -1) {
    try {
      requireSession(token);
    } catch (error) {
      return { status: error.status, body: deepMerge({ error: error.message }, error.extra || {}) };
    }
  }

  var payload = {};
  if (rawBody) {
    try {
      payload = JSON.parse(rawBody);
    } catch (error) {
      return { status: 400, body: { error: "bad JSON in request: " + error.message } };
    }
  }

  if (path !== "/api/send" && path !== "/api/card-source") {
    await sleep(150 + Math.random() * 250);        /* reads: 150-400 ms */
  }

  try {
    var answer = await handler(payload);
    return { status: 200, body: answer };
  } catch (error) {
    if (error instanceof MockError) {
      return { status: error.status, body: deepMerge({ error: error.message }, error.extra || {}) };
    }
    window.console.error("[KONA DEMO] mock handler for " + path + " threw:", error);
    return { status: 500, body: { error: String((error && error.message) || error) } };
  }
}

function jsonHeaders() {
  var headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };
  headers[MOCK_HEADER] = "true";
  return headers;
}

/* ================================================================= capture */
/* Any URL whose PATHNAME starts with /api/ is ours, whatever its host. That is
   deliberate: login.js hardcodes http://127.0.0.1:8770 under file://, and
   app.js's discoverApi() probes four local ports. Matching on pathname means
   not one of those ever reaches the network. */
function apiPathOf(rawUrl) {
  var parsed;
  try {
    parsed = new URL(rawUrl, window.location.href);
  } catch (error) {
    return null;
  }
  return parsed.pathname.indexOf("/api/") === 0 ? parsed.pathname : null;
}

function lowerKeys(headers) {
  var out = {};
  if (!headers) return out;
  if (typeof window.Headers !== "undefined" && headers instanceof window.Headers) {
    headers.forEach(function (value, key) { out[String(key).toLowerCase()] = value; });
    return out;
  }
  if (Array.isArray(headers)) {
    headers.forEach(function (pair) { out[String(pair[0]).toLowerCase()] = pair[1]; });
    return out;
  }
  Object.keys(headers).forEach(function (key) { out[key.toLowerCase()] = headers[key]; });
  return out;
}

var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

window.fetch = function (input, init) {
  var options = init || {};
  var rawUrl, method, headers, bodyPromise;

  if (typeof window.Request !== "undefined" && input instanceof window.Request) {
    rawUrl = input.url;
    method = (options.method || input.method || "GET").toUpperCase();
    headers = lowerKeys(options.headers || input.headers);
    bodyPromise = options.body !== undefined && options.body !== null
      ? Promise.resolve(options.body) : input.clone().text().catch(function () { return ""; });
  } else {
    rawUrl = String(input);
    method = (options.method || "GET").toUpperCase();
    headers = lowerKeys(options.headers);
    bodyPromise = Promise.resolve(options.body === undefined || options.body === null
      ? "" : options.body);
  }

  var path = apiPathOf(rawUrl);
  if (!path) {
    if (!nativeFetch) return Promise.reject(new Error("fetch is unavailable"));
    return nativeFetch(input, init);
  }

  return bodyPromise.then(function (raw) {
    return route(path, method, typeof raw === "string" ? raw : "", headers);
  }).then(function (answer) {
    return new Response(JSON.stringify(answer.body), {
      status: answer.status,
      statusText: answer.status === 200 ? "OK" : "",
      headers: jsonHeaders()
    });
  });
};

/* ------------------------------------------------------------------ XHR */
var NativeXHR = window.XMLHttpRequest;
if (NativeXHR) {
  var DemoXHR = function () {
    this._native = new NativeXHR();
    this._mock = null;
    this._headers = {};
    this._listeners = {};
    this.readyState = 0;
    this.status = 0;
    this.statusText = "";
    this.responseText = "";
    this.response = "";
    this.responseType = "";
    this.onreadystatechange = null;
    this.onload = null;
    this.onerror = null;
    this.ontimeout = null;
    this.withCredentials = false;
  };

  DemoXHR.prototype.open = function (method, url) {
    this._method = String(method || "GET").toUpperCase();
    this._url = url;
    this._mock = apiPathOf(url);
    if (!this._mock) {
      var self = this;
      this._native.onreadystatechange = function () {
        self.readyState = self._native.readyState;
        self.status = self._native.status;
        self.statusText = self._native.statusText;
        try { self.responseText = self._native.responseText; } catch (e) { self.responseText = ""; }
        self.response = self._native.response;
        if (self.onreadystatechange) self.onreadystatechange();
        if (self.readyState === 4) self._fire("load");
      };
      return this._native.open.apply(this._native, arguments);
    }
    this.readyState = 1;
    return undefined;
  };

  DemoXHR.prototype.setRequestHeader = function (key, value) {
    if (!this._mock) return this._native.setRequestHeader(key, value);
    this._headers[String(key).toLowerCase()] = value;
    return undefined;
  };

  DemoXHR.prototype.getAllResponseHeaders = function () {
    if (!this._mock) return this._native.getAllResponseHeaders();
    var headers = jsonHeaders(), out = "";
    Object.keys(headers).forEach(function (key) { out += key + ": " + headers[key] + "\r\n"; });
    return out;
  };

  DemoXHR.prototype.getResponseHeader = function (key) {
    if (!this._mock) return this._native.getResponseHeader(key);
    var headers = jsonHeaders(), wanted = String(key).toLowerCase(), found = null;
    Object.keys(headers).forEach(function (name) {
      if (name.toLowerCase() === wanted) found = headers[name];
    });
    return found;
  };

  DemoXHR.prototype.addEventListener = function (name, fn) {
    if (!this._mock) return this._native.addEventListener(name, fn);
    if (!this._listeners[name]) this._listeners[name] = [];
    this._listeners[name].push(fn);
    return undefined;
  };

  DemoXHR.prototype.removeEventListener = function (name, fn) {
    if (!this._mock) return this._native.removeEventListener(name, fn);
    var list = this._listeners[name] || [];
    var at = list.indexOf(fn);
    if (at !== -1) list.splice(at, 1);
    return undefined;
  };

  DemoXHR.prototype._fire = function (name) {
    var self = this;
    var handler = this["on" + name];
    if (handler) handler.call(this, { type: name, target: this });
    (this._listeners[name] || []).forEach(function (fn) {
      fn.call(self, { type: name, target: self });
    });
  };

  DemoXHR.prototype.abort = function () {
    if (!this._mock) return this._native.abort();
    this._aborted = true;
    return undefined;
  };

  DemoXHR.prototype.send = function (body) {
    if (!this._mock) return this._native.send(body);
    var self = this;
    route(this._mock, this._method, typeof body === "string" ? body : "", this._headers)
      .then(function (answer) {
        if (self._aborted) return;
        self.status = answer.status;
        self.statusText = answer.status === 200 ? "OK" : "";
        self.responseText = JSON.stringify(answer.body);
        self.response = self.responseType === "json" ? answer.body : self.responseText;
        self.readyState = 4;
        if (self.onreadystatechange) self.onreadystatechange();
        self._fire("load");
        self._fire("loadend");
      });
    return undefined;
  };

  DemoXHR.UNSENT = 0; DemoXHR.OPENED = 1; DemoXHR.HEADERS_RECEIVED = 2;
  DemoXHR.LOADING = 3; DemoXHR.DONE = 4;
  window.XMLHttpRequest = DemoXHR;
}

/* EventSource and WebSocket: the console uses neither, but if an /api/ one is
   ever opened it must not leave the browser either - refuse it loudly. */
if (window.EventSource) {
  var NativeES = window.EventSource;
  window.EventSource = function (url) {
    if (apiPathOf(url)) {
      window.console.error("[KONA DEMO] EventSource to " + url + " blocked - no /api/ stream exists "
        + "in the demo. Add a handler in mock-api.js if the app has grown one.");
      throw new Error("EventSource is not available in the demo build");
    }
    return new NativeES(url);
  };
}
if (window.WebSocket) {
  var NativeWS = window.WebSocket;
  window.WebSocket = function (url, protocols) {
    if (apiPathOf(url)) {
      window.console.error("[KONA DEMO] WebSocket to " + url + " blocked - no /api/ socket exists "
        + "in the demo.");
      throw new Error("WebSocket is not available in the demo build");
    }
    return protocols === undefined ? new NativeWS(url) : new NativeWS(url, protocols);
  };
  window.WebSocket.prototype = NativeWS.prototype;
}

/* ================================================================== public */
var APP_KEYS = ["konaSessions", "konaSession", "konaUser", "konaProjects", "konaProjectsFor",
  "konaRunModules", "konaApiBase", "konaChipSeen", "konaRelayTeased", "konaRelaySpot",
  "konaRelaySpotGate"];

function clearAppKeys() {
  try {
    APP_KEYS.forEach(function (key) { window.localStorage.removeItem(key); });
  } catch (error) { /* storage blocked - nothing to clear */ }
}

function restore(nextState, reload) {
  DB = nextState;
  writeStore(DB);
  clearAppKeys();
  runtime.firstCardRegDone = false;
  runtime.inquired = {};
  if (reload !== false) {
    var base = window.location.pathname.replace(/[^/]*$/, "");
    window.location.href = base + "login.html";
  }
}

window.KonaDemo = {
  version: "1.0",
  /* back to the seeded ledger */
  reset: function (reload) { restore(seedState(), reload); },
  /* an empty console, for a live run-through */
  startEmpty: function (reload) { restore(emptyState(), reload); },
  failures: function () { return failuresOn(); },
  setFailures: function (on) {
    DB.failures = !!on;
    runtime.firstCardRegDone = false;
    runtime.inquired = {};
    save();
    return DB.failures;
  },
  state: function () {
    return { history: DB.history.length, usedCards: Object.keys(DB.usedCards).length,
             accounts: Object.keys(DB.accounts).length, failures: failuresOn(),
             storage: memoryOnly ? "memory only" : "localStorage" };
  },
  routes: function () { return Object.keys(HANDLERS).concat(["/api/history/<file>.json"]).sort(); },
  cards: function (projectName) { return (CARD_POOL[projectName] || []).length; },
  projects: function () { return PROJECTS.map(function (p) { return p.name; }); }
};

window.console.info("%c DEMO %c KONA WebView console - every /api/ call is answered in this page. "
  + "Nothing is sent anywhere. window.KonaDemo.reset() restores the seed data.",
  "background:#6D28D9;color:#fff;font-weight:700;border-radius:3px",
  "color:inherit");

})();
