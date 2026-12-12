import "server-only";

/** Does this text lean on one of the category's clichés? A cliché counts when all its key words
 *  appear. Clichés that overlap the brand's own true claims are allowed (the brand may say them). */
const STOP = new Set(["the", "and", "for", "with", "your", "you", "all", "day", "our", "from", "that", "this", "are", "not", "non", "free"]);
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9₹ ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

export function clicheHits(text: string, cliches: string[], ownClaims = ""): string[] {
  const t = new Set(words(text));
  const own = new Set(words(ownClaims));
  return cliches.filter((c) => {
    const k = words(c);
    if (!k.length || k.some((w) => own.has(w))) return false;
    return k.every((w) => t.has(w));
  });
}
