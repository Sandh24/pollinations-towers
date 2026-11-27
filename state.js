// Local game state. Nothing here is money: real payments happen only in the
// browser through the visitor's own Pollinations key (see byop.js / api.js).

const KEY = "tower-state-v1";

const initial = () => ({
  day: 1,
  revenue: 0,
  reputation: 0,
  activity: [],
  decisions: [],
  applications: [],
  visited: [],
});

let state;
try {
  state = { ...initial(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
} catch {
  state = initial();
}

const listeners = new Set();

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((fn) => fn(state));
}

export function getState() { return state; }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function visit(id) {
  if (!state.visited.includes(id)) {
    state.visited.push(id);
    save();
  }
}

export function recordRun(floor, role, entry) {
  state.activity.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    floor: floor.name, role, ...entry, day: state.day,
  });
  state.activity = state.activity.slice(0, 80);
  save();
}

export function earn(amount) {
  state.revenue += amount;
  save();
}

export function queueDecision(floor, text) {
  state.decisions.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    floor: floor.name, text, day: state.day,
  });
  save();
}

export function resolveDecision(id, choice) {
  const item = state.decisions.find((d) => d.id === id);
  if (!item) return;
  state.decisions = state.decisions.filter((d) => d.id !== id);
  if (choice === "approve") {
    state.reputation += 6;
    state.revenue += 12;
  } else if (choice === "revise") {
    state.reputation += 2;
  }
  save();
}

export function advanceDay() {
  state.day += 1;
  save();
}

export function applyForOffice(name) {
  state.applications.unshift({ name, day: state.day });
  save();
}
