import { writeSet, type Brief, type Summary } from "@/lib/writer";
import { asVisitor, aiError } from "@/lib/switchboard";

export const maxDuration = 300;

// Writes the set: six concepts sketched together, then each written second by second.
export async function POST(req: Request) {
  const { brief, summary } = (await req.json()) as { brief: Brief; summary: Summary };
  if (!brief?.ad?.for || !summary) return Response.json({ error: "brief incomplete" }, { status: 400 });
  return asVisitor(req, async () => {
  try {
    return Response.json({ takes: await writeSet(brief, summary) });
  } catch (e) {
    return aiError(e);
  }
  });
}
