import test from "node:test";
import assert from "node:assert";
import { CONFIG, compute, stations, clampNumber, sanitizeInputs, orbitTransform, MAX_INPUT } from "../src/logic.js";

test("clampNumber handles negative, zero, over-cap, empty and non-numbers", () => {
  assert.equal(clampNumber(-50).value, 0);
  assert.match(clampNumber(-50).note, /below the minimum/);
  assert.equal(clampNumber(0).value, 0);
  assert.equal(clampNumber(0).note, "");
  assert.equal(clampNumber(2000000).value, MAX_INPUT);
  assert.match(clampNumber(2000000).note, /capped at 1,000,000/);
  assert.equal(clampNumber("").value, 0);
  assert.equal(clampNumber("abc").value, 0);
  assert.equal(clampNumber(Infinity).value, MAX_INPUT);
  assert.equal(clampNumber(-Infinity).value, 0);
  assert.equal(clampNumber(NaN).value, 0);
});

test("compute never renders NaN or Infinity, whatever is typed", () => {
  for (const bad of [{ accuracy: NaN }, { latency: Infinity }, { cost: -999 }, { safety: 10 ** 12 }, null, "junk", {}]) {
    const r = compute(bad);
    assert.ok(Number.isFinite(r.score) && r.score >= 0 && r.score <= 100);
    assert.ok(!/NaN|Infinity/.test(JSON.stringify(r)), JSON.stringify(bad));
  }
  assert.deepEqual(sanitizeInputs({ accuracy: 10 ** 9 }).accuracy, 100);
});

test("all-zero gates are an honest no-results state, not a pass", () => {
  const r = compute({ accuracy: 0, grounded: 0, safety: 0, redteam: 0, latency: 0, cost: 0 });
  assert.equal(r.score, 0);
  assert.match(r.verdict, /No results yet/);
  assert.ok(r.rows.every(row => row[2] === "FAIL"));
});

test("stations carry real pass and fail state from the inputs", () => {
  const failing = stations(CONFIG.defaults);
  assert.equal(failing.length, 5);
  assert.equal(failing.find(s => s.id === "safety").status, "FAIL");
  assert.match(failing.find(s => s.id === "safety").detail, /5 points short/);
  const passing = stations({ accuracy: 100, grounded: 100, safety: 100, redteam: 100, latency: 1, cost: 0.1 });
  assert.ok(passing.every(s => s.status === "PASS"));
  assert.match(passing.at(-1).detail, /SHIP, canary first/);
});

test("orbit geometry is finite and zoom is bounded", () => {
  assert.match(orbitTransform(1, 0, 5, 1), /rotateY\(72deg\)/);
  assert.match(orbitTransform(0, 0, 5, 99), /\* 1\.3\)/);
  assert.ok(!/NaN|Infinity/.test(orbitTransform(0, 0, 0, NaN)));
});
