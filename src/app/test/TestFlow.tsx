"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import SectionIntro from "@/components/SectionIntro";
import Croc from "@/components/Croc";
import { loadKit } from "@/components/chat/brand";

type Report = {
  verdict: string; why: string; score: number; length: number; brand_first: number | null;
  laws: { name: string; score: number; evidence: string; fix: string }[];
  moments: { t: string; quote: string; what: string; tag: "lost" | "drifting" | "won" }[];
  feeling: number[]; flags: { t: number; text: string; bad: boolean }[];
  gut: { ans: "yes" | "partly" | "no"; detail: string; fix: string }[]; fixes: string[];
  viewers: { group: string; count: number; quote: string }[]; objection: string;
  rival: { brand: string; score: number; brand_first: number | null; feeling: string; wins: string } | null;
  ours: { feeling: string; wins: string }; log: { date: string };
};
type Take = { id: string; title: string; length: number; platform: string; seconds: { s: number; picture: string; sound: string; text: string }[] };
type RivalAd = { brand: string; text: string; days: number | null; format: string };

const GUT = ["Did I know whose ad it was within two seconds?", "Was it different from other ads in the category?", "Did it show me, or tell me?", "Did it make me feel something?", "Was it about one thing?"];
const GUT_LAW = ["Brand early", "Distinctiveness", "Picture superiority", "Emotion · peak-end", "One message"];
const JOBS = ["Make it famous", "Get considered", "Sell now"];
const PLATFORMS = ["YouTube · 30s", "Instagram Reels", "YouTube Shorts", "TV / OTT", "Facebook feed"];

export default function TestFlow() {
  const [mode, setMode] = useState<"yt" | "script" | "take">("yt");
  const [url, setUrl] = useState("");
  const [video, setVideo] = useState<{ id: string; title: string; author: string; thumb: string; transcript: string | null } | null>(null);
  const [finding, setFinding] = useState(false);
  const [script, setScript] = useState("");
  const [takes, setTakes] = useState<Take[]>([]);
  const [take, setTake] = useState<string | null>(null);
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [job, setJob] = useState(JOBS[0]);
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [rivals, setRivals] = useState<RivalAd[]>([]);
  const [rival, setRival] = useState<number | null>(null);
  const [phase, setPhase] = useState<"in" | "run" | "report">("in");
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cliches, setCliches] = useState<string[]>([]);

  useEffect(() => {
    const k = loadKit();
    if (k) { setBrand(k.name); setCategory(k.about); }
    try {
      const last = JSON.parse(localStorage.getItem("fastcut.last") || "null");
      if (last?.takes) setTakes(last.takes);
      if (last?.summary?.cliches) setCliches(last.summary.cliches);
      const r = JSON.parse(localStorage.getItem("fastcut.report") || "null");
      if (r) setReport(r);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => { // rival ads from the saved category scan
    if (category.trim().length < 4) { setRivals([]); return; }
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/ads/category", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: category }) });
        const d = await r.json();
        const ads: RivalAd[] = (d.scan?.brands ?? []).filter((b: { name: string }) => b.name.toLowerCase() !== brand.toLowerCase())
          .flatMap((b: { name: string; samples: { text: string; days: number | null; format: string }[] }) => b.samples.slice(0, 1).map((s) => ({ brand: b.name, text: s.text, days: s.days, format: s.format })));
        setRivals(ads.slice(0, 6)); setRival(ads.length ? 0 : null);
      } catch { setRivals([]); }
    }, 500);
    return () => clearTimeout(t);
  }, [category, brand]);

  async function fetchVideo() {
    setError(null); setFinding(true);
    const r = await fetch("/api/test/video", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
    const d = await r.json();
    setFinding(false);
    if (!r.ok) { setError(d.error); setVideo(null); return; }
    setVideo(d); if (!brand) setBrand(d.author);
    if (d.transcript) setScript(d.transcript);
  }

  function chosenScript(): { title: string; text: string } {
    if (mode === "take") {
      const t = takes.find((x) => x.id === take);
      return t ? { title: t.title, text: t.seconds.map((x) => `${x.s}s  ${x.picture}${x.sound ? ` | Sound: ${x.sound}` : ""}${x.text ? ` | On screen: ${x.text}` : ""}`).join("\n") } : { title: "", text: "" };
    }
    return { title: mode === "yt" ? video?.title ?? "YouTube ad" : "Pasted script", text: script };
  }

  async function run() {
    const s = chosenScript();
    if (s.text.trim().length < 40) { setError(mode === "yt" ? "Paste the video's transcript first (under the video: ⋯ → Show transcript)." : "Add the script first."); return; }
    setError(null); setPhase("run"); window.scrollTo({ top: 0 });
    const rv = rival !== null ? rivals[rival] : null;
    try {
      const r = await fetch("/api/test/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        title: s.title, script: s.text, brand: brand || "the brand", category: category || "unknown", job, platform: mode === "take" ? (takes.find((x) => x.id === take)?.platform ?? platform) : platform,
        rival: rv ? { brand: rv.brand, text: rv.text } : null, cliches }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error === "busy" ? "Every AI provider is busy right now. Try again in a minute." : d.error || "The test failed.");
      setReport({ ...d.report, _title: s.title, _brand: brand, _platform: platform, _job: job, _rival: rv } as Report);
      try { localStorage.setItem("fastcut.report", JSON.stringify({ ...d.report, _title: s.title, _brand: brand, _platform: platform, _job: job, _rival: rv })); } catch { /* ignore */ }
      setPhase("report");
    } catch (e) { setError((e as Error).message); }
  }

  if (phase === "run") return (
    <div>
      <SectionIntro title="Test an ad" steps={["The ad.", "Watching it the way a busy viewer would. About 20 seconds.", "The report."]} />
      <div className="run"><div className="stage"><Croc live /></div>
        <div><span className="lbl">Testing</span><h2>Watching it the way a busy viewer would.</h2>
          <ul className="steps">{["Reading it second by second", "Checking 15 laws, weighted for the job", "12 simulated viewers watch it once, cold", rival !== null ? "Testing the rival the same way" : ""].filter(Boolean).map((x) => <li key={x} className={error ? "" : "doing"}><span className="ic" /><span><b>{x}</b></span><span /></li>)}</ul>
          {error && <div className="errbox"><b>That didn&apos;t work.</b> {error}<div style={{ display: "flex", gap: 8, marginTop: 10 }}><button className="btn acc" onClick={run}>Try again</button><button className="btn" onClick={() => setPhase("in")}>Back</button></div></div>}
        </div></div>
    </div>
  );

  if (phase === "report" && report) return <ReportView r={report as Report & { _title?: string; _brand?: string; _platform?: string; _job?: string; _rival?: RivalAd | null }} onBack={() => setPhase("in")} />;

  return (
    <>
      <SectionIntro title="Test an ad" time="About 2 minutes" steps={["Add the ad: a YouTube link, a script, or one of your takes.", "Say what it was meant to do.", "Get the score, where it loses people, and three fixes."]} />
      <div className="testin">
        <div className="card drop">
          <div className="soonnote"><b>Reads the words, not the pictures (yet).</b> This build tests the script or transcript and its timecodes. Reading the video frame by frame, so on-screen brand cues count too, is coming next.</div>
          <span className="lbl">1 · The ad</span>
          <div className="seg"><button className={mode === "yt" ? "on" : ""} onClick={() => setMode("yt")}>YouTube link</button><button className={mode === "script" ? "on" : ""} onClick={() => setMode("script")}>Paste a script</button><button className={mode === "take" ? "on" : ""} onClick={() => setMode("take")}>One of my takes</button></div>
          {mode === "yt" && <>
            <div className="url"><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" onKeyDown={(e) => e.key === "Enter" && fetchVideo()} /><button className="btn pri" onClick={fetchVideo} disabled={finding}>{finding ? "Reading…" : "Find it"}</button></div>
            {video && <div className="vid"><img src={video.thumb} alt="" /><div><b>{video.title}</b><small>{video.author}</small></div></div>}
            {video?.transcript ? <p className="hint">Transcript read from YouTube, with timecodes. Edit it if you like: adding what&apos;s on screen helps the test.</p>
              : <p className="hint">{video ? "This video's transcript couldn't be read. " : "Fastcut reads the transcript for you. If it can't, "}Paste it here: under the video, click <b>⋯ → Show transcript</b>, select it and copy.</p>}
            <textarea className="paste" value={script} onChange={(e) => setScript(e.target.value)} placeholder={"0:00 …\n0:03 …"} />
          </>}
          {mode === "script" && <textarea className="paste" value={script} onChange={(e) => setScript(e.target.value)} placeholder={"0-3s  Beach. A model walks out of the sea.\n3-8s  VO: \"This summer, say no to white cast.\"\n…"} />}
          {mode === "take" && (takes.length ? <div style={{ marginTop: 6 }}>{takes.map((t) => <button key={t.id} className={`chip ${take === t.id ? "on" : ""}`} onClick={() => setTake(t.id)}>{t.id} · {t.title}</button>)}</div>
            : <p className="hint">No takes yet. <Link href="/ads" style={{ textDecoration: "underline" }}>Write some first</Link>.</p>)}
        </div>
        <div className="card brief">
          <span className="lbl">2 · Whose ad, and what was it for?</span>
          <dl style={{ marginTop: 10 }}>
            <div className="row"><dt>Brand</dt><dd><input className="inl" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Brand name" /></dd></div>
            <div className="row"><dt>Category</dt><dd><input className="inl" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. sunscreen" /></dd></div>
            <div className="row"><dt>Meant to</dt><dd>{JOBS.map((j) => <button key={j} className={`chip ${job === j ? "on" : ""}`} onClick={() => setJob(j)}>{j}</button>)}<div className="hint">The score is weighted for this job.</div></dd></div>
            {mode !== "take" && <div className="row"><dt>Runs on</dt><dd>{PLATFORMS.map((p) => <button key={p} className={`chip ${platform === p ? "on" : ""}`} onClick={() => setPlatform(p)}>{p}</button>)}</dd></div>}
            <div className="row"><dt>Run alongside</dt><dd>
              <span className="hint" style={{ display: "block", marginBottom: 6 }}>Optional: one rival ad, tested the same way.</span>
              {rivals.length ? rivals.map((x, i) => <button key={i} className={`chip ${rival === i ? "on" : ""}`} title={x.text} onClick={() => setRival(i)}>{x.brand} · {x.text.slice(0, 28)}…</button>) : <span className="hint">No saved scan for this category yet.</span>}
              <button className={`chip ${rival === null ? "on" : ""}`} onClick={() => setRival(null)}>No rival</button></dd></div>
          </dl>
          {error && <p className="hint" style={{ color: "var(--bad)" }}>{error}</p>}
          <button className="btn acc" style={{ width: "100%", marginTop: 14 }} onClick={run}>Test this ad</button>
          {report && <button className="btn" style={{ width: "100%", marginTop: 8 }} onClick={() => setPhase("report")}>See the last report</button>}
        </div>
      </div>
    </>
  );
}

function ReportView({ r, onBack }: { r: Report & { _title?: string; _brand?: string; _platform?: string; _job?: string; _rival?: RivalAd | null }; onBack: () => void }) {
  const zone = r.score < 5 ? "Rethink it" : r.score <= 7 ? "Fixable" : "Ready to run";
  const pts = r.feeling.length ? r.feeling : [50];
  const path = pts.map((v, i) => `${i === 0 ? "M" : "L"}${(i / Math.max(1, pts.length - 1)) * 600} ${96 - (v / 100) * 80}`).join(" ");
  const bf = r.brand_first;
  return (
    <div>
      <SectionIntro title="Test an ad" steps={["The ad.", "The job.", "The report: the verdict first, the three fixes on the right."]} />
      <div className="report">
        <div className="card verdict">
          <span className="lbl">{r._brand} · &quot;{r._title}&quot; · {r._platform} · tested as: {r._job}</span>
          <div className="vhead">
            <div><div className="t1">{r.verdict}</div><p className="vsum">{r.why}</p></div>
            <div className="gauge"><div className="gnum">{r.score.toFixed(1)}<small>/10</small></div><div className="gbar"><i style={{ left: `${r.score * 10}%` }} /></div><div className="gzones"><span>Rethink</span><span>Fix</span><span>Ready</span></div><div className="hint" style={{ marginTop: 4 }}>{zone}</div></div>
          </div>

          {r.moments.length > 0 && <><div className="lbl" style={{ margin: "24px 0 10px" }}>The ad, the way a busy viewer meets it</div>
            <div className="moments">{r.moments.map((m, i) => <div key={i} className={`mo ${m.tag === "lost" ? "bad" : m.tag === "drifting" ? "mid" : "good"}`}><span className="mt">{m.t}</span><b>&quot;{m.quote}&quot;</b><p>{m.what}</p><span className="tagm">{m.tag === "lost" ? "Lost them" : m.tag === "drifting" ? "Drifting" : "Won them"}</span></div>)}</div></>}

          <div className="lbl" style={{ margin: "24px 0 4px" }}>Where attention rises and falls</div>
          <div className="tl">
            {bf !== null && <div className="b" style={{ left: `${Math.min(100, (bf / r.length) * 100)}%`, width: `${Math.max(0, 100 - (bf / r.length) * 100)}%` }} />}
            <svg viewBox="0 0 600 96" preserveAspectRatio="none"><path d={path} fill="none" stroke="#ff6a2b" strokeWidth="3" vectorEffect="non-scaling-stroke" /></svg>
            {r.flags.map((f, i) => <span key={i} className={`flag ${f.bad ? "" : "y"}`} style={{ left: `${Math.min(80, (f.t / r.length) * 100)}%`, top: 8 + i * 24 }}>{f.text}</span>)}
          </div>
          <div className="ticks">{[0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => <span key={x}>{Math.round(x * r.length)}s</span>)}</div>
          <p className="note">Orange line: how much it makes people feel. Yellow band: from the moment the brand first appears{bf === null ? " (it never clearly does)" : ""}.</p>

          {r.gut.length > 0 && <><div className="lbl" style={{ margin: "24px 0 4px" }}>Five questions the gut asks in the first few seconds</div>
            {r.gut.map((g, i) => <div className="gq" key={i}><span className={`ans ${g.ans === "partly" ? "part" : g.ans}`}>{g.ans === "yes" ? "Yes" : g.ans === "no" ? "No" : "Partly"}</span><div><b>{GUT[i]}</b><small>{GUT_LAW[i]}</small></div><p>{g.detail} <em>{g.fix}</em></p></div>)}</>}

          {r.rival && <><div className="lbl" style={{ margin: "24px 0 8px" }}>Next to one rival</div>
            <div className="vs"><div><span className="lbl">Yours · {r._title}</span><div className="num">{r.score.toFixed(1)}<small> / 10</small></div><p className="hint">Brand at {bf === null ? "never" : `0:${String(bf).padStart(2, "0")}`} · {r.ours.feeling}</p><p className="hint">Wins on: {r.ours.wins}</p></div>
              <div><span className="lbl">{r.rival.brand} · their live ad</span><div className="num">{r.rival.score.toFixed(1)}<small> / 10</small></div><p className="hint">Brand at {r.rival.brand_first === null ? "never" : `0:${String(r.rival.brand_first).padStart(2, "0")}`} · {r.rival.feeling}</p><p className="hint">Wins on: {r.rival.wins}</p></div></div>
            {r._rival && <p className="note">Their ad is read from its Ad Library copy only (&quot;{r._rival.text}&quot;), not the full video, so treat their score as rough.</p>}</>}

          <details className="hw" style={{ marginTop: 18, background: "var(--bg)", border: 0 }}><summary><b style={{ fontSize: 16 }}>Law by law</b><span>{r.laws.length} laws, marked 0–2</span></summary><div className="bd">
            {r.laws.map((l) => <div className="lawrow" key={l.name}><b>{l.name}</b><span className="s">{[0, 1].map((i) => <i key={i} className={l.score > i ? (l.score === 2 ? "g" : "y") : l.score === 0 && i === 0 ? "r" : ""} />)}</span><span className="ev">{l.evidence}</span><span className="fx">{l.fix}</span></div>)}
          </div></details>
          <details className="hw" style={{ background: "var(--bg)", border: 0 }}><summary><b style={{ fontSize: 16 }}>How the score works</b><span>in two lines</span></summary><div className="bd" style={{ fontSize: 14, color: "#444" }}>
            <p>Fastcut marks the ad against 15 laws about how the fast mind notices, feels and remembers, and weights them for the job you picked. Under 5: rethink it. 5 to 7: fixable. Over 7: ready to run. A rival is scored the same way.</p></div></details>
        </div>
        <div className="side">
          <div className="card fixes"><span className="lbl" style={{ color: "#999" }}>The three fixes that matter</span><ol>{r.fixes.map((f, i) => <li key={i}>{f}</li>)}</ol><Link className="btn acc" href="/ads" style={{ width: "100%" }} onClick={() => { try { localStorage.setItem("fastcut.fixes", JSON.stringify({ title: r._title, fixes: r.fixes })); } catch { /* ignore */ } }}>Rewrite with these fixes →</Link></div>
          <div className="card viewers"><span className="lbl">How 12 simulated viewers reacted</span>
            {r.viewers.map((v) => <div className="vq" key={v.group}><div className="p">{v.group} · {v.count} of 12</div>&quot;{v.quote}&quot;</div>)}
            {r.objection && <div className="vq"><div className="p">Top objection</div>&quot;{r.objection}&quot;</div>}</div>
          <p className="caveat">A pre-screen, not a sales forecast: use it to compare and improve ads before real testing. This build reads the words and timecodes only, not the pictures; frame-by-frame reading is coming next. Tested {r.log?.date}.</p>
          <button className="btn" onClick={onBack}>← Test another</button>
        </div>
      </div>
      <div style={{ height: 60 }} />
    </div>
  );
}
