import Link from "next/link";
import Croc from "@/components/Croc";

export default function NotFound() {
  return (
    <div className="wrap" style={{ display: "grid", placeItems: "center", textAlign: "center", padding: "60px 0 80px" }}>
      <div style={{ width: 280 }}><Croc live take="404" /></div>
      <h1 style={{ font: "800 40px var(--f-display)", letterSpacing: "-.04em", marginTop: 20 }}>Cut. That scene doesn&apos;t exist.</h1>
      <p style={{ color: "#555", margin: "8px 0 20px" }}>The page you wanted isn&apos;t here.</p>
      <Link className="btn acc" href="/">Back to the start</Link>
    </div>
  );
}
