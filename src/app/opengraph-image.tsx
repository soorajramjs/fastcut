import { ImageResponse } from "next/og";

export const alt = "Fastcut: ads written for the fast mind";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#121212", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80 }}>
        <div style={{ fontSize: 40, color: "#9a9a9a", display: "flex" }}>fastcut · by Sooraj Ram</div>
        <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1, marginTop: 24, display: "flex", flexDirection: "column" }}>
          <span>Ads written for</span><span style={{ color: "#ff6a2b" }}>the fast mind.</span>
        </div>
        <div style={{ fontSize: 34, color: "#bdbdbd", marginTop: 36, display: "flex" }}>Second-by-second scripts, messages and ad tests, built on behavioural science.</div>
      </div>
    ),
    size,
  );
}
