"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Croc from "@/components/Croc";
import SectionIntro from "@/components/SectionIntro";
import Results, { type ScanView, type SummaryView, type TakeView } from "./Results";

/* ---------------- questions ----------------
   About 60% tap-to-answer (each with "Other…"), the rest typed. Follow-ups carry the law that asks for them.
   Brand questions are asked once and saved in this browser as the brand kit. */
type A = Record<string, string>;
type Q = {
  k: string; label: string; sec: "brand" | "ad" | "extra"; type: "open" | "pick" | "multi";
  q: (a: A, kit: Kit | null) => string; chips?: (a: A) => string[]; ph?: string;
  law?: string; why?: string; when?: (a: A) => boolean; after?: (a: A) => string | null; sample: string;
};
type Kit = { name: string; about: string; market: string; size: string; assets: string };

const name = (a: A, kit: Kit | null) => kit?.name || (a.brand || "").split(/[\s,.]/)[0] || "the brand";
const splitClaims = (s: string) => s.split(/,|;|\band\b|\+/i).map((x) => x.trim().replace(/\.$/, "")).filter((x) => x.length > 1);

const BRAND_QS: Q[] = [
  { k: "brand", label: "Brand", sec: "brand", type: "open", q: () => "What's the brand, and what does it sell? A line or two, in your own words.", ph: "e.g. Dhoop, a sunscreen for everyday Indian summers…", sample: "Dhoop. Sunscreen for everyday Indian summers, mostly sold online.", after: () => "Got it. Three quick ones about the brand, then the ad." },
  { k: "market", label: "Market", sec: "brand", type: "pick", q: () => "Where do you sell, and what language should the ads speak?", chips: () => ["India · Hinglish", "India · English", "India · Hindi", "India · a regional language"], sample: "India · Hinglish" },
  { k: "size", label: "Size", sec: "brand", type: "pick", q: () => "Where does the brand stand in its category today?", chips: () => ["New: barely known", "Challenger: known, not the leader", "Leader"], sample: "Challenger: known, not the leader" },
  { k: "assets", label: "Recognised by", sec: "brand", type: "multi", law: "Distinctive brand assets", why: "The fast mind recognises a brand by its cues before it reads the name. The takes will lean on these.", q: () => "Is there anything people already recognise the brand by?", chips: () => ["A colour", "The pack shape", "A line or jingle", "A character", "Nothing yet"], sample: 'The yellow tube + the line "bina dupatta"' },
];

const AD_QS: Q[] = [
  { k: "for", label: "For", sec: "ad", type: "open", q: () => "Now the ad. What's it for? Tell me the way you'd tell a colleague.", ph: "e.g. a summer push for our 50ml tube…", sample: "A summer push for the 50ml yellow tube.", after: () => "While we talk, I'm looking up what the most visible brands in this category are running." },
  { k: "who", label: "Who", sec: "ad", type: "open", q: () => "Who should it win over? Describe one real person rather than a segment.", ph: "Age, life stage, what they do today…", sample: "A college girl, 19 or 20. Knows sunscreen matters, but never actually puts it on.", after: (a) => (/skip|never|don'?t|not using|forget|avoid|lapsed|stopped/i.test(a.who) ? "So they're a non-user. The job is to start a habit, not to win them from a rival." : null) },
  { k: "moment", label: "Moment", sec: "ad", type: "open", law: "Moment of need", why: 'Ads tied to a real moment come back to mind when that moment comes round. A season is too vague to trigger anything.', q: () => "When do they actually need it? A real, everyday moment, not a season.", ph: "e.g. the 2pm commute…", sample: "The 2pm commute to college." },
  { k: "barrier", label: "Their excuse", sec: "ad", type: "open", law: "Find the barrier", why: "You said they skip it. Their own excuse is the real brief.", when: (a) => /skip|never|don'?t|not using|forget|avoid|lapsed|stopped/i.test(a.who || ""), q: () => "What do they tell themselves when they skip it? Their words, if you know them.", ph: "Their excuse, in their words…", sample: '"I\'m not going to the beach, I\'m just going to college."', after: () => "That's the brief, really: change what that excuse means." },
  { k: "instead", label: "Instead", sec: "ad", type: "open", law: "Know the alternative", why: "People don't choose in a vacuum; the takes should beat what they already do.", when: (a) => !/skip|never|don'?t|not using|forget|avoid|lapsed|stopped/i.test(a.who || ""), q: () => "What do they use or do instead today?", ph: "A rival, a habit, a workaround…", sample: "A cheap moisturiser with SPF 15." },
  { k: "job", label: "Job", sec: "ad", type: "pick", q: (a, kit) => "What should this ad mostly do?", chips: (a) => [`Make ${name(a, null)} famous`, "Get them considering", "Sell now"], sample: "Make Dhoop famous" },
  { k: "where", label: "Where", sec: "ad", type: "multi", q: () => "Where will it run? Pick all that apply.", chips: () => ["Instagram Reels · 15–30s", "YouTube Shorts · 15s", "YouTube bumper · 6s", "YouTube · 30s", "Facebook feed", "TV / OTT · 30s"], sample: "Instagram Reels · 15–30s + YouTube Shorts · 15s" },
  { k: "sound", label: "Sound", sec: "ad", type: "pick", law: "Picture superiority", why: "Most Reels, Shorts and feeds play on mute, and people remember pictures better than words anyway.", when: (a) => /reels|shorts|feed/i.test(a.where || ""), q: () => "Should it work with the sound off?", chips: () => ["Yes, sound-off first", "No, it's music-led", "Both"], sample: "Yes, sound-off first" },
  { k: "claims", label: "True claims", sec: "ad", type: "open", q: () => "What's true about the product that you can prove? Numbers, ingredients, price, an offer. I'll use only these.", ph: "e.g. SPF 50, ₹199…", sample: "SPF 50, ₹199, sweat-proof for 4 hours.", after: () => "Good. I won't add anything you didn't give me." },
  { k: "lead", label: "Leads with", sec: "ad", type: "pick", law: "One ad, one message", why: "In 15 to 20 seconds, a second idea mostly costs you the first.", when: (a) => splitClaims(a.claims || "").length > 1, q: (a) => `That's ${splitClaims(a.claims).length} claims. Which one should lead?`, chips: (a) => [...splitClaims(a.claims).slice(0, 4), "Pick per take"], sample: "Sweat-proof for 4 hours" },
];
const EXTRA_QS: Q[] = [
  { k: "end", label: "Ends on", sec: "extra", type: "pick", law: "Peak-end rule", why: "People remember the high point and the ending most.", q: () => "What should they feel in the very last second?", chips: () => ["Amused", "Proud", "Relieved", "Like they belong"], sample: "Amused" },
  { k: "never", label: "Never", sec: "extra", type: "open", q: (a, kit) => `Anything ${name(a, kit)} must never say or show?`, ph: "Words, claims, visuals to keep out…", sample: "No fairness talk. No before/after shots." },
];

type Line = { id: number; kind: "bot" | "user" | "divider" | "scan" | "typing"; text?: string; q?: Q };
type Phase = "chat" | "run" | "results";
type Step = { label: string; detail: string; state: "wait" | "doing" | "done" | "fail"; ct?: string };

function loadKit(): Kit | null { try { const k = localStorage.getItem("fastcut.kit"); return k ? JSON.parse(k) : null; } catch { return null; } }
function saveKit(k: Kit) { try { localStorage.setItem("fastcut.kit", JSON.stringify(k)); } catch { /* private mode */ } }

export default function AdsFlow() {
  const [kit, setKit] = useState<Kit | null>(null);
  const [ready, setReady] = useState(false);
  const [answers, setAnswers] = useState<A>({});
  const [extra, setExtra] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false); // typing indicator / waiting before next question
  const [sel, setSel] = useState<string[]>([]);
  const [other, setOther] = useState(false);
  const [input, setInput] = useState("");
  const [scan, setScan] = useState<ScanView | null | undefined>(undefined); // undefined = not looked up yet
  const [phase, setPhase] = useState<Phase>("chat");
  const [steps, setSteps] = useState<Step[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ summary: SummaryView; takes: TakeView[] } | null>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idRef = useRef(0);
  const autoRef = useRef(false);
  const [fixes, setFixes] = useState<{ title: string; fixes: string[] } | null>(null);

  const list = useMemo(() => [...(kit ? [] : BRAND_QS), ...AD_QS, ...(extra ? EXTRA_QS : [])], [kit, extra]);
  const nextQ = useMemo(() => list.find((q) => !(q.k in answers) && (!q.when || q.when(answers))), [list, answers]);
  const active = list.filter((q) => q.sec !== "extra" && (!q.when || q.when(answers)));
  const asked = Object.keys(answers).length;
  const roomForExtra = Math.max(0, Math.min(2, 15 - active.length));

  const push = (l: Omit<Line, "id">) => setLines((x) => [...x, { ...l, id: ++idRef.current }]);

  // boot: brand kit from this browser, and a saved result if there is one
  useEffect(() => {
    const k = loadKit();
    setKit(k);
    try { const f = localStorage.getItem("fastcut.fixes"); if (f) setFixes(JSON.parse(f)); } catch { /* ignore */ }
    try { const r = localStorage.getItem("fastcut.last"); if (r) { const p = JSON.parse(r); if (p?.takes?.length) { setResult(p.result ?? p); } } } catch { /* ignore */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || lines.length) return;
    push({ kind: "bot", text: kit ? `Using the ${kit.name} brand kit saved in this browser. Straight to the ad.` : "Hi, I'm Fastcut. First time here, so I'll start with four questions about the brand and save them as your brand kit. Next time we go straight to the ad." });
    if (fixes) push({ kind: "bot", text: `I'm bringing the ${fixes.fixes.length} fixes from your test of "${fixes.title}". Every take will apply them: ${fixes.fixes.join(" · ")}` });
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // ask the next question
  const lastAsked = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || phase !== "chat" || busy || !nextQ || lastAsked.current === nextQ.k) return;
    lastAsked.current = nextQ.k;
    setBusy(true);
    const prevSec = [...lines].reverse().find((l) => l.q)?.q?.sec;
    if (nextQ.sec !== prevSec) push({ kind: "divider", text: nextQ.sec === "brand" ? "The brand · asked once" : nextQ.sec === "extra" ? "A few more, for sharper takes" : "This ad" });
    push({ kind: "typing" });
    setTimeout(() => {
      setLines((x) => x.filter((l) => l.kind !== "typing"));
      push({ kind: "bot", q: nextQ });
      setSel([]); setOther(false); setBusy(false);
      if (nextQ.type === "open") setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
    }, autoRef.current ? 150 : 550);
  }, [ready, phase, busy, nextQ, lines]);

  useEffect(() => { chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight }); }, [lines, scan]);

  async function lookUpCategory(text: string) {
    try {
      const r = await fetch("/api/ads/category", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const d = await r.json();
      setScan(d.scan ?? null);
    } catch { setScan(null); }
  }

  function answer(text: string) {
    const q = nextQ;
    if (!q || !text.trim()) return;
    const a = { ...answers, [q.k]: text.trim() };
    push({ kind: "user", text: text.trim() });
    setAnswers(a);
    setInput(""); setSel([]); setOther(false);
    if (q.k === "assets") {
      const k: Kit = { name: (a.brand || "").split(/[\s,.]/)[0] || "Your brand", about: a.brand, market: a.market, size: a.size, assets: a.assets };
      saveKit(k);
    }
    if (q.k === "for") { push({ kind: "scan" }); lookUpCategory(`${kit?.about ?? a.brand ?? ""} ${a.for}`); }
    const after = q.after?.(a);
    if (after) { setBusy(true); setTimeout(() => { push({ kind: "bot", text: after }); setBusy(false); }, autoRef.current ? 100 : 400); }
  }

  function send() {
    if (!nextQ) return;
    if (nextQ.type === "multi") { const parts = [...sel]; if (input.trim()) parts.push(input.trim()); if (parts.length) answer(parts.join(" + ")); }
    else if (input.trim()) answer(input);
  }

  const [, setAuto] = useState(false);
  function sample() { autoRef.current = true; setAuto(true); }
  // the sample brief answers one question at a time, as if typed
  useEffect(() => {
    if (!autoRef.current || busy || !nextQ || phase !== "chat") return;
    const last = lines[lines.length - 1];
    if (last?.q?.k !== nextQ.k) return;
    const t = setTimeout(() => answer(nextQ.sample), 350);
    return () => clearTimeout(t);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  function startOver() {
    autoRef.current = false; setAuto(false); lastAsked.current = null;
    setAnswers({}); setExtra(false); setLines([]); setScan(undefined); setError(null); setPhase("chat");
    setTimeout(() => push({ kind: "bot", text: kit ? `Using the ${kit.name} brand kit saved in this browser. Straight to the ad.` : "Hi, I'm Fastcut. First, four questions about the brand." }), 0);
  }
  function forgetKit() { try { localStorage.removeItem("fastcut.kit"); } catch { /* ignore */ } setKit(null); setTimeout(startOver, 0); }

  function brief() {
    const k = kit ?? { name: (answers.brand || "").split(/[\s,.]/)[0], about: answers.brand, market: answers.market, size: answers.size, assets: answers.assets };
    return {
      brand: { name: k.name, about: k.about, market: k.market, size: k.size, assets: k.assets },
      ad: { for: answers.for, who: answers.who, moment: answers.moment, barrier: answers.barrier, instead: answers.instead, job: answers.job, where: (answers.where || "").split(" + "), sound: answers.sound, claims: answers.claims, lead: answers.lead, end: answers.end, never: answers.never, fixes: fixes?.fixes },
    };
  }

  async function run() {
    autoRef.current = false;
    setPhase("run"); setError(null);
    window.scrollTo({ top: 0 });
    const s: Step[] = [
      { label: "Reading your brief", detail: `${asked} answers`, state: "done" },
      { label: "Reading the category's live ads", detail: "D2C, household and emerging brands, from the Meta Ad Library", state: "doing" },
      { label: "Working out what everyone repeats", detail: "Five points, and the clichés every take must avoid", state: "wait" },
      { label: "Picking principles and writing brand builders", detail: "Showmanship-led takes, second by second", state: "wait" },
      { label: "Writing sellers", detail: "Salesmanship-led takes, second by second", state: "wait" },
      { label: "Checking each take against the laws", detail: "Brand in 2 seconds · works on mute · no cliché slipped back in", state: "wait" },
    ];
    const set = (i: number, p: Partial<Step>) => { s[i] = { ...s[i], ...p }; setSteps([...s]); };
    setSteps([...s]);
    const b = brief();
    try {
      let sc = scan;
      if (sc === undefined) { const r = await fetch("/api/ads/category", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: `${b.brand.about} ${b.ad.for}` }) }); sc = (await r.json()).scan ?? null; setScan(sc); }
      set(1, { state: "done", ct: sc ? `${sc.total_ads} ads · ${sc.brands.length} brands` : "no saved scan", detail: sc ? sc.brands.map((x) => x.name).join(", ") : "This category hasn't been scanned yet; writing from general category knowledge." });
      set(2, { state: "doing" });
      const r1 = await fetch("/api/ads/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brief: b }) });
      const d1 = await r1.json();
      if (!r1.ok) throw new Error(d1.error === "busy" ? "Every AI provider is busy right now. Try again in a minute." : d1.error || "The category read failed.");
      set(2, { state: "done", ct: `${d1.summary.cliches.length} cut` });
      set(3, { state: "doing" }); set(4, { state: "doing" });
      const r2 = await fetch("/api/ads/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brief: b, summary: d1.summary }) });
      const d2 = await r2.json();
      if (!r2.ok) throw new Error(d2.error === "busy" ? "Every AI provider is busy right now. Try again in a minute." : d2.error || "Writing failed.");
      const takes: TakeView[] = d2.takes;
      set(3, { state: "done", ct: `${takes.filter((t) => t.mode === "builder").length} takes` });
      set(4, { state: "done", ct: `${takes.filter((t) => t.mode === "seller").length} takes` });
      set(5, { state: "done", ct: `${takes.length} / ${takes.length}` });
      const res = { summary: d1.summary as SummaryView, takes, scan: sc, brief: b, answers };
      setResult(res as never);
      try { localStorage.setItem("fastcut.last", JSON.stringify(res)); localStorage.removeItem("fastcut.fixes"); } catch { /* too big or private mode */ }
      setTimeout(() => { setPhase("results"); window.scrollTo({ top: 0 }); }, 900);
    } catch (e) {
      const i = s.findIndex((x) => x.state === "doing");
      if (i >= 0) set(i, { state: "fail" });
      setError((e as Error).message);
    }
  }

  if (!ready) return null;

  if (phase === "results" && result) {
    const r = result as unknown as { summary: SummaryView; takes: TakeView[]; scan: ScanView | null; brief: ReturnType<typeof brief>; answers: A };
    return <Results summary={r.summary} takes={r.takes} scan={r.scan ?? null} brief={r.brief} answers={r.answers}
      labels={Object.fromEntries([...BRAND_QS, ...AD_QS, ...EXTRA_QS].map((q) => [q.k, { label: q.label, law: q.law }]))}
      onEdit={() => setPhase("chat")} onAgain={run} />;
  }

  if (phase === "run") {
    return (
      <div>
        <SectionIntro title="Write ads" steps={["Brief done.", "Reading your category and writing. About a minute.", "Flip, read and export your takes."]} />
        <div className="run">
          <div className="stage"><Croc live /></div>
          <div>
            <span className="lbl">Your brief is in</span>
            <h2>Writing your takes.</h2>
            <p className="sub" style={{ marginBottom: 0 }}>This is the part a general AI skips: reading the category before writing a word. It takes about a minute.</p>
            <ul className="steps">
              {steps.map((s, i) => <li key={i} className={s.state}><span className="ic" /><span><b>{s.label}</b><small>{s.detail}</small></span><span className="ct">{s.ct}</span></li>)}
            </ul>
            {error && <div className="errbox"><b>That didn&apos;t work.</b> {error}<div style={{ display: "flex", gap: 8, marginTop: 10 }}><button className="btn acc" onClick={run}>Try again</button><button className="btn" onClick={() => setPhase("chat")}>Back to the brief</button></div></div>}
          </div>
        </div>
      </div>
    );
  }

  // ---------- chat ----------
  const fields = list.filter((q) => !q.when || q.when(answers) || q.k in answers);
  const need = active.length;
  const pct = Math.min(100, Math.round((active.filter((q) => q.k in answers).length / need) * 100));
  const meter = pct < 35 ? "Thin: takes would be generic." : pct < 70 ? "Getting there." : pct < 100 ? "Nearly enough to write well." : extra ? "Sharp." : "Enough to write well.";
  const pendingLine = [...lines].reverse().find((l) => l.q);
  const isPending = (l: Line) => l.q && nextQ && l.q.k === nextQ.k && l.id === pendingLine?.id && !busy;
  const openMode = nextQ && !busy && (nextQ.type === "open" || other);

  return (
    <>
    <SectionIntro title="Write ads" time="About 3 minutes"
      steps={["Answer Fastcut's questions below. Most are a tap.", "It reads your category and writes.", "Flip, read and export your takes."]} />
    <div className="intake">
      <div className="card chat" ref={chatRef}>
        <div className="chathead">
          <span>{nextQ ? `Question ${asked + 1} of ${extra ? asked + list.filter((q) => !(q.k in answers) && (!q.when || q.when(answers))).length : `about ${need}`} · never more than 15` : `${asked} answers · brief complete`}</span>
          <span><button onClick={sample}>Try a sample brief</button> · <button onClick={startOver}>Start over</button>{kit && <> · <button onClick={forgetKit}>New brand</button></>}</span>
        </div>
        {lines.map((l) => {
          if (l.kind === "divider") return <div key={l.id} className="divider">{l.text}</div>;
          if (l.kind === "typing") return <div key={l.id} className="typing"><i /><i /><i /></div>;
          if (l.kind === "user") return <div key={l.id} className="a">{l.text}</div>;
          if (l.kind === "scan") {
            if (scan === undefined) return <div key={l.id} className="scanning"><span className="spin" /><span>Finding this category&apos;s most visible brands…</span></div>;
            if (scan === null) return <div key={l.id} className="scanning none"><span className="spin" /><span>I haven&apos;t scanned this category yet, so I&apos;ll write from what I know of it and say so on the results.</span></div>;
            return <div key={l.id} className="scanning ok"><span className="spin" /><span>Found {scan.total_ads} live ads from {scan.brands.length} brands ({scan.brands.map((b) => b.name).join(", ")}). I&apos;ll read them before writing.</span></div>;
          }
          const q = l.q;
          const pend = isPending(l);
          return (
            <div key={l.id}>
              <div className="who"><Croc />Fastcut</div>
              <div className="q">
                {q ? q.q(answers, kit) : l.text}
                {q?.law && <div className="because"><b>Follow-up · {q.law}</b><span>{q.why}</span></div>}
                {q && q.type === "open" && pend && <div className="open">Type your answer below</div>}
                {q && q.type !== "open" && (
                  <div className="chips">
                    {q.chips!(answers).map((c) => (
                      <button key={c} className={`chip ${sel.includes(c) ? "on" : ""}`} disabled={!pend}
                        onClick={() => { if (q.type === "multi") setSel((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c])); else answer(c); }}>{c}</button>
                    ))}
                    <button className={`chip other ${other && pend ? "on" : ""}`} disabled={!pend} onClick={() => { setOther(true); setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 30); }}>Other…</button>
                    {q.type === "multi" && <button className="chip done" disabled={!pend} onClick={send}>Done →</button>}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {!nextQ && !busy && (
          <div className="donecard">
            {!extra && roomForExtra > 0 ? (
              <><h4>That&apos;s enough to write well.</h4><p>Better briefs make better ads, though. {roomForExtra} more question{roomForExtra > 1 ? "s" : ""}, about a minute, sharpen the endings and keep out anything off-brand.</p>
                <div className="bb"><button className="btn acc" onClick={run}>Write my takes →</button><button className="btn" onClick={() => setExtra(true)}>Answer {roomForExtra} more</button></div></>
            ) : (
              <><h4>Brief complete.</h4><p>Fastcut has everything it needs.</p><div className="bb"><button className="btn acc" onClick={run}>Write my takes →</button></div></>
            )}
          </div>
        )}
        <div className={`composer ${openMode ? "ask" : ""}`}>
          <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(); }}
            placeholder={openMode ? (nextQ?.type === "open" ? nextQ.ph || "Type your answer…" : "Type your own answer…") : "Type, or tap a suggestion…"} />
          <button className="btn pri" onClick={send}>Send</button>
        </div>
      </div>
      <div className="card brief">
        <h3>The brief</h3>
        <p style={{ color: "var(--mute)", fontSize: 13, margin: "2px 0 6px" }}>Fills in as you answer.</p>
        <div className="briefsec">Brand kit · saved in this browser</div>
        <dl>
          {kit ? (["about", "market", "size", "assets"] as const).map((f) => <div className="row" key={f}><dt>{({ about: "Brand", market: "Market", size: "Size", assets: "Recognised by" })[f]}</dt><dd>{kit[f]}</dd></div>)
            : BRAND_QS.map((q) => <div className="row" key={q.k}><dt>{q.label}</dt><dd className={answers[q.k] ? "" : "e"}>{answers[q.k] || "—"}{q.law && answers[q.k] && <span className="fu">follow-up</span>}</dd></div>)}
        </dl>
        <div className="briefsec">This ad</div>
        <dl>
          {fields.filter((q) => q.sec !== "brand").map((q) => <div className="row" key={q.k}><dt>{q.label}</dt><dd className={answers[q.k] ? "" : "e"}>{answers[q.k] || "—"}{q.law && answers[q.k] && <span className="fu">follow-up</span>}</dd></div>)}
        </dl>
        <div className="meter"><div className="bar"><i style={{ width: `${pct}%`, background: pct >= 100 ? "var(--good)" : "var(--warn)" }} /></div><p>{meter}</p></div>
        {result && <button className="btn" style={{ width: "100%", marginTop: 12 }} onClick={() => setPhase("results")}>See your last takes</button>}
      </div>
    </div>
    </>
  );
}
