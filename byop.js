// Reads the scoped key from <polli-connect>. The key never leaves the browser:
// it is sent directly to gen.pollinations.ai with each agent run.

const el = document.getElementById("connect");
let apiKey = null;
let balance = null;
const listeners = new Set();

export const userKey = () => apiKey;
export const isConnected = () => Boolean(apiKey);
export const liveBalance = () => balance;

export function onByopChange(fn) {
  listeners.add(fn);
  fn({ connected: isConnected(), balance });
  return () => listeners.delete(fn);
}

function publish() {
  listeners.forEach((fn) => fn({ connected: isConnected(), balance }));
}

export async function refreshBalance() {
  if (!apiKey) { balance = null; publish(); return null; }
  try {
    const res = await fetch("https://gen.pollinations.ai/account/balance", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const data = res.ok ? await res.json() : {};
    balance = typeof data.balance === "number" ? data.balance : typeof data.credits === "number" ? data.credits : null;
  } catch {
    balance = null;
  }
  publish();
  return balance;
}

if (el) {
  apiKey = el.apiKey || null;
  el.addEventListener("change", () => {
    apiKey = el.apiKey || null;
    balance = null;
    publish();
    if (apiKey) refreshBalance();
  });
  if (apiKey) refreshBalance();
}
