import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";

/**
 * Every AI call goes through the Inference Switchboard (an OpenAI-compatible endpoint that picks a
 * provider with room). Apps ask for a lane, not a model: "fast", "smart", "long" or "json".
 * Each call carries an anonymous visitor id (a hash, never the IP itself) so the Switchboard's
 * per-visitor limit stops one person from draining Fastcut's daily allowance.
 */
export type Lane = "fast" | "smart" | "long" | "json";
export type Msg = { role: "system" | "user" | "assistant"; content: string };

export class SwitchboardBusy extends Error {}
export class SlowDown extends SwitchboardBusy {}
export class DailyLimit extends SwitchboardBusy {}

const visitorStore = new AsyncLocalStorage<string>();

/** Run fn with this request's anonymous visitor id attached to every AI call inside it. */
export function asVisitor<T>(req: Request, fn: () => Promise<T>): Promise<T> {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  const ua = req.headers.get("user-agent") || "";
  const id = createHash("sha256").update(`fastcut:${ip}:${ua}`).digest("hex").slice(0, 16);
  return visitorStore.run(id, fn);
}

export function switchboardConfigured(): boolean {
  return Boolean(process.env.SWITCHBOARD_URL && process.env.SWITCHBOARD_KEY);
}

export async function ask(lane: Lane, messages: Msg[], opts: { temperature?: number } = {}): Promise<string> {
  const url = process.env.SWITCHBOARD_URL, key = process.env.SWITCHBOARD_KEY;
  if (!url || !key) throw new Error("SWITCHBOARD_URL and SWITCHBOARD_KEY are not set.");
  const user = visitorStore.getStore();
  const res = await fetch(`${url.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: lane, messages, temperature: opts.temperature ?? 0.9, ...(user ? { user } : {}) }),
  });
  if (res.status === 503) throw new SwitchboardBusy("Every provider is busy right now.");
  if (res.status === 429) {
    const t = await res.text();
    if (t.includes("app_cap")) throw new DailyLimit("Fastcut has used today's free AI allowance.");
    throw new SlowDown("Too many requests in a minute.");
  }
  if (!res.ok) throw new Error(`Switchboard ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

/** One place that turns AI errors into answers the browser can show. */
export function aiError(e: unknown): Response {
  if (e instanceof DailyLimit) return Response.json({ error: "Fastcut has used today's free AI allowance. It resets at midnight UTC (5:30 AM IST); please come back then." }, { status: 429 });
  if (e instanceof SlowDown) return Response.json({ error: "That's a lot in one minute. Give it a minute and try again." }, { status: 429 });
  if (e instanceof SwitchboardBusy) return Response.json({ error: "Every AI provider is busy right now. Try again in a minute." }, { status: 503 });
  return Response.json({ error: (e as Error).message.slice(0, 200) }, { status: 500 });
}
