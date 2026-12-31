import test from "node:test";
import assert from "node:assert";
import { CONFIG, compute, clampNumber, sanitizeInputs, MAX_INPUT } from "../src/logic.js";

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


