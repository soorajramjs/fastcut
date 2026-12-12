import "server-only";

/**
 * Every AI call goes through the Inference Switchboard (an OpenAI-compatible endpoint that picks a
 * provider with room). Apps ask for a lane, not a model: "fast", "smart", "long" or "json".
 */
export type Lane = "fast" | "smart" | "long" | "json";
export type Msg = { role: "system" | "user" | "assistant"; content: string };

export class SwitchboardBusy extends Error {}

export function switchboardConfigured(): boolean {
  return Boolean(process.env.SWITCHBOARD_URL && process.env.SWITCHBOARD_KEY);
}

export async function ask(lane: Lane, messages: Msg[], opts: { temperature?: number } = {}): Promise<string> {
  const url = process.env.SWITCHBOARD_URL, key = process.env.SWITCHBOARD_KEY;
  if (!url || !key) throw new Error("SWITCHBOARD_URL and SWITCHBOARD_KEY are not set.");
  const res = await fetch(`${url.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: lane, messages, temperature: opts.temperature ?? 0.9 }),
  });
  if (res.status === 503) throw new SwitchboardBusy("Every provider is busy right now.");
  if (!res.ok) throw new Error(`Switchboard ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}
