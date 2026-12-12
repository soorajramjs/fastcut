# Setup

## Needs
- Node 22 or newer
- The private engine folder (not in this repo). On my machine: `D:\fastcut-private`, holding `brain\` and `scan\`.
- A key from your own [Inference Switchboard](../../inference-switchboard) for the AI calls (step 2 onwards).

## Run
```powershell
npm install
copy .env.example .env.local
npm run dev
```
Open http://localhost:3000. Check the wiring at http://localhost:3000/api/health:
- `engine: connected`: the private engine was found.
- `switchboard: configured`: the AI endpoint is set.

## Settings (`.env.local`)
| Setting | What it is |
|---|---|
| `FASTCUT_PRIVATE_DIR` | Path to the private engine folder |
| `SWITCHBOARD_URL` | Your switchboard's OpenAI-compatible endpoint, ending in `/v1` |
| `SWITCHBOARD_KEY` | A per-app key from the switchboard (`npm run new-app-key` there) |

## The category scan
The scan is Python and runs inside the private folder:
```powershell
cd D:\fastcut-private\scan
.venv\Scripts\python -I scan.py "sunscreen"
```
The app will call it from the server in step 2.

## Deploying (GitHub → Vercel)
1. **Two repos, pushed with GitHub Desktop.**
   - `D:\Musings\fastcut` → a GitHub repo (public or private, your call).
   - `D:\fastcut-private` → a **private** repo, e.g. `fastcut-private`. Its `.gitignore` keeps `data/`, the venv and scan output on your machine.
2. **A read-only token for the engine.** GitHub → Settings → Developer settings → Fine-grained tokens → new token,
   only the `fastcut-private` repo, permission *Contents: Read-only*.
3. **Import `fastcut` in Vercel** (Add New → Project → pick the repo). Framework: Next.js, no other settings.
4. **Environment variables** (Production and Preview):

   | Name | Value |
   |---|---|
   | `FASTCUT_ENGINE_REPO` | `<your-github-user>/fastcut-private` |
   | `FASTCUT_ENGINE_TOKEN` | the read-only token |
   | `SWITCHBOARD_URL` | `https://inference-switchboard.vercel.app/v1` |
   | `SWITCHBOARD_KEY` | Fastcut's key (in `.env.local`, and in the switchboard's private `keys.env`) |

   Leave `FASTCUT_PRIVATE_DIR` unset on Vercel.
5. **Deploy.** The build log shows `fetch-engine: 7 brain files ready`. If the token or repo is wrong, the build stops on purpose.
6. **Check** `https://<your-app>.vercel.app/api/health` → `engine: connected`, `switchboard: configured`.

The category scan is Python and doesn't run on Vercel yet; the deployed app gets it in a later step.

## The Switchboard key
Fastcut has its own app key (`fastcut`, capped at 300 calls a day) in the switchboard's private `keys.env`.
The live switchboard only accepts it after:
```powershell
cd D:\Musings\inference-switchboard
npm run sync-keys -- APP_KEYS
npx vercel --prod
```
Then, locally: http://localhost:3000/api/health?ai=1 should say `"ai": {"ok": true, ...}`.

## Keeping the engine private
- Never copy `brain\` or `scan\` into this folder; `.gitignore` blocks them as a safety net.
- `engine.ts` and `switchboard.ts` import `server-only`, so the build fails if anything tries to send them to the browser.
- `/api/health` shows counts only in development.
