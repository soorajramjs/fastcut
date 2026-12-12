// A YouTube link: title, channel and thumbnail via YouTube's public oEmbed, and the timed transcript from
// Fastcut's private engine service (the same open-source transcript library used in earlier projects).
// If the transcript can't be read, the user pastes it.
async function transcript(id: string): Promise<string | null> {
  const url = process.env.SCAN_URL, secret = process.env.SCAN_SECRET;
  if (!url || !secret) return null;
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-scan-secret": secret }, body: JSON.stringify({ action: "transcript", video: id }), signal: AbortSignal.timeout(25000) });
    if (!r.ok) return null;
    const d = (await r.json()) as { segments?: { t: number; text: string }[] };
    if (!d.segments?.length) return null;
    const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    return d.segments.map((s) => `${mmss(s.t)}  ${s.text.replace(/\s+/g, " ").trim()}`).join("\n").slice(0, 8000);
  } catch { return null; }
}

export const maxDuration = 40;

export async function POST(req: Request) {
  const { url } = (await req.json()) as { url?: string };
  const id = url?.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/)?.[1];
  if (!id) return Response.json({ error: "That doesn't look like a YouTube link." }, { status: 400 });
  const [o, text] = await Promise.all([
    fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    transcript(id),
  ]);
  if (!o) return Response.json({ error: "YouTube didn't find that video (private or removed?)." }, { status: 404 });
  return Response.json({ id, title: o.title, author: o.author_name, thumb: o.thumbnail_url, transcript: text });
}
