import { writeMessages, type Kit, type MsgBrief } from "@/lib/messages";
import { asVisitor, aiError } from "@/lib/switchboard";

export const maxDuration = 120;

export async function POST(req: Request) {
  const { kit, brief } = (await req.json()) as { kit: Kit; brief: MsgBrief };
  if (!kit?.name || !brief?.channels?.length || !brief.moment) return Response.json({ error: "brief incomplete" }, { status: 400 });
  return asVisitor(req, async () => {
  try {
    return Response.json({ messages: await writeMessages(kit, brief) });
  } catch (e) {
    return aiError(e);
  }
  });
}
