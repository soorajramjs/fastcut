"use client";
import { useEffect, useState } from "react";
import Chat, { type A, type Q } from "@/components/chat/Chat";
import { BRAND_QS, kitFrom, loadKit, saveKit, type Kit } from "@/components/chat/brand";
import SectionIntro from "@/components/SectionIntro";
import Croc from "@/components/Croc";

type Version = { first: string; body: string; cta: string };
type Message = { channel: string; frame: string; versions: Version[]; why: string; principles: { name: string; how: string }[]; checks: { law: string; pass: boolean }[] };

const MSG_QS: Q[] = [
  { k: "channels", label: "Channels", sec: "msg", type: "multi", q: () => "Which channels? Pick all that apply.", chips: () => ["WhatsApp", "Email", "Push", "SMS"], sample: "WhatsApp + Email + Push" },
  { k: "moment", label: "Moment", sec: "msg", type: "open", q: () => "What's the moment? Who gets this, and when?", ph: "Who, and what just happened…", sample: "People who bought the 50ml tube about 30 days ago. They're probably running low.", after: (a) => (/days? ago|running low|refill|again|repeat/i.test(a.moment) ? "A refill moment. That usually works best as their own progress, not as a sale." : null) },
  { k: "goal", label: "Goal", sec: "msg", type: "pick", q: () => "What should it get them to do?", chips: () => ["Buy again", "Try something new", "Use an offer", "Come back after a while"], sample: "Buy again" },
  { k: "frequency", label: "Frequency", sec: "msg", type: "pick", law: "Every send costs", why: "Every extra message raises unsubscribes and uninstalls, so Fastcut writes fewer, better ones.", when: (a) => /push|whatsapp|sms/i.test(a.channels || ""), q: () => "How often do they already hear from you?", chips: () => ["3 or more a week", "About 1 a week", "Rarely"], sample: "3 or more a week" },
  { k: "claims", label: "True facts", sec: "msg", type: "open", q: () => "Anything true to include? An offer, a number. Leave it out and I won't invent one.", ph: "e.g. 10% off this week… or type 'none'", sample: "10% off the refill this week." },
  { k: "tone", label: "Tone", sec: "msg", type: "pick", q: () => "How should it sound?", chips: () => ["Like a friend", "Playful", "Straight to the point"], sample: "Like a friend" },
  { k: "voice", label: "In their words", sec: "msg", type: "open", law: "Use their words", why: "Messages that echo what customers already say feel personal, not broadcast.", q: () => "Anything customers have told you lately? A complaint, a question, a compliment. Type 'skip' if not.", ph: "Their words, roughly…", sample: '"It doesn\'t feel sticky even on the bus." We hear that a lot.' },
];

export default function MessagesFlow() {
  const [kit, setKit] = useState<Kit | null | undefined>(undefined);
  const [phase, setPhase] = useState<"chat" | "run" | "results">("chat");
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<{ kit: Kit; a: A } | null>(null);

  useEffect(() => {
    setKit(loadKit());
    try { const r = localStorage.getItem("fastcut.msgs"); if (r) setMsgs(JSON.parse(r)); } catch { /* ignore */ }
  }, []);
  if (kit === undefined) return null;

  const qs = [...(kit ? [] : BRAND_QS), ...MSG_QS];

  async function run(k: Kit, a: A) {
    setLast({ kit: k, a }); setPhase("run"); setError(null); window.scrollTo({ top: 0 });
    try {
      const r = await fetch("/api/messages/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        kit: k, brief: { channels: (a.channels || "").split(" + "), moment: a.moment, goal: a.goal, frequency: a.frequency, claims: /^none$/i.test(a.claims || "") ? "" : a.claims, tone: a.tone, voice: /^skip$/i.test(a.voice || "") ? "" : a.voice } }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error === "busy" ? "Every AI provider is busy right now. Try again in a minute." : d.error || "Writing failed.");
      setMsgs(d.messages);
      try { localStorage.setItem("fastcut.msgs", JSON.stringify(d.messages)); } catch { /* ignore */ }
      setPhase("results");
    } catch (e) { setError((e as Error).message); }
  }

  if (phase === "run") return (
    <div>
      <SectionIntro title="Write messages" steps={["Brief done.", "Writing one message per channel, to that channel's rules.", "Copy or export."]} />
      <div className="run">
        <div className="stage"><Croc live /></div>
        <div><span className="lbl">Your brief is in</span><h2>Writing your messages.</h2><p className="sub">Each channel has its own rules: subject lines and first lines earn the open, one clear invitation, no invented offers. About 20 seconds.</p>
          {error && <div className="errbox"><b>That didn&apos;t work.</b> {error}<div style={{ display: "flex", gap: 8, marginTop: 10 }}>{last && <button className="btn acc" onClick={() => run(last.kit, last.a)}>Try again</button>}<button className="btn" onClick={() => setPhase("chat")}>Back to the brief</button></div></div>}
        </div>
      </div>
    </div>
  );

  if (phase === "results") return <MsgResults msgs={msgs} brand={(kit ?? last?.kit)?.name ?? ""} onEdit={() => setPhase("chat")} onAgain={() => last && run(last.kit, last.a)} />;

  return (
    <>
      <SectionIntro title="Write messages" time="About a minute" steps={["Answer a few questions. Most are a tap.", "One message per channel, to that channel's rules.", "Copy or export."]} />
      <Chat qs={qs} secLabels={{ brand: "The brand · asked once", msg: "These messages" }}
        opening={kit ? `Using the ${kit.name} brand kit saved in this browser. Just the message this time.` : "Hi, I'm Fastcut. First time here, so four questions about the brand first. I'll save them as your brand kit."}
        onAnswer={(k, a) => { if (k === "assets") { const nk = kitFrom(a); saveKit(nk); } }}
        done={(a) => (<><h4>Brief complete.</h4><p>That covers what messages need.</p><div className="bb"><button className="btn acc" onClick={() => run(kit ?? kitFrom(a), a)}>Write the messages →</button></div></>)}
        side={(a, list) => (
          <div className="card brief"><h3>The brief</h3><p style={{ color: "var(--mute)", fontSize: 13, margin: "2px 0 6px" }}>Fills in as you answer.</p>
            <div className="briefsec">Brand kit · saved in this browser</div>
            <dl>{kit ? <div className="row"><dt>Brand</dt><dd>{kit.about}</dd></div> : list.filter((q) => q.sec === "brand").map((q) => <div className="row" key={q.k}><dt>{q.label}</dt><dd className={a[q.k] ? "" : "e"}>{a[q.k] || "—"}</dd></div>)}</dl>
            <div className="briefsec">These messages</div>
            <dl>{list.filter((q) => q.sec === "msg" && (!q.when || q.when(a))).map((q) => <div className="row" key={q.k}><dt>{q.label}</dt><dd className={a[q.k] ? "" : "e"}>{a[q.k] || "—"}{q.law && a[q.k] && <span className="fu">follow-up</span>}</dd></div>)}</dl>
            {msgs.length > 0 && <button className="btn" style={{ width: "100%", marginTop: 12 }} onClick={() => setPhase("results")}>See your last messages</button>}
          </div>)} />
    </>
  );
}

function MsgResults({ msgs, brand, onEdit, onAgain }: { msgs: Message[]; brand: string; onEdit: () => void; onAgain: () => void }) {
  const [v, setV] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const cur = (m: Message) => m.versions[v[m.channel] ?? 0] ?? m.versions[0];
  const copy = (m: Message) => { const x = cur(m); navigator.clipboard?.writeText(`${x.first}\n\n${x.body}\n\n${x.cta}`).then(() => { setCopied(m.channel); setTimeout(() => setCopied(null), 1300); }); };
  const csv = () => {
    const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
    const rows = [["Channel", "Version", "Subject / first line", "Body", "CTA", "Frame", "Why"]];
    msgs.forEach((m) => m.versions.forEach((x, i) => rows.push([m.channel, String(i + 1), x.first, x.body, x.cta, m.frame, m.why])));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" })); a.download = "fastcut-messages.csv"; a.click();
  };
  const frame = (m: Message) => {
    const x = cur(m); const ch = m.channel.toLowerCase();
    if (ch.includes("whatsapp")) return <div className="phone"><div className="wa">{x.first && <b style={{ display: "block", marginBottom: 6 }}>{x.first}</b>}<span style={{ whiteSpace: "pre-wrap" }}>{x.body}</span><span className="cta">{x.cta}</span><div className="tm">10:02</div></div></div>;
    if (ch.includes("email")) return <div className="mail"><div className="from"><b>{x.first}</b>{brand}</div><div className="bd" style={{ whiteSpace: "pre-wrap" }}>{x.body}<br /><br /><span className="btn pri" style={{ padding: "8px 12px" }}>{x.cta}</span></div></div>;
    if (ch.includes("push")) return <div className="push"><div className="ap"><span>{brand.toUpperCase()}</span><span>now</span></div><b>{x.first}</b>{x.body}</div>;
    return <div className="sms"><div className="smsb">{x.body}</div><small>{x.body.length} characters</small></div>;
  };
  return (
    <div>
      <SectionIntro title="Write messages" steps={["Brief done.", "Written.", "Flip through versions, then copy or export."]} />
      <div className="reshead"><div><div className="title">{msgs.length} channel{msgs.length > 1 ? "s" : ""}, 3 versions each.</div><p className="sub" style={{ marginBottom: 0 }}>Each written to its channel&apos;s rules. Use ‹ › to see the other two versions.</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="btn" onClick={onEdit}>Edit the brief</button><button className="btn" onClick={onAgain}>Write a new set</button><button className="btn pri" onClick={csv}>Export CSV</button></div></div>
      <div className="msgs">{msgs.map((m) => (
        <div className="card channel" key={m.channel}>
          <h4>{m.channel} <span className="frame">{m.frame}</span></h4>
          {frame(m)}
          <div className="vers"><button onClick={() => setV({ ...v, [m.channel]: ((v[m.channel] ?? 0) + m.versions.length - 1) % m.versions.length })}>‹</button><span>Version {(v[m.channel] ?? 0) + 1} of {m.versions.length}</span><button onClick={() => setV({ ...v, [m.channel]: ((v[m.channel] ?? 0) + 1) % m.versions.length })}>›</button><button className="cp" onClick={() => copy(m)}>{copied === m.channel ? "Copied ✓" : "Copy"}</button></div>
          <div className="why2"><b>Why:</b> {m.why}</div>
          {m.principles.length > 0 && <div className="why2" style={{ borderTop: 0, paddingTop: 4 }}>{m.principles.map((p) => <div key={p.name}><b>{p.name}:</b> {p.how}</div>)}</div>}
          <div style={{ marginTop: 10 }}>{m.checks.slice(0, 6).map((c) => <span key={c.law} className={`law ${c.pass ? "" : "w"}`}>{c.law}</span>)}</div>
        </div>))}</div>
      <div style={{ height: 70 }} />
    </div>
  );
}
