import "server-only";
import fs from "node:fs";
import path from "node:path";

/**
 * The private engine: the behavioural brain (principles, laws, playbook, channel rules, research)
 * and the category scan (seeded brands, page matching, ad pulls). It lives outside this repo, at
 * FASTCUT_PRIVATE_DIR, and is only ever read on the server. Nothing from it is sent to the browser
 * except the finished output (takes, messages, reports) and the plain-language reasons attached to them.
 */
const BRAIN_FILES = ["biases", "laws", "playbook", "channels", "research", "rules", "cards_index"] as const;
type BrainFile = (typeof BRAIN_FILES)[number];

export function engineDir(): string | null {
  // Local: FASTCUT_PRIVATE_DIR points at the private folder.
  // Vercel: scripts/fetch-engine.mjs pulls the brain into .engine/ at build time.
  const dir = process.env.FASTCUT_PRIVATE_DIR;
  if (dir && fs.existsSync(dir)) return dir;
  const built = path.join(process.cwd(), ".engine");
  return fs.existsSync(built) ? built : null;
}

const cache = new Map<string, unknown>();

/** Load one brain file (server only). Throws a clear error when the engine isn't connected. */
export function brain<T = unknown>(name: BrainFile): T {
  const dir = engineDir();
  if (!dir) throw new Error("Fastcut's private engine isn't connected. Set FASTCUT_PRIVATE_DIR (see docs/setup.md).");
  const file = path.join(dir, "brain", `${name}.json`);
  if (!cache.has(file)) cache.set(file, JSON.parse(fs.readFileSync(file, "utf-8")));
  return cache.get(file) as T;
}

function count(x: unknown): number {
  if (Array.isArray(x)) return x.length;
  if (x && typeof x === "object") {
    const o = x as Record<string, unknown>;
    for (const k of ["laws", "cards", "rules", "papers", "steps", "items"]) if (Array.isArray(o[k])) return (o[k] as unknown[]).length;
    return Object.keys(o).length;
  }
  return 0;
}

/** Is the engine wired up? Counts are only shown outside production. */
export function engineStatus() {
  const dir = engineDir();
  if (!dir) return { connected: false as const };
  const brainParts = Object.fromEntries(
    BRAIN_FILES.map((f) => {
      try { return [f, count(brain(f))]; } catch { return [f, 0]; }
    }),
  ) as Record<BrainFile, number>;
  const scanReady = fs.existsSync(path.join(dir, "scan", "scan.py"));
  return { connected: true as const, brain: brainParts, scan: scanReady };
}
