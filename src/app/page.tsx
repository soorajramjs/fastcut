import Link from "next/link";
import HeroStage from "@/components/HeroStage";

const CLICHES = ['"No white cast"', "Girl applying on a beach", '"SPF 50 PA++++"', '"Dermatologist tested"', '"Lightweight, non-greasy"', '"Glow all day"', "Slow-motion splash"];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="in">
          <div>
            <h1>Ads written for<br /><span className="rot"><span>the fast mind.<br />the first two seconds.<br />the gut, not the brief.<br />the fast mind.</span></span></h1>
            <p>People feel first and explain later. Fastcut writes ad scripts and messages for that fast mind, leaves out what every brand in your category already says, and tests any ad before you spend on it.</p>
            <div className="ctas">
              <Link className="btn acc" href="/ads">Write ads →</Link>
              <Link className="btn ghost" href="/test">Test an ad</Link>
              <Link className="btn ghost" href="/messages">Write messages</Link>
            </div>
          </div>
          <HeroStage />
        </div>
        <div className="marquee" aria-hidden>
          <div className="track">
            {[0, 1].map((k) => (
              <span key={k} style={{ display: "inline-flex", gap: 42 }}>
                <span className="tag">Cut from every take</span>
                {CLICHES.map((c) => <s key={c + k}>{c}</s>)}
              </span>
            ))}
          </div>
        </div>
      </section>
      <div className="wrap">
        <div className="jobs">
          <Link className="job j1" href="/ads"><div><h3>Write ads</h3><p>Second-by-second video scripts, from one take to five hundred, each built on a named behavioural principle.</p></div><span className="go">Start →</span><span className="deco" /></Link>
          <Link className="job j2" href="/messages"><div><h3>Write messages</h3><p>Email, WhatsApp, SMS and push copy that follows the rules of the inbox, not the TV.</p></div><span className="go">Start →</span><span className="deco" /></Link>
          <Link className="job j3" href="/test"><div><h3>Test an ad</h3><p>Paste a script or a YouTube link. Get a score, the moments that work and don&apos;t, and the three fixes that matter.</p></div><span className="go">Start →</span><span className="deco" /></Link>
        </div>
        <div className="howh">How it works</div>
        <div className="how">
          <div><span className="lbl">01</span><b>A short chat</b><p>Up to fifteen questions, most answered with a tap, some in your own words. The follow-ups depend on your answers.</p></div>
          <div><span className="lbl">02</span><b>Fastcut does the homework</b><p>It reads the live ads of the most visible brands in your category, D2C and household names, and picks the principles that fit your brief.</p></div>
          <div><span className="lbl">03</span><b>Your takes</b><p>Ideas that leave the clichés out, each written second by second, with the reason behind every beat.</p></div>
          <div><span className="lbl">04</span><b>Test any ad</b><p>Score your own ad next to a rival&apos;s, see where it loses people, and rewrite it with the fixes.</p></div>
        </div>
        <div className="byline"><span><b>Fastcut</b> · built by <b><a href="https://github.com/soorajramjs" target="_blank" rel="me noopener" style={{ textDecoration: "underline" }}>Sooraj Ram</a></b> · <a href="https://www.linkedin.com/in/sooraj-ram-4a206a162" target="_blank" rel="me noopener" style={{ textDecoration: "underline" }}>LinkedIn</a> · <a href="https://medium.com/@nytt_liv" target="_blank" rel="me noopener" style={{ textDecoration: "underline" }}>Medium</a></span><Link href="/about">Why this exists →</Link></div>
      </div>
    </>
  );
}
