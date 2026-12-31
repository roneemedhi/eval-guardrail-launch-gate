// Pre-paint theme: stored choice wins, then the operating system preference.
// Loaded as a plain external script in <head> so there is no flash of the
// wrong theme, and no inline script is needed under the factory CSP.
(function () {
  var key = "batch3-theme";
  var stored = null;
  try { stored = window.localStorage.getItem(key); } catch (e) { stored = null; }
  var theme = stored === "dark" || stored === "light"
    ? stored
    : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();
