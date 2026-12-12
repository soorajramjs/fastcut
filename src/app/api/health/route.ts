import { engineStatus } from "@/lib/engine";
import { ask, switchboardConfigured, SwitchboardBusy } from "@/lib/switchboard";

export const dynamic = "force-dynamic";

// Is everything wired? Counts only show in development; production says connected / missing.
// In development, /api/health?ai=1 also makes one tiny call through the Switchboard.
export async function GET(req: Request) {
  const engine = engineStatus();
  const dev = process.env.NODE_ENV !== "production";
  const out: Record<string, unknown> = {
    engine: engine.connected ? "connected" : "missing",
    ...(dev && engine.connected ? { brain: engine.brain, scan: engine.scan ? "ready" : "missing" } : {}),
    switchboard: switchboardConfigured() ? "configured" : "missing",
  };
  if (dev && new URL(req.url).searchParams.get("ai") && switchboardConfigured()) {
    const t = Date.now();
    try {
      const reply = await ask("fast", [{ role: "user", content: "Reply with exactly: fastcut ok" }], { temperature: 0 });
      out.ai = { ok: true, reply: reply.trim().slice(0, 40), ms: Date.now() - t };
    } catch (e) {
      out.ai = { ok: false, error: e instanceof SwitchboardBusy ? "busy" : String((e as Error).message).slice(0, 160) };
    }
  }
  return Response.json(out);
}
