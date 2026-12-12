import Link from "next/link";
import Croc from "./Croc";

// Placeholder for sections still being built. Says plainly what's coming.
export default function ComingNext({ title, body, mockup }: { title: string; body: string; mockup: string }) {
  return (
    <div className="soon">
      <Croc live />
      <div>
        <span className="lbl">Being built next</span>
        <h2>{title}</h2>
        <p>{body}</p>
        <Link className="btn pri" href={mockup}>See how it will work →</Link>
      </div>
    </div>
  );
}
