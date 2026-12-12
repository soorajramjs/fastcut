"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Croc from "@/components/Croc";

/* A guided chat: tap-to-answer questions (each with "Other…") mixed with typed ones.
   Follow-ups say which principle asks for them. Used by Write messages (and later Write ads). */
export type A = Record<string, string>;
export type Q = {
  k: string; label: string; sec: string; type: "open" | "pick" | "multi";
  q: (a: A) => string; chips?: (a: A) => string[]; ph?: string;
  law?: string; why?: string; when?: (a: A) => boolean; after?: (a: A) => string | null; sample: string;
};
type Line = { id: number; kind: "bot" | "user" | "divider" | "typing"; text?: string; q?: Q };

export default function Chat({ qs, opening, secLabels, onAnswer, done, side }: {
  qs: Q[]; opening: string; secLabels: Record<string, string>;
  onAnswer?: (k: string, a: A) => void;
  done: (a: A) => ReactNode; side: (a: A, qs: Q[]) => ReactNode;
}) {
  const [answers, setAnswers] = useState<A>({});
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [other, setOther] = useState(false);
  const [input, setInput] = useState("");
  const [auto, setAuto] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idRef = useRef(0);
  const lastAsked = useRef<string | null>(null);
  const push = (l: Omit<Line, "id">) => setLines((x) => [...x, { ...l, id: ++idRef.current }]);
  const nextQ = useMemo(() => qs.find((q) => !(q.k in answers) && (!q.when || q.when(answers))), [qs, answers]);
  const active = qs.filter((q) => !q.when || q.when(answers));

  useEffect(() => { if (!lines.length) push({ kind: "bot", text: opening }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight }); }, [lines]);

  useEffect(() => {
    if (busy || !nextQ || lastAsked.current === nextQ.k) return;
    lastAsked.current = nextQ.k;
    setBusy(true);
    const prevSec = [...lines].reverse().find((l) => l.q)?.q?.sec;
    if (nextQ.sec !== prevSec && secLabels[nextQ.sec]) push({ kind: "divider", text: secLabels[nextQ.sec] });
    push({ kind: "typing" });
    setTimeout(() => {
      setLines((x) => x.filter((l) => l.kind !== "typing"));
      push({ kind: "bot", q: nextQ });
      setSel([]); setOther(false); setBusy(false);
      if (nextQ.type === "open") setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
    }, auto ? 150 : 550);
  }, [busy, nextQ, lines, auto, secLabels]);

  function answer(text: string) {
    const q = nextQ;
    if (!q || !text.trim()) return;
    const a = { ...answers, [q.k]: text.trim() };
    push({ kind: "user", text: text.trim() });
    setAnswers(a); setInput(""); setSel([]); setOther(false);
    onAnswer?.(q.k, a);
    const after = q.after?.(a);
    if (after) { setBusy(true); setTimeout(() => { push({ kind: "bot", text: after }); setBusy(false); }, auto ? 100 : 400); }
  }
  function send() {
    if (!nextQ) return;
    if (nextQ.type === "multi") { const parts = [...sel]; if (input.trim()) parts.push(input.trim()); if (parts.length) answer(parts.join(" + ")); }
    else if (input.trim()) answer(input);
  }
  useEffect(() => { // sample brief: answers each question as it appears
    if (!auto || busy || !nextQ) return;
    const last = lines[lines.length - 1];
    if (last?.q?.k !== nextQ.k) return;
    const t = setTimeout(() => answer(nextQ.sample), 350);
    return () => clearTimeout(t);
  });
  function startOver() { setAuto(false); lastAsked.current = null; setAnswers({}); setLines([]); setTimeout(() => push({ kind: "bot", text: opening }), 0); }

  const pendingLine = [...lines].reverse().find((l) => l.q);
  const openMode = nextQ && !busy && (nextQ.type === "open" || other);
  const asked = Object.keys(answers).length;

  return (
    <div className="intake">
      <div className="card chat" ref={chatRef}>
        <div className="chathead">
          <span>{nextQ ? `Question ${asked + 1} of about ${active.length}` : `${asked} answers · brief complete`}</span>
          <span><button onClick={() => setAuto(true)}>Try a sample brief</button> · <button onClick={startOver}>Start over</button></span>
        </div>
        {lines.map((l) => {
          if (l.kind === "divider") return <div key={l.id} className="divider">{l.text}</div>;
          if (l.kind === "typing") return <div key={l.id} className="typing"><i /><i /><i /></div>;
          if (l.kind === "user") return <div key={l.id} className="a">{l.text}</div>;
          const q = l.q;
          const pend = Boolean(q && nextQ && q.k === nextQ.k && l.id === pendingLine?.id && !busy);
          return (
            <div key={l.id}>
              <div className="who"><Croc />Fastcut</div>
              <div className="q">
                {q ? q.q(answers) : l.text}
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
        {!nextQ && !busy && <div className="donecard">{done(answers)}</div>}
        <div className={`composer ${openMode ? "ask" : ""}`}>
          <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(); }}
            placeholder={openMode ? (nextQ?.type === "open" ? nextQ.ph || "Type your answer…" : "Type your own answer…") : "Type, or tap a suggestion…"} />
          <button className="btn pri" onClick={send}>Send</button>
        </div>
      </div>
      {side(answers, qs)}
    </div>
  );
}
