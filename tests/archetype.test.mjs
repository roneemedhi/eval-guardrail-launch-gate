import test from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("current redesign stage is wired", () => {
  const html = read("index.html");
  assert.ok(html.includes('href="src/redesign.css"'), "redesign stylesheet linked");
  assert.ok(html.includes('src="src/redesign.js"'), "redesign script linked");
  assert.ok(html.includes('id="stage"') && html.includes('class="gates"'), "gate stage host");
  assert.ok(html.includes('class="stepper"'), "stepper present");
  assert.ok(html.includes('class="skip-link" href="#main"'), "skip-link to main");
  assert.ok(html.includes('<main class="wrap" id="main"'), "main landmark target");
  const js = read("src/redesign.js");
  assert.ok(js.includes('"mode": "gates"'), "gates mode for this app");
  assert.ok(js.includes('$("#stage")'), "stage rendered by redesign script");
  const css = read("src/redesign.css");
  assert.ok(css.includes(".gates{") && css.includes(".skip-link:focus"), "gate and skip-link styles");
  assert.ok(read("health.json").includes('"2.0.0"'), "health version");
});
