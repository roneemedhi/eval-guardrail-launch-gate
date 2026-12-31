import { CONFIG, compute, stations, clampNumber, clamp, fmt, MAX_INPUT } from "./logic.js";
import { createWalkthrough } from "./walkthrough.js";

const CFG = { "mode": "gates", "name": "Eval and Guardrail Launch Gate" };
const $ = s => document.querySelector(s);
let state = { ...CONFIG.defaults };
try {
  const saved = JSON.parse(localStorage.getItem(CFG.name) || "null");
  if (saved && typeof saved === "object") state = { ...state, ...saved };
} catch (e) { /* corrupted storage falls back to defaults */ }
state = compute(state).values;

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function chipClass(s) { return /PASS|ready|Control|Controlled/.test(s) ? "pass" : /FAIL|Blocker|High|DO NOT|No /.test(s) ? "fail" : "warn"; }

let walk = null;
function render() {
  const r = compute(state);
  state = r.values;
  $("#score").textContent = r.empty ? "–" : r.score;
  $("#verdict").textContent = r.verdict;
  $("#kpis").innerHTML = r.kpis.map(k => `<div class="kpi"><span class="muted">${esc(k[0])}</span><b>${esc(k[1])}</b></div>`).join("");
  $("#chart").innerHTML = r.series.map(d =>
    `<div class="queue-row"><span>${esc(d[0])}</span><b>${esc(fmt(d[1]))}</b><div class="bar" role="img" aria-label="${esc(d[0])} ${esc(fmt(d[1]))} of 100"><i data-w="${clamp(d[1], 0, 100)}"></i></div></div>`).join("");
  $("#chart").querySelectorAll(".bar i").forEach(i => { i.style.width = i.dataset.w + "%"; });
  $("#rows").innerHTML = r.rows.map(row =>
    `<tr><td>${esc(row[0])}</td><td>${esc(row[1])}</td><td><span class="chip ${chipClass(row[2])}">${esc(row[2])}</span></td><td>${esc(row[3])}</td></tr>`).join("");
  $("#recs").innerHTML = r.recs.map(x => `<li>${esc(x)}</li>`).join("");
  const stage = $("#stage");
  if (CFG.mode === "gates") {
    stage.innerHTML = r.gates.map(g =>
      `<div class="gate"><span class="chip ${g[1] >= g[2] ? "pass" : "fail"}">${g[1] >= g[2] ? "PASS" : "FAIL"}</span><h3>${esc(g[0])}</h3><div class="score">${esc(fmt(g[1]))}%</div><p class="muted">Rule: must reach ${g[2]}% before merging to launch.</p></div>`).join("");
  }
  if (CFG.mode === "register") {
    stage.innerHTML = r.empty
      ? `<p class="demo-note">No servers registered yet. Set MCP servers above zero and the permission register will fill in with real entries.</p>`
      : `<div class="table-wrap"><table class="register"><thead><tr><th>Register entry</th><th>Exposure</th><th>Class</th><th>Control rule</th></tr></thead><tbody>${r.rows.map(row => `<tr><td>${esc(row[0])}</td><td class="heat">${esc(row[1])}</td><td><span class="chip ${chipClass(row[2])}">${esc(row[2])}</span></td><td>${esc(row[3])}</td></tr>`).join("")}</tbody></table></div>`;
  }
  try { localStorage.setItem(CFG.name, JSON.stringify(state)); } catch (e) { /* private mode */ }
  if (walk) walk.refresh();
  return r;
}

function buildFields() {
  $("#fields").innerHTML = CONFIG.fields.map(f =>
    `<div class="field"><label for="f-${f.k}"><span>${esc(f.l)}</span><output id="o-${f.k}" for="f-${f.k}">${esc(fmt(state[f.k]))}</output></label>` +
    `<input id="f-${f.k}" type="${f.t}" min="${f.mn}" max="${f.mx}" step="${f.st}" value="${esc(fmt(state[f.k]))}"` +
    (f.t === "number" ? ` inputmode="decimal" aria-describedby="clamp-note"` : "") + `></div>`).join("");
  CONFIG.fields.forEach(f => {
    const input = $("#f-" + f.k);
    input.addEventListener("input", () => {
      const global = clampNumber(input.value, 0, MAX_INPUT);
      const bounded = clampNumber(global.value, f.mn, f.mx);
      state[f.k] = bounded.value;
      $("#o-" + f.k).textContent = fmt(bounded.value);
      const note = global.note || bounded.note;
      if (note) $("#clamp-note").textContent = f.l + ": " + note + " Values are always kept between 0 and 1,000,000, then inside this field's range.";
      render();
    });
    input.addEventListener("change", () => { input.value = fmt(state[f.k]); });
  });
}

function summary() {
  const r = compute(state);
  return `${CFG.name}\nScore: ${r.empty ? "not scored" : r.score}\nVerdict: ${r.verdict}\n` +
    r.rows.map(x => x.join(" | ")).join("\n") + "\nRecommendations:\n" + r.recs.map(x => "- " + x).join("\n");
}

buildFields();
walk = createWalkthrough($("#walkthrough"), () => stations(state));
render();

$("#sample").addEventListener("click", () => {
  CONFIG.fields.forEach(f => { state[f.k] = f.t === "range" ? Math.min(f.mx, f.d + 25) : f.d; });
  buildFields(); render(); $("#status").textContent = "Fictional sample loaded.";
});
$("#reset").addEventListener("click", () => {
  state = { ...CONFIG.defaults }; buildFields(); render(); $("#status").textContent = "Reset to defaults.";
});
$("#copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(summary()); $("#status").textContent = "Summary copied."; }
  catch (e) { $("#status").textContent = "Copy was blocked by the browser. Use Export report instead."; }
});
$("#export").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([summary()], { type: "text/plain" }));
  a.download = CFG.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-report.txt";
  a.click(); URL.revokeObjectURL(a.href); $("#status").textContent = "Report downloaded.";
});

// Theme toggle: theme.js already applied the stored or system choice before
// first paint. The toggle stores the new choice for the next visit.
function syncThemeButton() {
  const dark = document.documentElement.dataset.theme === "dark";
  $("#theme").textContent = dark ? "Light theme" : "Dark theme";
  $("#theme").setAttribute("aria-pressed", String(dark));
}
syncThemeButton();
$("#theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  try { localStorage.setItem("batch3-theme", next); } catch (e) { /* private mode */ }
  syncThemeButton();
  $("#status").textContent = next === "dark" ? "Dark theme on." : "Light theme on.";
});

window.addEventListener("offline", () => { $("#offline").hidden = false; });
window.addEventListener("online", () => { $("#offline").hidden = true; });

// Live clamp illustration: zero, negative and over-cap entries, explained.
function showClamp(raw) {
  const r = clampNumber(raw, 0, MAX_INPUT);
  $("#edge-result").textContent = "You entered " + (raw === "" ? "nothing" : raw) +
    ". The app uses " + r.value.toLocaleString("en-GB") + "." + (r.note ? " " + r.note : " No change was needed.");
}
$("#edge-input").addEventListener("input", e => showClamp(e.target.value));
document.querySelectorAll("[data-edge]").forEach(b => b.addEventListener("click", () => {
  $("#edge-input").value = b.dataset.edge;
  showClamp(b.dataset.edge);
}));
showClamp("2000000");

$("#chips").innerHTML = CONFIG.chips.map(c => `<button type="button" class="chip" data-chip="${esc(c)}">${esc(c)}</button>`).join("");
document.querySelectorAll("[data-chip]").forEach(b => b.addEventListener("click", () => {
  $("#atlas-search").value = b.dataset.chip; atlasPage = 0; renderAtlas();
  document.querySelector("#atlas").scrollIntoView();
}));

let TERMS = [], CATEGORIES = [], atlasPage = 0;
const PAGE = 24;
async function loadAtlas() {
  try {
    const m = await import("./concepts.js");
    TERMS = m.TERMS || []; CATEGORIES = m.CATEGORIES || [];
  } catch (e) { TERMS = CONFIG.chips.map(c => [c, 0]); CATEGORIES = ["Concepts"]; }
  $("#atlas-cat").innerHTML = `<option value="">All categories</option>` +
    CATEGORIES.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join("");
  renderAtlas();
}
function renderAtlas() {
  const q = ($("#atlas-search").value || "").toLowerCase(), cat = $("#atlas-cat").value;
  const hits = TERMS.filter(t => (!q || t[0].toLowerCase().includes(q)) && (cat === "" || String(t[1]) === cat));
  const pages = Math.max(1, Math.ceil(hits.length / PAGE));
  atlasPage = clamp(atlasPage, 0, pages - 1);
  const slice = hits.slice(atlasPage * PAGE, atlasPage * PAGE + PAGE);
  $("#atlas-count").textContent = hits.length
    ? `${hits.length} terms · page ${atlasPage + 1} of ${pages}`
    : "No terms match. Clear the search to see the full Atlas.";
  $("#terms").innerHTML = slice.length
    ? slice.map(t => `<div class="term"><b>${esc(t[0])}</b><br><span class="muted">${esc(CATEGORIES[t[1]] || "Concept")}</span></div>`).join("")
    : `<p class="demo-note">Nothing to show for that search. Try a shorter word, or clear the search box.</p>`;
  $("#prev").disabled = atlasPage <= 0;
  $("#next").disabled = atlasPage >= pages - 1;
}
$("#atlas-search").addEventListener("input", () => { atlasPage = 0; renderAtlas(); });
$("#atlas-cat").addEventListener("change", () => { atlasPage = 0; renderAtlas(); });
$("#prev").addEventListener("click", () => { atlasPage--; renderAtlas(); });
$("#next").addEventListener("click", () => { atlasPage++; renderAtlas(); });
loadAtlas();
