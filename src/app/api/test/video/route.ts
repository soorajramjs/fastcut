// Title, channel and thumbnail for a YouTube link, via YouTube's public oEmbed. No transcript:
// YouTube doesn't allow tools to read transcripts, so the user pastes it.
export async function POST(req: Request) {
  const { url } = (await req.json()) as { url?: string };
  const id = url?.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/)?.[1];
  if (!id) return Response.json({ error: "That doesn't look like a YouTube link." }, { status: 400 });
  const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`);
  if (!r.ok) return Response.json({ error: "YouTube didn't find that video (private or removed?)." }, { status: 404 });
  const o = await r.json();
  return Response.json({ id, title: o.title, author: o.author_name, thumb: o.thumbnail_url });
}
