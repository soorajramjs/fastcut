"use client";
import { useEffect, useRef, useState } from "react";
import Croc from "./Croc";

// Example takes for the hero. Each snap of the croc's jaw writes the next line onto the paper.
const TAKES = [
  { take: "01", title: "THE DUPATTA BANDIT", len: "REELS · 20s", built: "Built on: distinctiveness · peak-end",
    lines: [["0s", "Bus stop, 2pm glare. A yellow cap pokes out of her tote."], ["1s", 'Mother, off-screen: "Cover properly!"'], ["4s", "She unwinds the dupatta, squeezes the yellow tube."], ["9s", "Mother tries a dot, laughs at the bus window."], ["18s", 'Sung: "Dhoop mein, bina dupatta."']] },
  { take: "02", title: "BUS STOP MIRROR", len: "SHORTS · 15s", built: "Built on: social proof · show, don't tell",
    lines: [["0s", "A yellow tube on a bus-stop bench. Nobody near it."], ["2s", "Three strangers glance at it, then at the sun."], ["6s", "One by one, each takes a dot."], ["11s", "The tube is back on the bench, lighter."], ["14s", 'On screen: "Dhoop. Shared at every stop."']] },
  { take: "07", title: "₹199 VS ONE SUMMER", len: "REELS · 15s", built: "Built on: price relativity · brand early",
    lines: [["0s", "A ₹199 tag on the yellow tube, full frame."], ["2s", "A ₹220 coffee lands beside it."], ["5s", "A calendar flips: April, May, June."], ["12s", 'VO: "One coffee. Or one summer."'], ["14s", "End frame: yellow tube and sun mark."]] },
];
const CYCLE = 3200, SNAP_AT = 1984; // the jaw closes at 62% of the cycle

export default function HeroStage() {
  const [t, setT] = useState(0);
  const [step, setStep] = useState(0); // lines shown; lines.length+1 = "built on" shown
  const [typed, setTyped] = useState(0);
  const reduce = useRef(false);

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce.current) { setStep(TAKES[0].lines.length + 1); setTyped(999); return; }
    let s = 0, tk = 0;
    const beat = () => {
      const max = TAKES[tk].lines.length + 1;
      if (s > max) { s = 0; tk = (tk + 1) % TAKES.length; setT(tk); }
      s += 1; setStep(s); setTyped(0);
    };
    let iv: ReturnType<typeof setInterval>;
    const first = setTimeout(() => { beat(); iv = setInterval(beat, CYCLE); }, SNAP_AT);
    return () => { clearTimeout(first); clearInterval(iv); };
  }, []);

  useEffect(() => { // typewriter for the newest line
    if (reduce.current) return;
    const iv = setInterval(() => setTyped((n) => n + 2), 22);
    return () => clearInterval(iv);
  }, [step]);

  const tk = TAKES[t];
  const shown = Math.min(step, tk.lines.length);
  return (
    <div className="stage">
      <Croc live take={tk.take} />
      <div className="paper">
        <div className="ph"><span>TAKE {tk.take} · {tk.title}</span><span>{tk.len}</span></div>
        <ul>
          {tk.lines.slice(0, shown).map(([tc, txt], i) => {
            const last = i === shown - 1 && step <= tk.lines.length;
            const text = last ? txt.slice(0, typed) : txt;
            return <li key={tk.take + i}><b>{tc}</b><span>{text}{last && typed < txt.length && <span className="caret" />}</span></li>;
          })}
        </ul>
        {step > tk.lines.length && <div className="built fade">{tk.built}</div>}
      </div>
    </div>
  );
}
