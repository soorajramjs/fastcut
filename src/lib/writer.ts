import "server-only";
import { brain } from "./engine";
import { ask, SwitchboardBusy, type Msg } from "./switchboard";
import { clicheHits } from "./cliche";

/**
 * Builds the prompts from the private brain and turns model output into takes.
 * The brain's wording never goes to the browser: only the takes, and each principle's public name,
 * a plain one-line meaning, and how this take uses it.
 */
export type Brief = {
  brand: { name: string; about: string; market: string; size: string; assets: string };
  ad: { for: string; who: string; moment: string; barrier?: string; instead?: string; job: string; where: string[]; sound?: string; claims: string; lead?: string; end?: string; never?: string; fixes?: string[] };
};
export type Summary = {
  live: boolean;
  saying: { head: string; detail: string }[];
  cliches: string[];
  unowned: { moments: string[]; feelings: string[] };
};
export type Second = { s: number; picture: string; sound: string; text: string; brand: boolean };
export type Take = {
  id: string; title: string; logline: string; mode: "builder" | "seller"; length: number; platform: string;
  moment: string; unlike: string; feeling: string[];
  principles: { id: string; name: string; what: string; how: string }[];
  beats: { from: number; to: number; name: string; why: string }[];
  seconds: Second[];
};

type Card = { id: string; name: string; tier: string; what: string; mode: string; funnel: string[]; where: string[]; moves: string[]; watch_out?: string; clashes_with?: string[] };
type Law = { id: string; law: string; check?: string };
type Playbook = { steps: { id: string; do: string }[]; beat_skeletons: Record<string, { beat: string; job: string }[]> };

const cards = () => brain<Card[]>("cards_index");
const laws = () => brain<{ laws: Law[] }>("laws").laws;
const playbook = () => brain<Playbook>("playbook");

function parseJSON<T>(text: string): T {
  const t = text.replace(/```(?:json)?/g, "").trim();
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("The model didn't return JSON.");
  return JSON.parse(t.slice(a, b + 1)) as T;
}

function briefText(b: Brief): string {
  const a = b.ad;
  return [
    `Brand: ${b.brand.name}. ${b.brand.about}. Market/language: ${b.brand.market}. Position: ${b.brand.size}. Recognised by: ${b.brand.assets || "nothing yet"}.`,
    `The ad is for: ${a.for}`,
    `Who it should win over: ${a.who}`,
    `Moment of need: ${a.moment}`,
    a.barrier ? `What they tell themselves when they skip it: ${a.barrier}` : "",
    a.instead ? `What they do or use instead today: ${a.instead}` : "",
    `Main job: ${a.job}`,
    `Runs on: ${a.where.join(", ")}${a.sound ? ` · sound: ${a.sound}` : ""}`,
    `True claims you may use (nothing else): ${a.claims}`,
    a.lead ? `Claim that leads: ${a.lead}` : "",
    a.end ? `Feeling in the last second: ${a.end}` : "",
    a.never ? `Never say or show: ${a.never}` : "",
    a.fixes?.length ? `A test of the brand's current ad found these fixes; every take must apply them: ${a.fixes.join(" | ")}` : "",
  ].filter(Boolean).join("\n");
}

/** Five points on what the category is saying, the clichés to ban, and what nobody owns. */
export async function summarise(brief: Brief, scanDigest: string | null): Promise<Summary> {
  const sys = `You are a sharp advertising strategist in ${brief.brand.market}. You read a category's live ads and say plainly what everyone repeats. Plain words, no jargon. JSON only.`;
  const user = `${scanDigest ? `LIVE ADS from the Meta Ad Library, grouped by brand (days running, format, copy):\n\n${scanDigest}` : `No live ads were available. Use what you know of typical ads in this category, and keep it general.`}

BRIEF:
${briefText(brief)}

Return JSON:
{"saying":[{"head":"3-6 words","detail":"one short sentence with a share or example if the ads show it"}] (exactly 5, most repeated first),
 "cliches":["the 6 most repeated claims, lines or visuals, each 2-6 words; leave out the brand's own true claims, which it may still use"],
 "unowned":{"moments":["3 real moments of need nobody uses, fitting the brief"],"feelings":["3 feelings nobody uses"]}}`;
  const out = parseJSON<Omit<Summary, "live">>(await ask("json", [{ role: "system", content: sys }, { role: "user", content: user }], { temperature: 0.4 }));
  return { live: Boolean(scanDigest), saying: (out.saying || []).slice(0, 5), cliches: (out.cliches || []).slice(0, 6), unowned: out.unowned || { moments: [], feelings: [] } };
}

function shortlist(mode: "builder" | "seller"): Card[] {
  const want = mode === "builder" ? "showmanship" : "salesmanship";
  return cards().filter((c) => (c.tier === "A" || c.tier === "B") && (c.mode.includes(want) || c.mode.includes("both"))).slice(0, 28);
}

function lengthFor(where: string[], mode: "builder" | "seller"): { len: number; platform: string } {
  const w = where.join(" ").toLowerCase();
  const platform = where[0]?.split("·")[0].trim() || "Instagram Reels";
  if (w.includes("6s")) return { len: mode === "builder" ? 15 : 6, platform };
  if (w.includes("30s") && !w.includes("15")) return { len: mode === "builder" ? 30 : 20, platform };
  return { len: mode === "builder" ? 20 : 15, platform };
}

/** Pick distinct primary principles for a set of takes, from the brain's own evidence: cards that fit the
 *  mode and the job's funnel stage, strongest first, with a little shuffle so each run differs. */
function pickPrimaries(mode: "builder" | "seller", job: string, n: number, avoid: string[] = []): Card[] {
  const stage = /famous|fame|aware|known/i.test(job) ? "awareness" : /sell|buy|now|convert/i.test(job) ? "conversion" : "consideration";
  const pool = shortlist(mode).filter((c) => !avoid.includes(c.id) && !(c.clashes_with ?? []).some((x) => avoid.includes(x)));
  const scored = pool.map((c) => ({ c, s: (c.tier === "A" ? 3 : 1) + (c.funnel.includes(stage) ? 3 : 0) + Math.min(4, (c as Card & { readings?: number }).readings ?? 0) / 2 + Math.random() * 2.5 }));
  return scored.sort((x, y) => y.s - x.s).slice(0, n).map((x) => x.c);
}

type Angle = { moment: string; tone: string };

type Concept = { title: string; idea: string; moment: string; tone: string };

async function writeOne(brief: Brief, summary: Summary, mode: "builder" | "seller", primary: Card, id: number, angle: Angle, concept?: Concept): Promise<Take> {
  const { len, platform } = lengthFor(brief.ad.where, mode);
  const pb = playbook();
  const skeleton = pb.beat_skeletons[mode === "builder" ? "showmanship" : "salesmanship"] ?? [];
  const support = shortlist(mode).filter((c) => c.id !== primary.id && !(primary.clashes_with ?? []).includes(c.id)).slice(0, 12);
  const sys: Msg = {
    role: "system",
    content: `You write video ads for the fast, intuitive mind (System 1), in ${brief.brand.market}. You never write what the category already says. Every second must be filmable and concrete. Use only the true claims given. JSON only.`,
  };
  const user: Msg = {
    role: "user",
    content: `BRIEF
${briefText(brief)}

WHAT THE CATEGORY ALREADY SAYS (never use these words or images): ${summary.cliches.join("; ")}
If one of the brand's own true claims is also something rivals say, keep it but show it in a way no rival does; never say it their way.
MOMENTS NOBODY OWNS: ${summary.unowned.moments.join("; ")} · FEELINGS NOBODY USES: ${summary.unowned.feelings.join("; ")}

METHOD
${pb.steps.map((s) => `- ${s.do}`).join("\n")}

BEATS for this mode (${mode === "builder" ? "showmanship, to build fame" : "salesmanship, to sell"}):
${skeleton.map((b) => `- ${b.beat}: ${b.job}`).join("\n")}

LAWS the take must pass
${laws().map((l) => `- ${l.law}${l.check ? ` Check: ${l.check}` : ""}`).join("\n")}

PRIMARY PRINCIPLE (build the whole idea on it): ${primary.id}: ${primary.what}. Moves: ${(primary.moves ?? []).join(" / ")}${primary.watch_out ? `. Watch out: ${primary.watch_out}` : ""}
Optional supporting principle, at most one: ${support.map((c) => `${c.id} (${c.what})`).join("; ")}

${concept ? `THE CONCEPT TO WRITE (keep its title and idea): "${concept.title}": ${concept.idea} Set in: ${concept.moment}. Tone: ${concept.tone}.` : `THIS TAKE'S ANGLE: set it in "${angle.moment}", with a ${angle.tone} tone. The title must be a fresh, specific film title.`}

Write ONE take, ${len} seconds, for ${platform}. The brand or a brand asset is on screen inside the first 2 seconds. Words on screen are short. It must work with the sound off.

Return JSON:
{"title":"2-4 word film title","logline":"one sentence","moment":"the moment of need used","unlike":"one line: how it differs from the category","feeling":["start","peak","end"],
"principles":[{"id":"${primary.id}","how":"one line: how this take uses it"},{"id":"supporting id, optional","how":"one line"}],
"beats":[{"from":0,"to":2,"name":"beat name","why":"one plain line"}],
"seconds":[{"s":0,"picture":"what we see","sound":"dialogue, VO, music or sfx, or empty","text":"on-screen text or empty","brand":true}] with exactly ${len} rows, s = 0..${len - 1}, every row filled}`,
  };
  const t = parseJSON<Partial<Take> & { principles?: { id: string; how: string }[]; takes?: Partial<Take>[] }>(await ask("json", [sys, user], { temperature: 0.95 }));
  const one = (t.takes?.[0] ?? t) as Partial<Take> & { principles?: { id: string; how: string }[] };
  const byId = new Map(cards().map((c) => [c.id, c]));
  const secs: Second[] = Array.from({ length: len }, (_, s) => {
    const r = (one.seconds || []).find((x) => Number(x?.s) === s) || (one.seconds || [])[s] || ({} as Second);
    return { s, picture: String(r.picture || ""), sound: String(r.sound || ""), text: String(r.text || ""), brand: Boolean(r.brand) };
  });
  const filled = secs.filter((x) => x.picture).length;
  if (filled < len * 0.8) throw new Error(`thin take (${filled}/${len})`);
  return {
    id: String(id).padStart(2, "0"),
    title: String(concept?.title || one.title || `Take ${id}`),
    logline: String(one.logline || ""),
    mode, length: len, platform,
    moment: String(one.moment || brief.ad.moment),
    unlike: String(one.unlike || ""),
    feeling: (one.feeling || []).map(String).slice(0, 3),
    principles: (one.principles || [{ id: primary.id, how: "" }]).filter((p) => p?.id && byId.has(p.id)).slice(0, 2).map((p) => {
      const c = byId.get(p.id)!;
      return { id: p.id, name: c.name, what: c.what, how: String(p.how || "") };
    }),
    beats: (one.beats || []).map((b) => ({ from: Number(b.from) || 0, to: Math.min(len - 1, Number(b.to) || 0), name: String(b.name || ""), why: String(b.why || "") })),
    seconds: secs,
  };
}

/** Write n takes in one mode, one model call per take (free models cut long answers short), each on a
 *  different primary principle. A thin or broken take is retried once with a fresh principle. */
export async function writeTakes(brief: Brief, summary: Summary, mode: "builder" | "seller", n: number, startId: number): Promise<Take[]> {
  const primaries = pickPrimaries(mode, brief.ad.job, n + 2);
  const spare = primaries.slice(n);
  const moments = [brief.ad.moment, ...summary.unowned.moments].filter(Boolean);
  const tones = mode === "builder" ? ["comic", "warm", "surprising", "nostalgic"] : ["deadpan", "playful", "matter-of-fact", "comic"];
  const angle = (i: number): Angle => ({ moment: moments[(i + (mode === "seller" ? 1 : 0)) % moments.length], tone: tones[i % tones.length] });
  const results = await Promise.allSettled(primaries.slice(0, n).map((p, i) =>
    writeOne(brief, summary, mode, p, startId + i, angle(i)).catch((e) => {
      if (e instanceof SwitchboardBusy) throw e;
      const alt = spare.shift() ?? p;
      return writeOne(brief, summary, mode, alt, startId + i, angle(i));
    })));
  const ok = results.filter((r): r is PromiseFulfilledResult<Take> => r.status === "fulfilled").map((r) => r.value);
  if (!ok.length) throw (results[0] as PromiseRejectedResult).reason;
  return ok;
}

/** The whole set: one call sketches six clearly different concepts together (so they can't converge),
 *  then each concept is written second by second in parallel. */
export async function writeSet(brief: Brief, summary: Summary): Promise<Take[]> {
  const pb = pickPrimaries("builder", brief.ad.job, 5), ps = pickPrimaries("seller", brief.ad.job, 5, pb.slice(0, 3).map((c) => c.id));
  const slots = [...pb.slice(0, 3).map((c) => ({ mode: "builder" as const, c })), ...ps.slice(0, 3).map((c) => ({ mode: "seller" as const, c }))];
  const moments = [brief.ad.moment, ...summary.unowned.moments].filter(Boolean);
  const sys: Msg = { role: "system", content: `You are a creative director in ${brief.brand.market}. You invent ad concepts that look nothing like each other or like the category. JSON only.` };
  const user: Msg = { role: "user", content: `BRIEF
${briefText(brief)}

THE CATEGORY ALREADY SAYS (avoid): ${summary.cliches.join("; ")}
MOMENTS YOU MAY USE: ${moments.join("; ")} · FEELINGS NOBODY USES: ${summary.unowned.feelings.join("; ")}

Sketch ${slots.length} concepts, one per slot, each built on its principle:
${slots.map((x, i) => `${i + 1}. ${x.mode === "builder" ? "Brand builder (showmanship)" : "Seller (salesmanship)"} on ${x.c.id}: ${x.c.what}`).join("\n")}

Rules: every concept is set in a real moment when they actually need the product. Use no number, price, claim or fact that isn't in the true claims. Every concept has a different situation, a different tone and a different visual idea. Titles are short, specific film titles, all different, none built from the same words. No two share a setting.

Return JSON: {"concepts":[{"title":"2-4 words","idea":"two sentences: what happens and the twist","moment":"where and when it is set","tone":"one word"}]} in slot order.` };
  let concepts: Concept[] = [];
  try { concepts = parseJSON<{ concepts: Concept[] }>(await ask("json", [sys, user], { temperature: 1 })).concepts ?? []; }
  catch (e) { if (e instanceof SwitchboardBusy) throw e; }
  const tones = ["comic", "warm", "surprising", "deadpan", "playful", "matter-of-fact"];
  const results = await Promise.allSettled(slots.map((x, i) => {
    const angle = { moment: moments[i % moments.length], tone: tones[i % tones.length] };
    const go = () => writeOne(brief, summary, x.mode, x.c, i + 1, angle, concepts[i]);
    const checked = async () => {
      const t = await go();
      const text = t.seconds.map((r) => `${r.picture} ${r.sound} ${r.text}`).join(" ");
      return clicheHits(text, summary.cliches, brief.ad.claims).length ? go() : t; // one rewrite if a cliché slipped in
    };
    return checked().catch((e) => { if (e instanceof SwitchboardBusy) throw e; return go(); });
  }));
  const ok = results.filter((r): r is PromiseFulfilledResult<Take> => r.status === "fulfilled").map((r) => r.value);
  if (!ok.length) throw (results[0] as PromiseRejectedResult).reason;
  return ok;
}
