/* ============================================================================
   The demo badge: says what this is, and holds the three controls a demo needs.
   It mounts into the console's own top bar where there is one, and floats on
   the sign-in page where there is not. Nothing here touches application code -
   it only adds elements of its own.
   ========================================================================== */
(function () {
"use strict";

var TITLE = "Demo build — reset, failure scenarios, and what this is.";

function el(tag, className, html) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

function demo() { return window.KonaDemo || null; }

function confirmThen(message, run) {
  if (window.confirm(message)) run();
}

function buildMenu(badge) {
  var menu = el("div", "demobadge__menu");

  function item(label, state, onClick) {
    var button = el("button", "demobadge__item");
    button.type = "button";
    button.appendChild(el("span", null, label));
    if (state !== null) {
      var chip = el("span", "demobadge__state" + (state.on ? " is-on" : ""), state.text);
      button.appendChild(chip);
    }
    button.onclick = onClick;
    menu.appendChild(button);
    return button;
  }

  item("Reset demo data", null, function () {
    confirmThen("Restore the seeded demo data?\n\nEvery user, run and card consumed in this "
      + "session is discarded and the console goes back to how it shipped.", function () {
      demo().reset();
    });
  });

  item("Start empty", null, function () {
    confirmThen("Start with an empty console?\n\nNo users, no history, no records - every card "
      + "back in stock. Good for a live run-through.", function () {
      demo().startEmpty();
    });
  });

  var on = demo() ? demo().failures() : true;
  var failureButton = item("Failure scenarios", { on: on, text: on ? "ON" : "OFF" }, function () {
    var now = demo().setFailures(!demo().failures());
    var chip = failureButton.querySelector(".demobadge__state");
    chip.textContent = now ? "ON" : "OFF";
    chip.classList.toggle("is-on", now);
  });

  menu.appendChild(el("div", "demobadge__sep"));

  item("About this demo", null, function () {
    window.alert("KONA WebView API Console — demo build\n\n"
      + "A static copy of the console with an in-browser mock layer. Every /api/ call is answered "
      + "inside this page from synthetic data; no request leaves the browser and no real system "
      + "is reachable from here.\n\n"
      + "Affiliates, projects, ASP ids, access keys, card numbers, users and history are all "
      + "invented. Card numbers open 9999 and deliberately fail the Luhn check, so none of them "
      + "can be mistaken for a real PAN.\n\n"
      + "Sign in with any username and password, or with demo / demo.\n\n"
      + "Failure scenarios ON reproduces two things the real API does: the first Card "
      + "Registration meets an already-mapped card and recovers on the next one (003_027), and "
      + "the first Bank Account Inquiry after an ARS registration comes back empty and fills in "
      + "on the retry.\n\n"
      + "From the console: window.KonaDemo.reset()");
  });

  menu.appendChild(el("div", "demobadge__note",
    "Mock layer active. Try <code>window.KonaDemo.state()</code> in the console."));

  badge.appendChild(menu);
  return menu;
}

function mount() {
  if (document.querySelector(".demobadge")) return;

  var bar = document.querySelector(".topbar");
  var badge = el("div", "demobadge" + (bar ? "" : " demobadge--float"));

  var pill = el("button", "demobadge__pill");
  pill.type = "button";
  pill.title = TITLE;
  pill.setAttribute("aria-haspopup", "true");
  pill.setAttribute("aria-expanded", "false");
  pill.appendChild(el("span", "demobadge__dot"));
  pill.appendChild(el("span", "demobadge__tag", "Demo"));
  badge.appendChild(pill);

  var menu = buildMenu(badge);

  pill.onclick = function (event) {
    event.stopPropagation();
    var open = menu.classList.toggle("is-on");
    pill.setAttribute("aria-expanded", open ? "true" : "false");
  };
  document.addEventListener("click", function (event) {
    if (!badge.contains(event.target)) {
      menu.classList.remove("is-on");
      pill.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") menu.classList.remove("is-on");
  });

  if (bar) {
    var anchor = bar.querySelector(".theme-toggle");
    if (anchor) bar.insertBefore(badge, anchor); else bar.appendChild(badge);
  } else {
    document.body.appendChild(badge);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount);
} else {
  mount();
}

})();
