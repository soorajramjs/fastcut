import type { A, Q } from "./Chat";

/* The brand kit: asked once, kept in this browser. Shared by every section. */
export type Kit = { name: string; about: string; market: string; size: string; assets: string };

export function loadKit(): Kit | null {
  try { const k = localStorage.getItem("fastcut.kit"); return k ? (JSON.parse(k) as Kit) : null; } catch { return null; }
}
export function saveKit(k: Kit) { try { localStorage.setItem("fastcut.kit", JSON.stringify(k)); } catch { /* private mode */ } }
export function kitFrom(a: A): Kit {
  return { name: (a.brand || "").split(/[\s,.]/)[0] || "Your brand", about: a.brand, market: a.market, size: a.size, assets: a.assets };
}

export const BRAND_QS: Q[] = [
  { k: "brand", label: "Brand", sec: "brand", type: "open", q: () => "What's the brand, and what does it sell? A line or two, in your own words.", ph: "e.g. Dhoop, a sunscreen for everyday Indian summers…", sample: "Dhoop. Sunscreen for everyday Indian summers, mostly sold online.", after: () => "Got it. Three quick ones about the brand." },
  { k: "market", label: "Market", sec: "brand", type: "pick", q: () => "Where do you sell, and what language should it speak?", chips: () => ["India · Hinglish", "India · English", "India · Hindi", "India · a regional language"], sample: "India · Hinglish" },
  { k: "size", label: "Size", sec: "brand", type: "pick", q: () => "Where does the brand stand in its category today?", chips: () => ["New: barely known", "Challenger: known, not the leader", "Leader"], sample: "Challenger: known, not the leader" },
  { k: "assets", label: "Recognised by", sec: "brand", type: "multi", law: "Distinctive brand assets", why: "People recognise a brand by its cues before they read the name.", q: () => "Is there anything people already recognise the brand by?", chips: () => ["A colour", "The pack shape", "A line or jingle", "A character", "Nothing yet"], sample: 'The yellow tube + the line "bina dupatta"' },
];
