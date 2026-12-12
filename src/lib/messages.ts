import "server-only";
import { brain } from "./engine";
import { ask, SwitchboardBusy, type Msg } from "./switchboard";

/** Messages for owned channels, written to the brain's messaging laws (not the video laws). */
export type Kit = { name: string; about: string; market: string; size: string; assets: string };
export type MsgBrief = { channels: string[]; moment: string; goal: string; frequency?: string; claims: string; tone: string; voice?: string };
export type Version = { first: string; body: string; cta: string };
export type Message = {
  channel: string; frame: string; versions: Version[]; why: string;
  principles: { name: string; how: string }[]; checks: { law: string; pass: boolean }[];
};

type Card = { id: string; name: string; tier: string; what: string; where: string[]; moves: string[] };
type MLaw = { id: string; law: string; check?: string };
type Channels = { messaging: { laws: MLaw[]; playbook: string[] } };

const SHAPE: Record<string, string> = {
  whatsapp: "A WhatsApp message from a brand: first line is the hook (it shows in the notification), body 2-4 short lines, under 300 characters in all, at most one or two emojis, one button label as the CTA.",
  email: "An email: 'first' is the subject line (under 50 characters, with a personal or situational cue), body under 90 words in short paragraphs, works with images off, one button label as the CTA.",
  push: "A mobile push notification: 'first' is the title (under 40 characters), body under 100 characters, the CTA is what tapping does (2-4 words).",
  sms: "An SMS: 'first' is the opening words, body is the full SMS under 160 characters including the brand name and a short link placeholder [link], no emojis; the CTA is the link's job (2-4 words).",
};

function parseJSON<T>(t: string): T {
  const s = t.replace(/```(?:json)?/g, ""); const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("The model didn't return JSON.");
  return JSON.parse(s.slice(a, b + 1)) as T;
}

async function one(kit: Kit, brief: MsgBrief, channel: string): Promise<Message> {
  const ch = brain<Channels>("channels").messaging;
  const cards = brain<Card[]>("cards_index").filter((c) => (c.tier === "A" || c.tier === "B") && c.where.some((w) => ["body", "cta", "offer", "on_screen_text"].includes(w))).slice(0, 24);
  const key = channel.toLowerCase().replace(/[^a-z]/g, "");
  const sys: Msg = { role: "system", content: `You write ${channel} messages for brands in ${kit.market}. Short, concrete, to one person. Use only the true facts given. JSON only.` };
  const user: Msg = { role: "user", content: `BRAND: ${kit.name}. ${kit.about}. Position: ${kit.size}. Recognised by: ${kit.assets || "nothing yet"}.
WHO GETS IT, AND WHEN: ${brief.moment}
GOAL: ${brief.goal}
${brief.frequency ? `HOW OFTEN THEY ALREADY HEAR FROM THE BRAND: ${brief.frequency}` : ""}
TRUE FACTS YOU MAY USE (nothing else): ${brief.claims || "none: invent no offer, number or claim"}
TONE: ${brief.tone}
${brief.voice ? `WHAT CUSTOMERS SAY, in their words: ${brief.voice}` : ""}

CHANNEL: ${SHAPE[key] ?? channel}

METHOD
${ch.playbook.map((s) => `- ${s}`).join("\n")}

LAWS (each must pass)
${ch.laws.map((l) => `- ${l.id}: ${l.law}${l.check ? ` Check: ${l.check}` : ""}`).join("\n")}

PRINCIPLES you may use (id: what it is)
${cards.map((c) => `- ${c.id}: ${c.what}`).join("\n")}

Write the message, then two more versions that take a clearly different angle (not rewordings).
Return JSON: {"frame":"gain | loss | neutral, plus 2-3 words on the angle","versions":[{"first":"","body":"","cta":""}] (3),
"why":"one plain sentence on why it's written this way","principles":[{"id":"","how":"one line"}] (1-2),
"checks":{"M01-short-concrete-one-friend":"pass | fail: reason", "...":"one entry per law"}}` };
  const out = parseJSON<{ frame: string; versions: Version[]; why: string; principles: { id: string; how: string }[]; checks: Record<string, string> }>(
    await ask("json", [sys, user], { temperature: 0.85 }));
  const byId = new Map(brain<Card[]>("cards_index").map((c) => [c.id, c]));
  const lawName = (id: string) => id.replace(/^M\d+-/, "").replace(/-/g, " ");
  return {
    channel, frame: String(out.frame || ""),
    versions: (out.versions || []).slice(0, 3).map((v) => ({ first: String(v.first || ""), body: String(v.body || ""), cta: String(v.cta || "") })).filter((v) => v.body),
    why: String(out.why || ""),
    principles: (out.principles || []).filter((p) => byId.has(p.id)).slice(0, 2).map((p) => ({ name: byId.get(p.id)!.name.split(" (")[0], how: String(p.how || "") })),
    checks: Object.entries(out.checks || {}).filter(([k]) => /^M\d/.test(k)).map(([k, v]) => ({ law: lawName(k), pass: /^pass/i.test(String(v)) })),
  };
}

export async function writeMessages(kit: Kit, brief: MsgBrief): Promise<Message[]> {
  const chans = brief.channels.slice(0, 4);
  const res = await Promise.allSettled(chans.map((c) => one(kit, brief, c).catch((e) => { if (e instanceof SwitchboardBusy) throw e; return one(kit, brief, c); })));
  const ok = res.filter((r): r is PromiseFulfilledResult<Message> => r.status === "fulfilled" && r.value.versions.length > 0).map((r) => r.value);
  if (!ok.length) throw (res.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined)?.reason ?? new Error("No messages came back.");
  return ok;
}
