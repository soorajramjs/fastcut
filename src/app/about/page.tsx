import Link from "next/link";

export const metadata = { title: "About · Fastcut" };

export default function About() {
  return (
    <div className="wrap">
      <div className="about">
        <div>
          <span className="lbl">About</span>
          <h1>Why this exists.</h1>
          <p>Today&apos;s marketing needs a huge volume of content, fast. Brands turn to AI, but standard models write what has already been written: they learn from the ads that exist and hand back more of the same. So ads blur together, and teams that can&apos;t test thousands of versions end up approving copy on a hunch, choosing what sounds nice over what actually moves a purchase.</p>
          <p>Fastcut is built the other way round. It starts from how people actually decide: fast, on feeling, and mostly before they think. Every take is written to a behavioural principle, every message to the rules of its channel, and every test looks at an ad the way a busy viewer meets it, in the first few seconds.</p>
          <div className="pull">Marketing isn&apos;t about sounding cool. If it doesn&apos;t sell, it isn&apos;t the right take.</div>
          <p>It isn&apos;t a generic AI hallucinating internet pointers. The engine is built on six years of consumer insight work, handwritten notes on why real people buy and why they walk away, more than a hundred behavioural principles, and some of the best research ever done on attention, emotion and advertising.</p>
          <p><b>How it works.</b> You describe the ad in a short chat. Fastcut reads what the most visible brands in your category are running, leaves out what they all repeat, and writes takes built on named principles, not written by feel. Every output tells you which principle it used and why.</p>
          <p><b>The score.</b> Only tested ads get a score. Takes Fastcut writes don&apos;t; each shows the principles it was built on instead.</p>
        </div>
        <div className="author">
          <div className="av">SR</div>
          <b>Sooraj Ram</b>
          <p>Built by Sooraj Ram. Six years in consumer insights, a lot of reading on why people buy, and two earlier tools that taught me what to leave out.</p>
          <div className="facts"><div><b>100+</b><br /><span className="lbl">principles</span></div><div><b>30+</b><br /><span className="lbl">laws with checks</span></div></div>
          <Link className="btn acc" href="/ads" style={{ width: "100%", marginTop: 16 }}>Write your first take</Link>
        </div>
      </div>
    </div>
  );
}
