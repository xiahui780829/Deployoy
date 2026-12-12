(function () {
  "use strict";
  var KEY = "deployly_theme";
  var root = document.documentElement;

  var SUN =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4' +
    'M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path>' +
    "</svg>";
  var MOON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8z"></path>' +
    "</svg>";

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function get() {
    var s = saved();
    return s === "dark" || s === "light" ? s : "light";
  }
  function label(theme) {
    var i18n = window.DeploylyI18n;
    if (theme === "light") return i18n ? i18n.t("themeToDark") : "切换到深色背景";
    return i18n ? i18n.t("themeToLight") : "切换到浅色背景";
  }
  function syncButtons() {
    var theme = get();
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      // 浅色时显示月亮（点击变暗），深色时显示太阳（点击变亮）
      btn.innerHTML = theme === "light" ? MOON : SUN;
      var text = label(theme);
      btn.title = text;
      btn.setAttribute("aria-label", text);
    });
  }
  function set(next) {
    try { localStorage.setItem(KEY, next); } catch (e) {}
    root.setAttribute("data-theme", next);
    syncButtons();
    document.dispatchEvent(new CustomEvent("deployly:themechange", { detail: next }));
  }
  function toggle() {
    set(get() === "light" ? "dark" : "light");
  }

  // 在 head 阶段尽早应用，避免深色页面先闪一下
  root.setAttribute("data-theme", get());

  document.addEventListener("DOMContentLoaded", function () {
    syncButtons();
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggle();
      });
    });
    document.addEventListener("deployly:langchange", syncButtons);
  });

  window.DeploylyTheme = { get: get, set: set, toggle: toggle };
})();
