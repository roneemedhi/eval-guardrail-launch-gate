import { orbitTransform, clamp } from "./logic.js";

// 3D orbit walkthrough. Stations are real buttons on a rotating ring, with
// an always-visible text list underneath as the accessible fallback. Flat
// mode is the default for reduced-motion and low-power devices, and anyone
// can switch to it. No animation runs unless the guided tour is started.
export function prefersFlat() {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
    if (navigator.connection && navigator.connection.saveData) return true;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return true;
  } catch (e) { /* fall through to the 3D view */ }
  return false;
}

export function createWalkthrough(root, getStations) {
  const ring = root.querySelector("#orbit-ring");
  const list = root.querySelector("#station-list");
  const detail = root.querySelector("#station-detail");
  const status = root.querySelector("#walk-status");
  let active = 0, zoom = 1, flat = prefersFlat(), tourTimer = null, stations = [];

  function chipClass(s) { return s === "PASS" ? "pass" : s === "FAIL" ? "fail" : "warn"; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function render() {
    stations = getStations();
    if (!stations.length) stations = [{ id: "none", name: "Nothing here yet", status: "WARN", metric: "0 items", detail: "Add data above and the stations will appear." }];
    active = clamp(active, 0, stations.length - 1);
    root.classList.toggle("flat", flat);
    ring.innerHTML = stations.map((s, i) =>
      '<button type="button" class="station' + (i === active ? " active" : "") + '" data-station="' + i + '"' +
      ' aria-label="Station ' + (i + 1) + " of " + stations.length + ": " + esc(s.name) + ", " + esc(s.status) + '">' +
      '<span class="chip ' + chipClass(s.status) + '">' + esc(s.status) + "</span>" +
      "<strong>" + esc(s.name) + "</strong><span>" + esc(s.metric) + "</span></button>").join("");
    ring.querySelectorAll("[data-station]").forEach((el, i) => {
      const rawAngle = stations.length ? ((i - active) * 360 / stations.length) % 360 : 0;
      const angle = rawAngle > 180 ? rawAngle - 360 : rawAngle < -180 ? rawAngle + 360 : rawAngle;
      el.classList.toggle("away", !flat && Math.abs(angle) > 95);
      el.setAttribute("aria-hidden", String(!flat && Math.abs(angle) > 95));
      el.tabIndex = (!flat && Math.abs(angle) > 95) ? -1 : 0;
      el.style.transform = flat ? "" : "translate(-50%,-50%) " + orbitTransform(i, active, stations.length, zoom);
      el.addEventListener("click", () => { stopTour(); active = i; render(); });
    });
    list.innerHTML = stations.map((s, i) =>
      '<li><button type="button" class="station-link' + (i === active ? " active" : "") + '" data-list="' + i + '"' +
      (i === active ? ' aria-current="true"' : "") + ">" +
      '<span class="chip ' + chipClass(s.status) + '">' + esc(s.status) + "</span> " +
      "<strong>" + esc(s.name) + "</strong> · " + esc(s.metric) + "</button></li>").join("");
    list.querySelectorAll("[data-list]").forEach(el =>
      el.addEventListener("click", () => { stopTour(); active = Number(el.dataset.list); render(); }));
    const s = stations[active];
    detail.innerHTML = "<h3>" + esc(s.name) + ' <span class="chip ' + chipClass(s.status) + '">' + esc(s.status) + "</span></h3>" +
      '<p class="station-metric">' + esc(s.metric) + "</p><p>" + esc(s.detail) + "</p>";
    status.textContent = "Station " + (active + 1) + " of " + stations.length + ": " + s.name + ", " + s.status + "." +
      (flat ? " Flat list view." : " Orbit view, zoom " + Math.round(zoom * 100) + "%.");
    root.querySelector("#walk-flat").textContent = flat ? "Show 3D orbit" : "Show flat list";
    root.querySelector("#walk-flat").setAttribute("aria-pressed", String(flat));
  }

  function step(d) { active = (active + d + stations.length) % stations.length; render(); }
  function stopTour() {
    if (tourTimer) { clearInterval(tourTimer); tourTimer = null; }
    const b = root.querySelector("#walk-tour");
    b.textContent = "Guided tour"; b.setAttribute("aria-pressed", "false");
  }

  root.querySelector("#walk-prev").addEventListener("click", () => { stopTour(); step(-1); });
  root.querySelector("#walk-next").addEventListener("click", () => { stopTour(); step(1); });
  root.querySelector("#walk-zoom-in").addEventListener("click", () => { zoom = clamp(zoom + 0.15, 0.7, 1.3); render(); });
  root.querySelector("#walk-zoom-out").addEventListener("click", () => { zoom = clamp(zoom - 0.15, 0.7, 1.3); render(); });
  root.querySelector("#walk-reset").addEventListener("click", () => { stopTour(); active = 0; zoom = 1; render(); });
  root.querySelector("#walk-flat").addEventListener("click", () => { stopTour(); flat = !flat; render(); });
  root.querySelector("#walk-tour").addEventListener("click", (e) => {
    if (tourTimer) { stopTour(); status.textContent = "Guided tour stopped. " + status.textContent; return; }
    e.currentTarget.textContent = "Stop tour";
    e.currentTarget.setAttribute("aria-pressed", "true");
    tourTimer = setInterval(() => step(1), 2600);
    step(1);
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { stopTour(); step(1); }
    if (e.key === "ArrowLeft") { stopTour(); step(-1); }
  });

  render();
  return { refresh: render, stopTour };
}
