import { testAd, type TestInput } from "@/lib/tester";
import { SwitchboardBusy } from "@/lib/switchboard";

export const maxDuration = 180;

export async function POST(req: Request) {
  const inp = (await req.json()) as TestInput;
  if (!inp?.script || inp.script.trim().length < 40) return Response.json({ error: "Paste the script or transcript first (a few lines at least)." }, { status: 400 });
  try {
    return Response.json({ report: await testAd({ ...inp, script: inp.script.slice(0, 8000), rival: inp.rival?.text ? { brand: inp.rival.brand, text: inp.rival.text.slice(0, 3000) } : null }) });
  } catch (e) {
    if (e instanceof SwitchboardBusy) return Response.json({ error: "busy" }, { status: 503 });
    return Response.json({ error: (e as Error).message.slice(0, 200) }, { status: 500 });
  }
}
