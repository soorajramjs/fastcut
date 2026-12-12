// The one block at the top of each section: what to do here, in three steps.
export default function SectionIntro({ title, steps, time }: { title: string; steps: string[]; time?: string }) {
  return (
    <div className="intro">
      <b className="t">{title}</b>
      <ol>{steps.map((s, i) => <li key={i} className={i === 0 ? "on" : ""}><i>{i + 1}</i>{s}</li>)}</ol>
      {time && <small>{time}</small>}
    </div>
  );
}
