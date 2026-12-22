import test from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("unique archetype stage is wired", () => {
  const html = read("index.html");
  assert.ok(html.includes('class="arch-runway"'), "archetype body class");
  assert.ok(html.includes('id="stage-body"'), "stage host");
  assert.ok(html.includes("src/archetype.css") && html.includes("src/archetype.js"), "archetype assets");
  assert.ok(read("src/app.js").includes("app:result"), "result event dispatched");
  assert.ok(read("src/archetype.js").includes('"eval-guardrail-launch-gate"'), "renderer for this app");
  assert.ok(read("src/archetype.css").includes("v2 design system: eval-guardrail-launch-gate"), "v2 bespoke design system");
  assert.ok(html.includes("v2-eval-guardrail-launch-gate"), "v2 body class");
  assert.ok(html.includes("v2-banner"), "v2 banner");
  assert.ok(read("health.json").includes('"2.0.0"'), "health version");
});
