import "server-only";
import { brain } from "./engine";
import { ask, SwitchboardBusy, type Msg } from "./switchboard";
import { clicheHits } from "./cliche";

/** Tests an ad (script or transcript) against the brain's laws and the tester rules. The score is
 *  computed here from law-by-law marks, weighted for the job; the model never invents the number. */
export type TestInput = { title: string; script: string; brand: string; category: string; job: string; platform: string; rival?: { brand: string; text: string } | null; cliches?: string[] };
type Law = { id: string; law: string; check?: string };
type Raw = {
  verdict: string; why: string; brand_first: number | null; length: number;
  laws: { id: string; score: number; evidence: string; fix: string }[];
  moments: { t: string; quote: string; what: string; tag: "lost" | "drifting" | "won" }[];
  feeling: number[]; flags: { t: number; text: string; bad: boolean }[];
  gut: { ans: "yes" | "partly" | "no"; detail: string; fix: string }[];
  fixes: string[];
};
export type Report = Omit<Raw, "laws"> & {
  score: number; laws: { name: string; score: number; evidence: string; fix: string }[];
  viewers: { group: string; count: number; quote: string }[]; objection: string;
  rival: { brand: string; score: number; brand_first: number | null; feeling: string; wins: string } | null;
  ours: { feeling: string; wins: string };
  log: { date: string; lanes: string };
};

export const GUT_QUESTIONS = [
  "Did I know whose ad it was within two seconds?",
  "Was it different from other ads in the category?",
  "Did it show me, or tell me?",
  "Did it make me feel something?",
  "Was it about one thing?",
];

function parseJSON<T>(t: string): T {
  const s = t.replace(/```(?:json)?/g, ""); const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("The model didn't return JSON.");
  return JSON.parse(s.slice(a, b + 1)) as T;
}

/** Which laws matter most depends on what the ad is for. */
function weight(id: string, job: string): number {
  const fame = /fame|famous|aware|known/i.test(job), sell = /sell|buy|now|convert/i.test(job);
  if (fame && /brand-early|distinct|never-neutral|fame-feeling/.test(id)) return 2;
  if (sell && /one-concrete-message|psycho-logic|show-dont-tell|brand-early/.test(id)) return 2;
  if (/system1|show-dont-tell/.test(id)) return 1.5;
  return 1;
}
function scoreOf(laws: { id: string; score: number }[], job: string): number {
  let got = 0, max = 0;
  for (const l of laws) { const w = weight(l.id, job); got += w * Math.max(0, Math.min(2, Number(l.score) || 0)); max += w * 2; }
  return max ? Math.round((got / max) * 100) / 10 : 0;
}

function lawsText(): string {
  const video = brain<{ laws: Law[] }>("laws").laws;
  const tester = brain<{ ad_tester: { laws: Law[] } }>("channels").ad_tester.laws;
  return `VIDEO LAWS (mark each 0, 1 or 2)\n${video.map((l) => `- ${l.id}: ${l.law}${l.check ? ` Check: ${l.check}` : ""}`).join("\n")}\n\nHOW TO TEST\n${tester.map((l) => `- ${l.law}`).join("\n")}`;
}

async function judge(inp: TestInput, script: string, brand: string, compact = false): Promise<Raw> {
  const sys: Msg = { role: "system", content: "You are a strict, fair ad tester. You judge ads the way a busy viewer meets them, second by second, for the fast, intuitive mind. Plain words. JSON only." };
  const user: Msg = { role: "user", content: `AD: "${inp.title}" by ${brand} · ${inp.platform} · meant to: ${inp.job} · category: ${inp.category}
${inp.cliches?.length ? `WHAT THIS CATEGORY'S ADS ALREADY SAY: ${inp.cliches.join("; ")}` : ""}

SCRIPT OR TRANSCRIPT (timecodes where given):
${script.slice(0, 6000)}

${lawsText()}

Return JSON:
{"verdict":"one punchy sentence, plain words","why":"one sentence on the main reason","length":seconds as a number,"brand_first":seconds when the brand is first seen or heard, or null,
"laws":[{"id":"law id","score":0-2,"evidence":"timecode + what happens","fix":"one line, or 'Keep'"}] (all ${brain<{ laws: Law[] }>("laws").laws.length} laws),
${compact ? "" : `"moments":[{"t":"0-3s","quote":"what a viewer thinks, in quotes, 2-5 words","what":"one sentence","tag":"lost | drifting | won"}] (exactly 3, in time order),
"feeling":[0-100 intensity at 0%,10%,...,100% of the ad] (11 numbers),
"flags":[{"t":seconds,"text":"2-5 words","bad":true}] (2-4),
"gut":[{"ans":"yes | partly | no","detail":"one sentence of evidence","fix":"one line, or 'Keep it.'"}] answering in order: ${GUT_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join(" ")},
"fixes":["the three fixes that matter most, each one line; never fix by adding something the category already says"],`}
"feeling_summary":"4-8 words","wins":"where this ad is strongest, 4-10 words"}` };
  return parseJSON<Raw>(await ask("json", [sys, user], { temperature: 0.2 }));
}

async function viewers(inp: TestInput, script: string): Promise<{ groups: { group: string; count: number; quote: string }[]; objection: string }> {
  const sys: Msg = { role: "system", content: "You simulate a small, varied panel of real consumers. Each reacts in their own words, honestly, after one cold viewing. JSON only." };
  const user: Msg = { role: "user", content: `Category: ${inp.category}. Ad by ${inp.brand}:
${script.slice(0, 4000)}

Panel of 12: 4 sceptics (use a rival or nothing), 5 balanced (occasional buyers), 3 enthusiasts (heavy buyers). Give each a one-line persona with their category habit, then their free-text reaction (one line), then how likely they are to consider the brand next time, 1-5.
Return JSON: {"panel":[{"group":"sceptic | balanced | enthusiast","persona":"","reaction":"","likely":1-5}] (12), "objection":"the most common objection, in a viewer's words"}` };
  const out = parseJSON<{ panel: { group: string; reaction: string; likely: number }[]; objection: string }>(await ask("json", [sys, user], { temperature: 0.9 }));
  const groups = ["sceptic", "balanced", "enthusiast"].map((g) => {
    const p = (out.panel || []).filter((x) => String(x.group).toLowerCase().startsWith(g.slice(0, 5)));
    const best = [...p].sort((a, b) => Math.abs(3 - a.likely) - Math.abs(3 - b.likely))[0];
    return { group: g, count: p.length, quote: best?.reaction ?? "" };
  });
  return { groups, objection: String(out.objection || "") };
}

const LABEL: Record<string, string> = {
  system1: "Written for the fast mind", "show-dont-tell": "Shows, doesn't tell", "brand-early": "Brand early",
  "never-neutral": "Feeling moves", "fame-feeling-fluency": "Fame, feeling, fluency", "distinct-not-different": "Unlike the category",
  mode: "Right mode for the job", "format-and-context": "Fits the platform", "one-concrete-message": "One message",
  "psycho-logic": "Psycho-logic", charm: "Charm", "broad-audience": "Speaks broadly", creator: "Creator fit",
  "variety-around-one-platform": "Variety around one idea", "levers-not-tricks": "Levers, not tricks",
};
/** The model sometimes returns "L03" instead of "L03-brand-early": map either to the full id. */
function fullId(id: string): string {
  const video = brain<{ laws: Law[] }>("laws").laws;
  const code = String(id).split("-")[0].toUpperCase();
  return video.find((l) => l.id === id || l.id.split("-")[0] === code)?.id ?? String(id);
}
const label = (id: string) => LABEL[id.replace(/^L\d+-/, "")] ?? id.replace(/^L\d+-/, "").replace(/-/g, " ");

export async function testAd(inp: TestInput): Promise<Report> {
  // Two independent judgements, averaged law by law: one model call swings too much to rank ads on.
  const second = judge(inp, inp.script, inp.brand, true).catch((e) => { if (e instanceof SwitchboardBusy) throw e; return null; });
  const tasks: [Promise<Raw>, Promise<Awaited<ReturnType<typeof viewers>>>, Promise<Raw | null>] = [
    judge(inp, inp.script, inp.brand),
    viewers(inp, inp.script),
    inp.rival?.text ? judge(inp, inp.rival.text, inp.rival.brand, true).catch((e) => { if (e instanceof SwitchboardBusy) throw e; return null; }) : Promise.resolve(null),
  ];
  const [raw, panel, rival] = await Promise.all(tasks);
  const r = raw as Raw & { feeling_summary?: string; wins?: string };
  const rv = rival as (Raw & { feeling_summary?: string; wins?: string }) | null;
  const r2 = await second;
  for (const x of [r, rv, r2]) if (x?.laws) x.laws = x.laws.map((l) => ({ ...l, id: fullId(l.id) }));
  if (r2?.laws?.length) r.laws = r.laws.map((l) => { const o = r2.laws.find((y) => y.id === l.id); return o ? { ...l, score: (Number(l.score) + Number(o.score)) / 2 } : l; });
  return {
    verdict: r.verdict, why: r.why, length: Number(r.length) || 30, brand_first: r.brand_first ?? null,
    score: scoreOf(r.laws || [], inp.job),
    laws: (r.laws || []).map((l) => ({ name: label(l.id), score: Math.round(Math.max(0, Math.min(2, Number(l.score) || 0))), evidence: l.evidence, fix: l.fix })),
    moments: (r.moments || []).slice(0, 3), feeling: (r.feeling || []).slice(0, 11).map(Number), flags: (r.flags || []).slice(0, 4),
    gut: (r.gut || []).slice(0, 5), fixes: (r.fixes || []).filter((f) => !clicheHits(f, inp.cliches ?? []).length).slice(0, 3),
    viewers: panel.groups, objection: panel.objection,
    ours: { feeling: r.feeling_summary ?? "", wins: r.wins ?? "" },
    rival: rv && inp.rival ? { brand: inp.rival.brand, score: scoreOf(rv.laws || [], inp.job), brand_first: rv.brand_first ?? null, feeling: rv.feeling_summary ?? "", wins: rv.wins ?? "" } : null,
    log: { date: new Date().toISOString().slice(0, 10), lanes: "json (judge, panel)" },
  };
}
