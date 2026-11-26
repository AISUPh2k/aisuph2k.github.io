(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");


  /* ---------- colour themes ---------- */
  var THEMES = ["warm", "night", "sage", "sea"];
  var THEME_KEY = "rb-theme";
  function currentTheme() { return root.getAttribute("data-theme") || "warm"; }
  function syncThemeUI() {
    var th = currentTheme();
    document.querySelectorAll("[data-set-theme]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-theme") === th ? "true" : "false");
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--meta-theme").trim() || "#FBF6EE");
  }
  function applyTheme(th) {
    if (THEMES.indexOf(th) === -1) th = "warm";
    root.classList.add("theme-anim");
    if (th === "warm") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", th);
    try { window.localStorage.setItem(THEME_KEY, th); } catch (e) { /* storage unavailable */ }
    syncThemeUI();
    window.setTimeout(function () { root.classList.remove("theme-anim"); }, 350);
  }
  var themeToggle = document.querySelector(".theme-toggle");
  var themeDialog = document.getElementById("theme-dialog");
  function openThemeDialog() {
    if (!themeDialog) return;
    if (typeof themeDialog.showModal === "function") themeDialog.showModal(); else themeDialog.setAttribute("open", "");
    var sel = themeDialog.querySelector('[aria-pressed="true"]'); if (sel) sel.focus();
  }
  function closeThemeDialog() {
    if (!themeDialog || !themeDialog.open) return;
    if (typeof themeDialog.close === "function") themeDialog.close(); else themeDialog.removeAttribute("open");
    if (themeToggle) themeToggle.focus();
  }
  if (themeToggle) themeToggle.addEventListener("click", openThemeDialog);
  document.addEventListener("click", function (event) {
    var b = event.target.closest("[data-set-theme]");
    if (b) { applyTheme(b.getAttribute("data-set-theme")); return; }
    if (event.target.closest("[data-close-theme]")) { closeThemeDialog(); return; }
    if (themeDialog && event.target === themeDialog) { /* backdrop = click outside the box */
      var r = themeDialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeThemeDialog();
    }
  });
  if (themeDialog) themeDialog.addEventListener("close", function () { if (themeToggle) themeToggle.focus(); });
  syncThemeUI();

  var DICT = window.I18N || {};
  var LANGS = ["ru", "en"];
  var STORAGE_KEY = "rb-lang";
  var memoryLang = null; // fallback when localStorage is blocked
  var currentLang = "ru";

  function readStored() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return memoryLang;
    }
  }
  function store(lang) {
    memoryLang = lang;
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage unavailable */ }
  }

  function t(key, lang) {
    var table = DICT[lang || currentLang] || {};
    if (Object.prototype.hasOwnProperty.call(table, key)) return table[key];
    var fallback = DICT.ru || {};
    return Object.prototype.hasOwnProperty.call(fallback, key) ? fallback[key] : null;
  }

  /* ---------------- i18n ---------------- */
  function applyLang(lang) {
    if (LANGS.indexOf(lang) === -1) lang = "ru";
    currentLang = lang;
    root.setAttribute("lang", lang);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var val = t(el.getAttribute("data-i18n"));
      if (val !== null) el.textContent = val;
    });

    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var parts = pair.split(":");
        if (parts.length !== 2) return;
        var attr = parts[0].trim();
        var val = t(parts[1].trim());
        if (attr && val !== null) el.setAttribute(attr, val);
      });
    });

    var titleKey = document.body.getAttribute("data-title");
    if (titleKey) {
      var title = t(titleKey);
      if (title) document.title = title;
    }
    var desc = document.querySelector('meta[name="description"]');
    var descVal = t("meta.desc");
    if (desc && descVal) desc.setAttribute("content", descVal);

    document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-set-lang") === lang ? "true" : "false");
    });

    syncNavToggleLabel();
  }

  document.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-set-lang]");
    if (!btn) return;
    var lang = btn.getAttribute("data-set-lang");
    if (lang === currentLang) return;
    store(lang);
    applyLang(lang);
  });

  /* ---------------- mobile navigation ---------------- */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  function isOpen() { return header && header.getAttribute("data-open") === "true"; }

  function syncNavToggleLabel() {
    if (!toggle) return;
    var label = toggle.querySelector(".nav-toggle-label");
    var text = t(isOpen() ? "nav.close" : "nav.menu");
    if (label && text) label.textContent = text;
  }

  function setOpen(open, returnFocus) {
    if (!header || !toggle) return;
    header.setAttribute("data-open", open ? "true" : "false");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    syncNavToggleLabel();
    if (open && nav) {
      var first = nav.querySelector("a");
      if (first) first.focus();
    } else if (returnFocus) {
      toggle.focus();
    }
  }

  if (toggle) {
    toggle.addEventListener("click", function () { setOpen(!isOpen(), false); });
  }
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isOpen()) setOpen(false, true);
  });
  if (nav) {
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a") && isOpen()) setOpen(false, false);
    });
  }
  var desktop = window.matchMedia("(min-width: 768px)");
  var onBreakpoint = function (mq) { if (mq.matches && isOpen()) setOpen(false, false); };
  if (desktop.addEventListener) desktop.addEventListener("change", onBreakpoint);
  else if (desktop.addListener) desktop.addListener(onBreakpoint);

  /* ---------------- copy email ---------------- */
  document.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-copy]");
    if (!btn) return;
    var value = btn.getAttribute("data-copy");
    var status = document.getElementById(btn.getAttribute("aria-describedby") || "");

    function done(ok) {
      var text = t(ok ? "contact.copied" : "contact.copyFail");
      if (status && text) status.textContent = text;
      if (ok) {
        var label = btn.querySelector("[data-i18n]");
        if (label) label.textContent = t("contact.copied");
        btn.setAttribute("data-state", "done");
        window.setTimeout(function () {
          btn.removeAttribute("data-state");
          if (label) label.textContent = t("contact.copy");
          if (status) status.textContent = "";
        }, 2200);
      }
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () { done(true); }, function () { done(false); });
    } else {
      done(false);
    }
  });

  /* ---------------- reveal on scroll ---------------- */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealEls = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- init ---------------- */
  applyLang(readStored() || "ru");
})();
