import test from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("no inline scripts, handlers or style attributes (factory CSP)", () => {
  const html = read("index.html");
  assert.ok(!/<script(?![^>]*\bsrc=)/.test(html), "every script tag must load an external file");
  assert.ok(!/\son[a-z]+\s*=/i.test(html), "no inline event handlers");
  assert.ok(!/\sstyle\s*=/i.test(html), "no inline style attributes");
  assert.ok(!/javascript:/i.test(html), "no javascript: URLs");
});

test("theme.js is external and pre-paint, before the stylesheet", () => {
  const html = read("index.html");
  const themeAt = html.indexOf('<script src="src/theme.js"></script>');
  const cssAt = html.indexOf('href="src/redesign.css"');
  assert.ok(themeAt > -1 && cssAt > -1 && themeAt < cssAt, "theme script runs before CSS paints");
  const theme = read("src/theme.js");
  assert.ok(theme.includes("prefers-color-scheme"), "system preference honoured");
  assert.ok(theme.includes("localStorage"), "stored choice honoured first");
  assert.ok(theme.includes("dataset.theme"), "theme applied to <html> pre-paint");
});

test("headers keep script-src self plus auth only, no unsafe-inline", () => {
  const h = read("_headers");
  const csp = h.split("\n").find(l => l.includes("Content-Security-Policy:"));
  assert.ok(csp.includes("script-src 'self' https://auth.productbyronee.me"));
  assert.ok(!/script-src[^;]*unsafe-inline/.test(csp));
});

test("shipped scripts contain no eval or inline-handler wiring", () => {
  for (const p of ["src/redesign.js", "src/walkthrough.js", "src/theme.js", "src/logic.js"]) {
    const js = read(p);
    assert.ok(!/\beval\s*\(/.test(js), p + " must not use eval");
    assert.ok(!/\.onclick\s*=/.test(js), p + " uses addEventListener");
  }
});

test("footer preserved exactly and demo data labelled fictional", () => {
  const html = read("index.html");
  assert.ok(html.includes("© Ronee Medhi · "));
  assert.ok(html.includes(">productbyronee.me</a> · "));
  assert.ok(html.includes(">LinkedIn</a>"));
  assert.ok(/fictional sample data/i.test(html), "sample data labelled fictional");
});
