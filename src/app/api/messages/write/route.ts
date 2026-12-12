import { writeMessages, type Kit, type MsgBrief } from "@/lib/messages";
import { SwitchboardBusy } from "@/lib/switchboard";

export const maxDuration = 120;

export async function POST(req: Request) {
  const { kit, brief } = (await req.json()) as { kit: Kit; brief: MsgBrief };
  if (!kit?.name || !brief?.channels?.length || !brief.moment) return Response.json({ error: "brief incomplete" }, { status: 400 });
  try {
    return Response.json({ messages: await writeMessages(kit, brief) });
  } catch (e) {
    if (e instanceof SwitchboardBusy) return Response.json({ error: "busy" }, { status: 503 });
    return Response.json({ error: (e as Error).message.slice(0, 200) }, { status: 500 });
  }
}
