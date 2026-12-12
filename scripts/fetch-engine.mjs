// Runs before every build. On Vercel, it pulls the private engine's brain files from a PRIVATE GitHub repo
// into .engine/ (git-ignored), so the server can read them. Nothing is fetched when the settings are absent
// (local builds read FASTCUT_PRIVATE_DIR instead).
//
//   FASTCUT_ENGINE_REPO   owner/name of the private engine repo, e.g. soorajramjs/fastcut-private
//   FASTCUT_ENGINE_TOKEN  a fine-grained GitHub token with read-only "Contents" access to that one repo
//   FASTCUT_ENGINE_REF    branch or tag (default: main)
import fs from "node:fs";
import path from "node:path";

const repo = process.env.FASTCUT_ENGINE_REPO;
const token = process.env.FASTCUT_ENGINE_TOKEN;
const ref = process.env.FASTCUT_ENGINE_REF || "main";
const FILES = ["biases", "laws", "playbook", "channels", "research", "rules", "cards_index"];

if (!repo || !token) {
  console.log("fetch-engine: no FASTCUT_ENGINE_REPO/TOKEN, skipping (local builds use FASTCUT_PRIVATE_DIR).");
  process.exit(0);
}

const out = path.join(process.cwd(), ".engine", "brain");
fs.mkdirSync(out, { recursive: true });
let failed = 0;
for (const f of FILES) {
  const url = `https://api.github.com/repos/${repo}/contents/brain/${f}.json?ref=${encodeURIComponent(ref)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github.raw+json", "User-Agent": "fastcut-build" },
  });
  if (!res.ok) {
    console.error(`fetch-engine: ${f}.json -> HTTP ${res.status}`);
    failed++;
    continue;
  }
  const text = await res.text();
  JSON.parse(text); // fail loudly on a bad file
  fs.writeFileSync(path.join(out, `${f}.json`), text);
}
if (failed) {
  console.error(`fetch-engine: ${failed} file(s) missing. Stopping the build so the site never ships without its engine.`);
  process.exit(1);
}
console.log(`fetch-engine: ${FILES.length} brain files ready in .engine/brain`);
