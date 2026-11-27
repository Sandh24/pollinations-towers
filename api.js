// One company task = one real model call on Pollinations, paid by the visitor.
// Failures are returned as failures: the app never substitutes sample copy.

import { userKey } from "./byop.js";
import { MODEL } from "./data.js";

const ENDPOINT = "https://gen.pollinations.ai/v1/chat/completions";

export async function runTask(floor, task) {
  const key = userKey();
  if (!key) return { error: "Connect your Pollen wallet first." };

  let res;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: floor.system },
          { role: "user", content: `${task.role}: ${task.prompt}` },
        ],
        max_tokens: 240,
      }),
    });
  } catch (err) {
    return { error: `Network error: ${err.message}` };
  }

  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 180).trim();
    return { error: `HTTP ${res.status}${detail ? ` — ${detail}` : ""}` };
  }

  let data;
  try { data = await res.json(); } catch { return { error: "Reply was not valid JSON." }; }
  const output = data?.choices?.[0]?.message?.content?.trim();
  if (!output) return { error: "The model returned an empty reply." };
  return { output };
}
