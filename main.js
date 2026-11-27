// Tower — 3D building of AI-run companies.
// Rendering: Three.js. Everything the companies "work" on comes from a real
// Pollinations model call billed to the connected visitor (api.js).

import * as THREE from "three";
import { FLOORS } from "./data.js";
import { runTask } from "./api.js";
import { isConnected, liveBalance, onByopChange } from "./byop.js";
import {
  getState, subscribe, visit, recordRun, earn, queueDecision,
  resolveDecision, advanceDay, applyForOffice,
} from "./state.js";

const $ = (id) => document.getElementById(id);
const canvas = $("scene");
const FLOOR_H = 2.35;

// ---------- 3D scene ----------
let selectedId = null;
let focusFloor = () => {};
let webglOk = true;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
} catch {
  webglOk = false;
}

if (webglOk) {
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0e14);
scene.fog = new THREE.Fog(0x0b0e14, 34, 96);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 220);
camera.position.set(17, 12, 24);

scene.add(new THREE.AmbientLight(0x8899bb, 0.85));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(14, 22, 12);
scene.add(sun);
const violet = new THREE.PointLight(0x9a7bff, 90, 80);
violet.position.set(-12, 18, -10);
scene.add(violet);

const ground = new THREE.Mesh(
  new THREE.CylinderGeometry(17, 17, 0.5, 64),
  new THREE.MeshStandardMaterial({ color: 0x141a26, roughness: 0.9 }),
);
ground.position.y = -0.35;
scene.add(ground);

const tower = new THREE.Group();
scene.add(tower);
const bodies = [];
const glows = [];

FLOORS.forEach((data, i) => {
  const group = new THREE.Group();
  group.position.y = i * FLOOR_H;
  const color = new THREE.Color(data.hue);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, FLOOR_H - 0.16, 6.4),
    new THREE.MeshStandardMaterial({
      color: data.vacant ? 0x1d2634 : 0x1b2230,
      roughness: 0.62, metalness: 0.28,
    }),
  );
  body.userData.floorId = data.id;
  group.add(body);
  bodies.push(body);

  const glowMat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: data.vacant ? 0.12 : 0.8,
    roughness: 0.35,
  });
  glows.push(glowMat);
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    for (let w = -1; w <= 1; w++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.86, 0.09), glowMat);
      win.position.set(
        Math.sin(a) * 3.24 + Math.cos(a) * w * 1.75,
        0.05,
        Math.cos(a) * 3.24 - Math.sin(a) * w * 1.75,
      );
      win.rotation.y = a;
      group.add(win);
    }
  }
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(6.75, 0.1, 6.75),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55 }),
  );
  slab.position.y = -(FLOOR_H - 0.16) / 2;
  group.add(slab);
  tower.add(group);
});

// rooftop beacon
const beacon = new THREE.Mesh(
  new THREE.ConeGeometry(0.6, 1.6, 4),
  new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xffb84d, emissiveIntensity: 1.1 }),
);
beacon.position.y = (FLOORS.length - 1) * FLOOR_H + 1.5;
tower.add(beacon);

let rotation = 0.5, rotationTarget = 0.5;
let viewY = 11, viewYTarget = 11;
let zoom = 28, zoomTarget = 28;
let dragging = false, lastX = 0, moved = 0;

canvas.addEventListener("pointerdown", (e) => {
  dragging = true; moved = 0; lastX = e.clientX;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  moved += Math.abs(dx);
  rotationTarget += dx * 0.006;
});
canvas.addEventListener("pointerup", (e) => {
  dragging = false;
  if (moved < 6) pickFloor(e);
});
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  zoomTarget = Math.min(44, Math.max(16, zoomTarget + e.deltaY * 0.015));
}, { passive: false });

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function pickFloor(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(bodies, false)[0];
  if (hit) openFloor(hit.object.userData.floorId);
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

focusFloor = function (index) {
  viewYTarget = index * FLOOR_H;
  zoomTarget = Math.min(zoomTarget, 21);
};
function frame() {
  if (!webglOk) return;
  rotation += (rotationTarget - rotation) * 0.08;
  viewY += (viewYTarget - viewY) * 0.08;
  zoom += (zoomTarget - zoom) * 0.08;
  tower.rotation.y = rotation;
  camera.position.set(Math.sin(rotation * 0.35) * zoom, viewY + 7, Math.cos(rotation * 0.35) * zoom);
  camera.lookAt(0, viewY, 0);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
canvas.addEventListener("webglcontextlost", () => {
  webglOk = false;
  showFallbackTower();
});
} else {
  showFallbackTower();
}

function showFallbackTower() {
  canvas.hidden = true;
  const holder = $("tower-fallback");
  holder.hidden = false;
  holder.innerHTML = FLOORS.slice().reverse().map((f) => `
    <button class="fb-floor" data-id="${f.id}" style="--hue:${f.hue}">
      <span class="fb-n">${String(f.floor).padStart(2, "0")}</span>
      <span>${f.emoji} ${f.name}</span>
      <span style="margin-left:auto;color:var(--muted);font-size:11px">${f.owner}</span>
    </button>`).join("");
  holder.querySelectorAll(".fb-floor").forEach((b) => {
    b.addEventListener("click", () => openFloor(b.dataset.id));
  });
}

// ---------- UI ----------
function toast(message, error = false) {
  const node = document.createElement("div");
  node.className = `toast${error ? " error" : ""}`;
  node.textContent = message;
  $("toasts").append(node);
  setTimeout(() => node.remove(), 4200);
}

function renderRail() {
  const rail = $("rail");
  rail.innerHTML = "<h2>COMPANIES</h2>" + FLOORS.slice().reverse().map((f) => `
    <button class="floor-item${f.vacant ? " vacant" : ""}${selectedId === f.id ? " active" : ""}" data-id="${f.id}">
      <span class="n">${String(f.floor).padStart(2, "0")}</span>
      <span class="dot" style="background:${f.hue}"></span>
      <span>${f.emoji} ${f.name}</span>
    </button>`).join("");
  rail.querySelectorAll(".floor-item").forEach((b) => {
    b.addEventListener("click", () => openFloor(b.dataset.id));
  });
}

function openFloor(id) {
  const floor = FLOORS.find((f) => f.id === id);
  if (!floor) return;
  selectedId = id;
  visit(id);
  focusFloor(FLOORS.indexOf(floor));
  renderRail();
  const panel = $("panel");
  panel.hidden = false;
  $("panel-body").innerHTML = `
    <h2>${floor.emoji} ${floor.name}</h2>
    <p class="tagline">${floor.tagline}</p>
    <div class="kv"><span>Owner</span><span>${floor.owner}</span></div>
    <div class="kv"><span>Floor</span><span>${floor.floor}</span></div>
    <div class="kv"><span>Model</span><span>${floor.vacant ? "—" : "Pollinations"}</span></div>
    ${floor.vacant ? vacancyHtml() : officeHtml(floor)}
  `;
  bindPanel(floor);
}

function officeHtml(floor) {
  return `
    <h3>AI CREW</h3>
    ${floor.tasks.map((t, i) => `
      <div class="agent">
        <strong>${t.role}</strong>
        <p>${t.prompt}</p>
        <button class="btn primary run-one" data-task="${i}" style="margin-top:8px">Run this task</button>
      </div>`).join("")}
    <div class="row" style="margin-top:12px">
      <button class="btn primary" id="run-all">Run the workday (${floor.tasks.length} calls)</button>
      <button class="btn ghost" id="next-day">Advance day</button>
    </div>
    <h3>DECISIONS FOR YOU</h3>
    <div id="decisions"></div>
    <h3>ACTIVITY</h3>
    <div id="activity"></div>
  `;
}

function vacancyHtml() {
  return `
    <h3>RENT THIS OFFICE</h3>
    <p style="color:var(--muted)">Tell us who you are and what your company would do with a floor of AI agents.</p>
    <input id="apply-name" placeholder="Your name" style="width:100%;padding:10px;border-radius:8px;border:1px solid var(--line);background:#0d121b;color:var(--text)" />
    <input id="apply-company" placeholder="Company name" style="width:100%;padding:10px;margin-top:8px;border-radius:8px;border:1px solid var(--line);background:#0d121b;color:var(--text)" />
    <button class="btn primary" id="apply" style="margin-top:10px">Submit application</button>
    <h3>APPLICATIONS</h3>
    <div id="applications"></div>
  `;
}

function decisionHtml() {
  const list = getState().decisions;
  if (!list.length) return '<small style="color:var(--muted)">No decisions waiting.</small>';
  return list.map((d) => `
    <div class="decision">
      <small>FLOOR · ${d.floor} · DAY ${d.day}</small>
      <p>${escapeHtml(d.text.slice(0, 260))}</p>
      <div class="row">
        <button class="btn primary" data-decision="${d.id}" data-choice="approve">Approve</button>
        <button class="btn" data-decision="${d.id}" data-choice="revise">Request revision</button>
        <button class="btn ghost" data-decision="${d.id}" data-choice="hold">Hold</button>
      </div>
    </div>`).join("");
}

function activityHtml(floor) {
  const entries = getState().activity.filter((a) => !floor || a.floor === floor.name).slice(0, 12);
  if (!entries.length) return '<small style="color:var(--muted)">No workday runs yet.</small>';
  return entries.map((a) => `
    <div class="entry${a.error ? " error" : ""}">
      <div class="who">DAY ${a.day} · ${a.role}</div>
      <p>${escapeHtml(a.error || a.output)}</p>
      ${a.revenue ? `<small>+${a.revenue.toFixed(2)} Pollen (game revenue)</small>` : ""}
    </div>`).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderDynamic(floor) {
  const d = $("decisions"), a = $("activity"), apps = $("applications");
  if (d) d.innerHTML = decisionHtml();
  if (a) a.innerHTML = activityHtml(floor);
  if (apps) apps.innerHTML = getState().applications.map((x) => `<div class="kv"><span>Day ${x.day}</span><span>${escapeHtml(x.name)} — ${escapeHtml(x.company)}</span></div>`).join("") || '<small style="color:var(--muted)">No applications yet.</small>';
  const s = getState();
  $("balance").textContent = (liveBalance() ?? s.revenue).toFixed(2);
}

let busy = false;
async function runOne(floor, index) {
  if (busy) return;
  if (!isConnected()) { toast("Connect your Pollen wallet to run an agent.", true); return; }
  const task = floor.tasks[index];
  busy = true;
  toast(`${task.role} is working…`);
  const result = await runTask(floor, task);
  busy = false;
  const gain = result.error ? 0 : Math.round((floor.revenue / floor.tasks.length) * 100) / 100;
  recordRun(floor, task.role, { ...result, revenue: gain });
  if (gain) earn(gain);
  if (!result.error && (getState().day + index) % 3 === 0) {
    queueDecision(floor, result.output);
  }
  toast(result.error ? `${task.role} failed: ${result.error.slice(0, 90)}` : `${task.role} finished · +${gain.toFixed(2)} game Pollen`, Boolean(result.error));
  renderDynamic(floor);
}

function bindPanel(floor) {
  $("btn-close").onclick = () => { $("panel").hidden = true; selectedId = null; renderRail(); };
  panelClick(".run-one", (b) => runOne(floor, Number(b.dataset.task)));
  panelClick("#run-all", async () => {
    for (let i = 0; i < floor.tasks.length; i++) await runOne(floor, i);
  });
  panelClick("#next-day", () => {
    advanceDay();
    toast(`Day ${getState().day} begins.`);
    renderDynamic(floor);
  });
  panelClick("[data-decision]", (b) => {
    resolveDecision(b.dataset.decision, b.dataset.choice);
    toast(b.dataset.choice === "approve" ? "Approved · +6 reputation, +12 game Pollen" : b.dataset.choice === "revise" ? "Revision requested · +2 reputation" : "Held for later.");
    renderDynamic(floor);
  });
  panelClick("#apply", () => {
    const name = $("apply-name").value.trim();
    const company = $("apply-company").value.trim();
    if (!name || !company) { toast("Fill in both fields.", true); return; }
    applyForOffice(name, company);
    toast("Application saved locally.");
    renderDynamic(floor);
  });
  renderDynamic(floor);
}

function panelClick(selector, fn) {
  const node = $("panel-body").querySelector(selector);
  if (node) node.addEventListener("click", (e) => {
    const target = selector.startsWith("[") ? e.target.closest(selector) : node;
    if (target) fn(target);
  });
}

function openDirectory() {
  $("modal-body").innerHTML = `
    <h2>Company directory</h2>
    <p style="color:var(--muted)">Every office is run by one person and their AI crew. Pick a floor to step inside.</p>
    <div class="company-grid">
      ${FLOORS.map((f) => `<div class="company-card" data-id="${f.id}">
        <b>${f.emoji} ${f.name}</b>
        <small>Floor ${f.floor} · ${f.owner}</small>
        <p style="margin:6px 0 0;color:var(--muted)">${f.tagline}</p>
      </div>`).join("")}
    </div>`;
  $("modal").hidden = false;
  $("modal-body").querySelectorAll(".company-card").forEach((c) => {
    c.addEventListener("click", () => { $("modal").hidden = true; openFloor(c.dataset.id); });
  });
}

$("btn-directory").onclick = openDirectory;
$("btn-modal-close").onclick = () => { $("modal").hidden = true; };
$("btn-connect").onclick = () => {
  const widget = document.querySelector("polli-connect");
  if (widget && typeof widget.click === "function") widget.click();
  else toast("Use the Connect button in the top bar.", true);
};

onByopChange(({ connected, balance }) => {
  $("btn-connect").textContent = connected ? "Disconnect" : "Connect wallet";
  $("balance").textContent = (balance ?? getState().revenue).toFixed(2);
});
subscribe(() => {
  renderRail();
  if (selectedId) {
    const floor = FLOORS.find((f) => f.id === selectedId);
    if (floor) renderDynamic(floor);
  }
});

renderRail();
focusFloor(11);
