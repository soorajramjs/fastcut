import { matchCategory, getScan, publicScan, digest } from "@/lib/scan";
import { summarise, type Brief } from "@/lib/writer";
import { SwitchboardBusy } from "@/lib/switchboard";

export const maxDuration = 120;

// Reads the saved scan for the brief's category and sums up what the category is saying.
export async function POST(req: Request) {
  const { brief } = (await req.json()) as { brief: Brief };
  if (!brief?.brand?.about || !brief?.ad?.for) return Response.json({ error: "brief incomplete" }, { status: 400 });
  try {
    const key = await matchCategory(`${brief.brand.about} ${brief.ad.for}`);
    const scan = key ? await getScan(key) : null;
    const summary = await summarise(brief, scan ? digest(scan) : null);
    return Response.json({ scan: scan ? publicScan(scan) : null, summary });
  } catch (e) {
    if (e instanceof SwitchboardBusy) return Response.json({ error: "busy" }, { status: 503 });
    return Response.json({ error: (e as Error).message.slice(0, 200) }, { status: 500 });
  }
}
