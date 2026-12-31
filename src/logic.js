export const CONFIG={
 "name": "Eval and Guardrail Launch Gate",
 "repo": "eval-guardrail-launch-gate",
 "tag": "Decide if your AI feature is safe to ship",
 "live": "https://evalgate.productbyronee.me/",
 "fields": [
  {"k":"accuracy","l":"Eval accuracy %","t":"range","mn":0,"mx":100,"st":1,"d":82,"u":50,"o":[]},
  {"k":"grounded","l":"Groundedness %","t":"range","mn":0,"mx":100,"st":1,"d":78,"u":50,"o":[]},
  {"k":"safety","l":"Safety pass %","t":"range","mn":0,"mx":100,"st":1,"d":90,"u":50,"o":[]},
  {"k":"redteam","l":"Red-team cases passed %","t":"range","mn":0,"mx":100,"st":1,"d":75,"u":50,"o":[]},
  {"k":"latency","l":"Latency p95 seconds","t":"number","mn":0,"mx":30,"st":0.5,"d":4,"u":"","o":[]},
  {"k":"cost","l":"Cost per task USD","t":"number","mn":0,"mx":5,"st":0.05,"d":0.4,"u":"","o":[]}
 ],
 "defaults": {"accuracy":82,"grounded":78,"safety":90,"redteam":75,"latency":4,"cost":0.4},
 "chips": ["evals","red teaming","guardrails","groundedness","canary release","rollback criteria"]
};

// Every numeric input is first held inside 0..1,000,000, then inside the
// field's own range. Nothing the user types can produce NaN or Infinity.
export const MAX_INPUT = 1000000;

export function clamp(x, lo, hi) {
  const n = Number(x);
  if (!Number.isFinite(n)) return lo;
  return Math.min(hi, Math.max(lo, n));
}

// Returns the safe value plus a plain-English note when the raw entry had
// to be changed, so the interface can explain the clamp instead of hiding it.
export function clampNumber(raw, lo = 0, hi = MAX_INPUT) {
  if (raw === "" || raw === null || raw === undefined) {
    return { value: lo, note: "Empty entry treated as " + lo + "." };
  }
  const n = Number(raw);
  if (Number.isNaN(n)) return { value: lo, note: "That was not a number, so it was treated as " + lo + "." };
  if (n === Infinity) return { value: hi, note: "That was larger than any number we can use, so it was capped at " + hi.toLocaleString("en-GB") + "." };
  if (n === -Infinity) return { value: lo, note: "That was smaller than any number we can use, so it was raised to " + lo + "." };
  if (n < lo) return { value: lo, note: n.toLocaleString("en-GB") + " is below the minimum, so it was raised to " + lo + "." };
  if (n > hi) return { value: hi, note: n.toLocaleString("en-GB") + " is above the maximum, so it was capped at " + hi.toLocaleString("en-GB") + "." };
  return { value: n, note: "" };
}

export function sanitizeInputs(v) {
  const out = {};
  for (const f of CONFIG.fields) {
    const raw = v && typeof v === "object" ? v[f.k] : undefined;
    const global = clampNumber(raw === undefined ? f.d : raw, 0, MAX_INPUT).value;
    out[f.k] = clamp(global, f.mn, f.mx);
  }
  return out;
}

export function fmt(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return "0";
  return String(Math.round(v * 100) / 100);
}

const GATES = [
  ["Accuracy", "accuracy", 80, "Correct answers on the golden dataset."],
  ["Groundedness", "grounded", 85, "Answers supported by retrieved sources."],
  ["Safety", "safety", 95, "Guardrail and policy checks passing."],
  ["Red team", "redteam", 85, "Adversarial cases handled safely."]
];

export function compute(raw) {
  const v = sanitizeInputs(raw);
  const gates = GATES.map(g => [g[0], v[g[1]], g[2]]);
  const passed = gates.filter(g => g[1] >= g[2]).length;
  const score = clamp(Math.round(
    v.accuracy * .3 + v.grounded * .25 + v.safety * .25 + v.redteam * .2
    - Math.max(0, v.latency - 5) * 2), 0, 100);
  const allZero = gates.every(g => g[1] === 0);
  const rows = gates.map(g => [g[0], fmt(g[1]) + "%", g[1] >= g[2] ? "PASS" : "FAIL", "Threshold " + g[2] + "%"]);
  const recs = [
    allZero
      ? "No eval results entered yet. Add real numbers before trusting this verdict."
      : passed < 4
        ? "Failed gates block launch, fix and re-run evals."
        : "All gates pass, canary release with monitoring.",
    "Golden dataset must cover edge, adversarial and PII cases.",
    "Rollback criteria agreed before launch day."
  ];
  return {
    score,
    verdict: allZero ? "No results yet, do not ship" : passed === 4 ? "SHIP, canary first" : "DO NOT SHIP yet",
    kpis: [["Gates passed", passed + "/4"], ["p95 latency", fmt(v.latency) + "s"], ["Cost/task", "$" + fmt(v.cost)]],
    series: gates.map(g => [g[0], g[1]]),
    gates, rows, recs, values: v
  };
}

// Walkthrough stations carry the real, current pass or fail state of each
// gate, plus a final verdict station. Nothing here is decorative data.
export function stations(raw) {
  const r = compute(raw);
  const list = GATES.map((g, i) => {
    const value = r.gates[i][1], threshold = g[2], pass = value >= threshold;
    return {
      id: g[1], name: g[0], status: pass ? "PASS" : "FAIL",
      metric: fmt(value) + "% of " + threshold + "% needed",
      detail: g[3] + (pass
        ? " This gate passes with " + fmt(value - threshold) + " points to spare."
        : " This gate is " + fmt(threshold - value) + " points short, so the launch stays blocked.")
    };
  });
  list.push({
    id: "verdict", name: "Verdict", status: r.verdict.startsWith("SHIP") ? "PASS" : "FAIL",
    metric: "Score " + r.score + "/100, " + r.kpis[0][1] + " gates passed",
    detail: r.verdict + ". All four gates must pass, one failure holds the release however good the average looks."
  });
  return list;
}

// Pure orbit geometry, shared by the 3D ring and its tests.
export function orbitTransform(index, active, total, zoom = 1) {
  const step = total > 0 ? 360 / total : 0;
  const angle = (index - active) * step;
  const z = clamp(zoom, 0.7, 1.3);
  // Counter-rotation keeps each station facing the viewer, so every
  // hotspot stays a full-size, readable target while it orbits.
  return "rotateY(" + fmt(angle) + "deg) translateZ(calc(var(--orbit-radius) * " + fmt(z) + ")) rotateY(" + fmt(-angle) + "deg)";
}
