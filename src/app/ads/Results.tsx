"use client";
import { useEffect, useMemo, useRef, useState } from "react";

export type ScanView = {
  category: string; scanned: string; total_ads: number;
  brands: { name: string; kind: string; ads: number; library_url: string; longest: number; samples: { text: string; days: number | null; format: string; url: string }[] }[];
};
export type SummaryView = { live: boolean; saying: { head: string; detail: string }[]; cliches: string[]; unowned: { moments: string[]; feelings: string[] } };
export type TakeView = {
  id: string; title: string; logline: string; mode: "builder" | "seller"; length: number; platform: string; moment: string; unlike: string; feeling: string[];
  principles: { id: string; name: string; what: string; how: string }[];
  beats: { from: number; to: number; name: string; why: string }[];
  seconds: { s: number; picture: string; sound: string; text: string; brand: boolean }[];
};
type Brief = { brand: { name: string; about: string; market: string; size: string; assets: string }; ad: Record<string, unknown> };

const KIND: Record<string, string> = { d2c: "D2C", famous: "Household name", emerging: "Emerging", found: "Found live" };
const PALETTE = [["#f5c518", "#1a1505"], ["#13315c", "#f4f1ea"], ["#2f6b4f", "#eef6ef"], ["#c9412b", "#fff4ea"], ["#1d1f22", "#f5c518"], ["#f3b6c8", "#3a0f1d"], ["#e9e2d6", "#1c1c1c"]];

function beatAt(t: TakeView, s: number) { return t.beats.find((b) => s >= b.from && s <= b.to) ?? t.beats[t.beats.length - 1]; }

function csv(takes: TakeView[]) {
  const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [["Take", "Title", "Second", "Picture", "Sound / voice", "On-screen text", "Brand on screen", "Beat", "Principles"]];
  for (const t of takes) for (const r of t.seconds) rows.push([t.id, t.title, `${r.s}-${r.s + 1}s`, r.picture, r.sound, r.text, r.brand ? "Yes" : "No", beatAt(t, r.s)?.name ?? "", t.principles.map((p) => p.name).join("; ")]);
  const blob = new Blob(["﻿" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "fastcut-takes.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export default function Results({ summary, takes, scan, brief, answers, labels, onEdit, onAgain }: {
  summary: SummaryView; takes: TakeView[]; scan: ScanView | null; brief: Brief; answers: Record<string, string>;
  labels: Record<string, { label: string; law?: string }>; onEdit: () => void; onAgain: () => void;
}) {
  const [filter, setFilter] = useState<"all" | "builder" | "seller">("all");
  const [flipped, setFlipped] = useState<string | null>(null);
  const [open, setOpen] = useState<TakeView | null>(null);

  const science = useMemo(() => {
    const m = new Map<string, { name: string; what: string; uses: { take: string; how: string }[] }>();
    for (const t of takes) for (const p of t.principles) {
      const e = m.get(p.id) ?? { name: p.name, what: p.what, uses: [] };
      e.uses.push({ take: `${t.id} ${t.title}`, how: p.how });
      m.set(p.id, e);
    }
    return [...m.values()];
  }, [takes]);

  const shelf = (mode: "builder" | "seller", h: string, sub: string) => {
    const list = takes.filter((t) => t.mode === mode);
    if (!list.length || (filter !== "all" && filter !== mode)) return null;
    return (
      <div className="shelf"><h4>{h}<span>{sub}</span></h4>
        <div className="row-scroll">
          {list.map((t, k) => {
            const [bg, fg] = PALETTE[(Number(t.id) - 1) % PALETTE.length];
            return (
              <div className="tk" key={t.id} style={{ animationDelay: `${k * 0.07}s` }}>
                <div className={`flip ${flipped === t.id ? "on" : ""}`} onClick={() => setFlipped(flipped === t.id ? null : t.id)}>
                  <div className="fi">
                    <div className="poster" style={{ background: bg, color: fg }}>
                      <span className="slate" /><div className="k">Take {t.id}</div><div className="t">{t.title}</div><div className="c">{brief.brand.name} · {t.length}s</div>
                      <span className="shape" style={{ width: 90 + k * 20, height: 90 + k * 20, right: -30, top: `${30 + k * 10}%` }} />
                    </div>
                    <div className="back">
                      <span className="lbl">Take {t.id} · {t.length}s</span>
                      <p>{t.logline}</p>
                      {t.principles[0] && <span className="pr">{t.principles[0].name.split(" (")[0]}</span>}
                      <span style={{ color: "#ffc79f" }}>{t.unlike}</span>
                      <button className="btn acc" onClick={(e) => { e.stopPropagation(); setOpen(t); }}>Read it second by second →</button>
                    </div>
                  </div>
                </div>
                <div className="under"><b>{t.title}</b><span>{t.principles.map((p) => p.name.split(" (")[0]).join(" · ")}{t.feeling.length ? ` · ${t.feeling.join(" → ")}` : ""}</span></div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="intro"><b className="t">Write ads</b>
        <ol><li><i>✓</i>Brief</li><li><i>✓</i>Category read, takes written</li><li className="on"><i>3</i>Tap a poster to flip it. Open one to read it second by second.</li></ol></div>
      <div className="reshead">
        <div><div className="title">{takes.length} takes for {brief.brand.name}.</div>
          <p className="sub" style={{ marginBottom: 0 }}>{String(brief.ad.for)} · {(brief.ad.where as string[]).join(", ")} · none of them use the category&apos;s clichés.</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn" onClick={onEdit}>Edit the brief</button>
          <button className="btn" onClick={onAgain}>Write a new set</button>
          <button className="btn" onClick={() => csv(takes)}>Export CSV</button>
          <button className="btn pri" onClick={() => window.print()}>Export PDF</button>
        </div>
      </div>
      <div className="filters">
        {(["all", "builder", "seller"] as const).map((f) => <button key={f} className={`chip ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)}>{f === "all" ? `All ${takes.length}` : f === "builder" ? "Brand builders" : "Sellers"}</button>)}
      </div>
      <div className="reslay">
        <div>
          <div className="shelfnote"><span className="ar">↓</span><span>Each poster is a full ad. <b>Tap one to flip it</b> for the idea and the principle behind it, then <b>&quot;Read it second by second&quot;</b> for the whole script, shot by shot, with sound and on-screen text.</span></div>
          {shelf("builder", "Brand builders", "showmanship-led, for fame")}
          {shelf("seller", "Sellers", "salesmanship-led, for action")}
        </div>
        <aside className="talk">
          <span className="lbl" style={{ color: "#9a9a9a" }}>What the other brands are saying</span>
          <div className="tsub">{scan ? `${scan.total_ads} live ads · ${scan.brands.length} brands · ${["d2c", "famous", "emerging"].map((k) => `${scan.brands.filter((b) => b.kind === k).length} ${KIND[k].toLowerCase()}`).join(", ")}` : "No live scan for this category yet: from general category knowledge"}</div>
          <ol>{summary.saying.map((p, i) => <li key={i}><b>{p.head}.</b> {p.detail}</li>)}</ol>
          <div className="tso">So your takes go the other way: {summary.unowned.moments[0] ? `moments like ${summary.unowned.moments[0].toLowerCase()}, ` : ""}one claim shown, the brand in the first two seconds.</div>
        </aside>
      </div>

      <div className="hwtitle">How Fastcut got here</div>
      <p className="sub">Everything it did between your last answer and these takes. Open any part.</p>

      <details className="hw" open><summary><b>The science behind the takes</b><span>{science.length} behavioural principles, picked from your brief</span></summary><div className="bd">
        <div className="s1">Most ads are judged by <b>System 1</b>: the fast, automatic mind that notices, feels and decides in a second or two, before the slow, reasoning <b>System 2</b> gets involved. So every take is built for the fast mind first.</div>
        <div className="biases">{science.map((b) => (
          <div className="bias" key={b.name}><div><b>{b.name}</b><div className="what">{b.what}</div></div>
            <div className="here">{b.uses[0]?.how}<em>Used in {b.uses.map((u) => u.take).join(", ")}</em></div></div>))}</div>
      </div></details>

      <details className="hw"><summary><b>The category scan</b><span>{scan ? `${scan.brands.length} brands · ${scan.total_ads} live ads · Meta Ad Library · scanned ${scan.scanned}` : "not scanned yet"}</span></summary><div className="bd">
        {scan ? <div className="brands">{scan.brands.map((b) => (
          <div className="brand" key={b.name}>
            <div><h4>{b.name}<span className={`kind ${b.kind}`}>{KIND[b.kind] ?? b.kind}</span></h4><small>{b.ads} live ads · longest running {b.longest} days</small></div>
            {b.samples.map((s, i) => <a className="adline" key={i} href={s.url} target="_blank" rel="noreferrer"><div className="src"><span>{s.format} · {s.days ?? "?"} days</span><span>↗</span></div>{s.text}</a>)}
            <a className="note" href={b.library_url} target="_blank" rel="noreferrer" style={{ marginTop: 0, textDecoration: "underline" }}>All their ads in the Ad Library ↗</a>
          </div>))}</div>
          : <p>This category hasn&apos;t been scanned yet, so the five points come from general knowledge of the category, not live ads.</p>}
      </div></details>

      <details className="hw"><summary><b>What was cut</b><span>{summary.cliches.length} clichés no take is allowed to use</span></summary><div className="bd">
        <div className="cliche">{summary.cliches.map((c) => <s key={c}>{c}</s>)}</div>
        {(summary.unowned.moments.length > 0) && <p className="note">Nobody owns: {[...summary.unowned.moments, ...summary.unowned.feelings].join(" · ")}</p>}
      </div></details>

      <details className="hw"><summary><b>Your brief</b><span>{Object.keys(answers).length} answers</span></summary><div className="bd"><dl>
        {Object.entries(answers).map(([k, v]) => <div className="row" key={k}><dt>{labels[k]?.label ?? k}</dt><dd>{v}{labels[k]?.law && <span className="fu">follow-up · {labels[k].law}</span>}</dd></div>)}
      </dl></div></details>
      <div style={{ height: 70 }} />

      {open && <Viewer take={open} takes={takes} brand={brief.brand.name} onClose={() => setOpen(null)} onPick={setOpen} />}

      <div className="printout">{takes.map((t) => (
        <section key={t.id}><h2>Take {t.id}: {t.title}</h2><p>{t.logline}</p><p><b>Principles:</b> {t.principles.map((p) => `${p.name}: ${p.how}`).join(" | ")}</p><p><b>Unlike the category:</b> {t.unlike}</p>
          <table><thead><tr><th>Sec</th><th>Picture</th><th>Sound / voice</th><th>On screen</th><th>Brand</th></tr></thead>
            <tbody>{t.seconds.map((r) => <tr key={r.s}><td>{r.s}s</td><td>{r.picture}</td><td>{r.sound}</td><td>{r.text}</td><td>{r.brand ? "●" : ""}</td></tr>)}</tbody></table></section>))}</div>
    </div>
  );
}

function Viewer({ take, takes, brand, onClose, onPick }: { take: TakeView; takes: TakeView[]; brand: string; onClose: () => void; onPick: (t: TakeView) => void }) {
  const [sec, setSec] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const L = take.seconds.length;
  useEffect(() => { setSec(0); setPlaying(false); ref.current?.scrollTo({ top: 0 }); }, [take]);
  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => setSec((s) => { if (s >= L - 1) { setPlaying(false); return s; } return s + 1; }), 1000);
    return () => clearInterval(iv);
  }, [playing, L]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") { setPlaying(false); setSec((s) => Math.min(L - 1, s + 1)); }
      if (e.key === "ArrowLeft") { setPlaying(false); setSec((s) => Math.max(0, s - 1)); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [L, onClose]);
  const r = take.seconds[sec];
  const beat = beatAt(take, sec);
  const bi = take.beats.indexOf(beat);
  const [bg, fg] = PALETTE[(Math.max(0, bi) + Number(take.id)) % PALETTE.length];
  const idx = takes.indexOf(take);
  const copy = () => {
    const text = `${take.title}\n${take.logline}\n\n` + take.seconds.map((x) => `${x.s}s | ${x.picture} | ${x.sound} | ${x.text}`).join("\n");
    navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1400); });
  };
  return (
    <div className="viewer-wrap" ref={ref}>
      <div className="wrap">
        <div className="vtop">
          <button className="btn" onClick={onClose}>← All {takes.length} takes</button>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn" onClick={() => onPick(takes[(idx + takes.length - 1) % takes.length])}>← Previous</button>
            <button className="btn" onClick={() => onPick(takes[(idx + 1) % takes.length])}>Next take →</button>
            <button className="btn acc" onClick={copy}>{copied ? "Copied ✓" : "Copy script"}</button>
          </div>
        </div>
        <div className="viewer">
          <div>
            <div className="phone2"><div className="fr" style={{ background: bg, color: fg }}>
              <div className="tcode"><span>00:{String(sec).padStart(2, "0")}</span><span className="brandon" style={{ opacity: r.brand ? 1 : 0 }}>{brand} on screen</span></div>
              <div className="pic" key={sec}>{r.picture}</div>
              {r.text && <div className="super">{r.text}</div>}
              <div className="snd">{r.sound ? `♪ ${r.sound}` : ""}</div>
            </div></div>
            <div className="ctrl"><button className="play" onClick={() => { if (sec >= L - 1) setSec(0); setPlaying(!playing); }}>{playing ? "❚❚" : "▶"}</button><span className="tt">{sec}s / {L}s</span><span className="tt" style={{ marginLeft: "auto" }}>← → to step</span></div>
          </div>
          <div className="vh">
            <div className="k">TAKE {take.id} · {take.mode === "builder" ? "BRAND BUILDER" : "SELLER"}</div>
            <h1>{take.title}</h1>
            <div className="meta">{[take.platform, `${take.length}s`, take.mode === "builder" ? "Brand-building" : "Selling", take.feeling.join(" → ")].filter(Boolean).map((m) => <span key={m}>{m}</span>)}</div>
            <p className="logline">{take.logline}</p>
            {take.unlike && <div className="diff"><b>Unlike the category:</b> {take.unlike}</div>}
            <div className="ticks2">{take.seconds.map((x) => <button key={x.s} className={`${x.brand ? "br" : ""} ${x.s === sec ? "cur" : x.s < sec ? "past" : ""}`} onClick={() => { setPlaying(false); setSec(x.s); }}><span>{x.s}</span></button>)}</div>
            <div className="legend2"><span><i />brand on screen</span><span>click any second</span></div>
            <div className="vlbl">Built with</div>
            <div className="beats">{take.beats.map((b, i) => <button key={i} className={`beatcard ${b === beat ? "on" : ""}`} onClick={() => { setPlaying(false); setSec(b.from); }}><span className="bt">{b.from}–{b.to}s</span><div><b>{b.name}</b><span>{b.why}</span></div></button>)}</div>
            {take.principles.length > 0 && <><div className="vlbl">The principles</div><div className="beats">{take.principles.map((p, i) => <div key={p.id} className="beatcard" style={{ cursor: "default" }}><span className="bt">{i === 0 ? "Primary" : "Support"}</span><div><b>{p.name}</b><span>{p.how}</span></div></div>)}</div></>}
            <div className="vlbl">The script, second by second</div>
            <div className="sslist">
              <div className="ss h"><span>Sec</span><span>Picture</span><span>Sound / voice</span><span>On screen</span></div>
              {take.seconds.map((x) => <div key={x.s} className={`ss ${x.s === sec ? "on" : ""}`} onClick={() => { setPlaying(false); setSec(x.s); }}><span className="s">{x.s}s</span><span>{x.brand && <i className="bdot" />}{x.picture}</span><span>{x.sound || "—"}</span><span>{x.text || "—"}</span></div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
