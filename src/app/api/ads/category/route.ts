import { matchCategory, getScan, publicScan } from "@/lib/scan";

// Mid-chat: which saved category scan fits what the user typed. No AI call.
export async function POST(req: Request) {
  const { text } = (await req.json()) as { text?: string };
  if (!text || text.length > 600) return Response.json({ scan: null });
  const key = await matchCategory(text);
  const scan = key ? await getScan(key) : null;
  return Response.json({ scan: scan ? publicScan(scan) : null });
}
