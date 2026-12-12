import "server-only";
import fs from "node:fs";
import path from "node:path";

/**
 * Category scans. Meta's Ad Library refuses requests from cloud servers, so scans run where Meta allows
 * them (the owner's machine, or a scheduled job) and are saved into the PRIVATE engine repo under
 * scan/cache/scans/. Locally they're read from FASTCUT_PRIVATE_DIR; on Vercel from GitHub with the
 * read-only engine token. Nothing here reaches the browser except the brand names, ad lines and links.
 */
export type ScanAd = { id: string; body: string; title: string; cta: string; format: string; platforms: string[]; days_running: number | null; has_video: boolean; library_url: string };
export type ScanBrand = { name: string; kind: "d2c" | "famous" | "emerging" | "found"; page_name?: string; library_url: string; ads: ScanAd[] };
export type Scan = { category: string; matched: string; country: string; scanned: string; source: string; total_ads: number; brands: ScanBrand[] };
type Index = { country: string; categories: Record<string, { match: string[]; scanned: string; brands: number; ads: number }> };

const REL = "scan/cache/scans";

async function readFile(name: string): Promise<string | null> {
  const dir = process.env.FASTCUT_PRIVATE_DIR;
  if (dir && fs.existsSync(path.join(dir, REL, name))) return fs.readFileSync(path.join(dir, REL, name), "utf-8");
  const repo = process.env.FASTCUT_ENGINE_REPO, token = process.env.FASTCUT_ENGINE_TOKEN;
  if (!repo || !token) return null;
  const ref = process.env.FASTCUT_ENGINE_REF || "main";
  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${REL}/${name}?ref=${encodeURIComponent(ref)}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.raw+json", "User-Agent": "fastcut" },
    next: { revalidate: 6 * 3600 },
  });
  return res.ok ? res.text() : null;
}

export async function scanIndex(): Promise<Index | null> {
  const t = await readFile("index.json");
  return t ? (JSON.parse(t) as Index) : null;
}

/** Pick the seeded category that best matches free text ("a summer push for our sunscreen" -> sunscreen). */
export async function matchCategory(text: string): Promise<string | null> {
  const idx = await scanIndex();
  if (!idx) return null;
  const t = text.toLowerCase();
  let best: string | null = null, score = 0;
  for (const [key, c] of Object.entries(idx.categories)) {
    const s = c.match.reduce((a, m) => a + (t.includes(m) ? m.length : 0), 0) + (t.includes(key.replace(/_/g, " ")) ? key.length : 0);
    if (s > score) { score = s; best = key; }
  }
  return best;
}

export async function getScan(key: string): Promise<Scan | null> {
  if (!/^[a-z_]+$/.test(key)) return null;
  const t = await readFile(`${key}.json`);
  return t ? (JSON.parse(t) as Scan) : null;
}

/** A compact, de-duplicated read of the category for the model: per brand, its distinct ad lines. */
export function digest(scan: Scan, perBrand = 10): string {
  return scan.brands.map((b) => {
    const seen = new Set<string>();
    const lines: string[] = [];
    for (const a of [...b.ads].sort((x, y) => (y.days_running ?? 0) - (x.days_running ?? 0))) {
      const txt = `${a.title ? a.title + " | " : ""}${a.body}`.replace(/\s+/g, " ").trim().slice(0, 170);
      const k = txt.slice(0, 60).toLowerCase();
      if (!txt || seen.has(k)) continue;
      seen.add(k);
      lines.push(`- (${a.days_running ?? "?"}d, ${a.format}) ${txt}`);
      if (lines.length >= perBrand) break;
    }
    return `## ${b.name} [${b.kind}, ${b.ads.length} live ads]\n${lines.join("\n")}`;
  }).join("\n\n");
}

/** What the browser may see about the scan. */
export function publicScan(scan: Scan) {
  return {
    category: scan.matched,
    scanned: scan.scanned,
    total_ads: scan.total_ads,
    brands: scan.brands.map((b) => ({
      name: b.name, kind: b.kind, ads: b.ads.length, library_url: b.library_url,
      longest: Math.max(0, ...b.ads.map((a) => a.days_running ?? 0)),
      samples: b.ads.filter((a) => a.body).slice(0, 2).map((a) => ({ text: a.body.replace(/\s+/g, " ").slice(0, 120), days: a.days_running, format: a.format, url: a.library_url })),
    })),
  };
}
