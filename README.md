<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
    <img src="docs/assets/banner-light.svg" alt="Fastcut: ads written for the fast mind" width="100%">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-1b1a17?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/AI-via%20Inference%20Switchboard-ff6a2b?style=flat-square" alt="AI via Inference Switchboard">
  <img src="https://img.shields.io/badge/engine-private-3aa66b?style=flat-square" alt="Engine: private">
  <img src="https://img.shields.io/badge/status-v1-1f9d63-c98a00?style=flat-square" alt="Status: v1">
</p>

<p align="center">
  <b>Ad scripts, messages and ad tests for the part of the mind that decides first.</b><br>
  It reads what your category already says, leaves it out, and tells you which principle every beat is built on.
</p>

<p align="center">
  <a href="#what-is-this">What is this</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#whats-private-and-why">What's private</a> ·
  <a href="docs/setup.md">Setup</a>
</p>

<br>

## What is this

Fastcut does three jobs:

- **Write ads.** A short chat about the brand and the ad, then takes written second by second: picture, sound, on-screen text, and why each beat is there.
- **Write messages.** WhatsApp, email, SMS and push copy, each written to the rules of its inbox.
- **Test an ad.** Paste a YouTube link or a script. Get a score, the moments where people drift, and the three fixes that matter, next to one rival if you like.

The mascot is a croc whose jaw is a clapperboard. It snaps when a take is written.

## Why

Brands need far more ads than they can afford to make, so most of them now ask a general AI model. Those models learn from the ads that already exist and give back more of the same, so every brand in a category starts to sound alike.

Fastcut starts somewhere else: with how people actually decide. Most ads are judged in a second or two, on feeling and on familiar cues, before anyone thinks about them. That is the job Fastcut writes for.

## Caveats

- **The engine isn't in this repo.** The behavioural engine and the category scan are private (see below). Without them the app runs, but it can't write or test.
- **The test is a pre-screen, not a forecast.** It compares and improves ads before real testing; it doesn't predict sales.
- **The category scan reads public ad libraries through community tools.** They can stop working when the platforms change; Fastcut then falls back to links you can open yourself.
- **v1.** Write ads, Write messages and Test an ad all work, on free AI models through the Switchboard (300 calls a day, a per-visitor limit, plain messages when it runs out).
- **YouTube transcripts are pasted, not fetched.** YouTube doesn't let tools read transcripts, so a link brings the title and thumbnail and you paste the transcript. The tester reads words and timecodes, not pictures.
- **Scores move a little between runs.** Each test averages two independent judgements; use the score to compare ads, not as a fixed grade.
- **Scans are refreshed, not live.** Meta's Ad Library refuses requests from cloud servers, so category scans run where Meta allows them and are saved privately; the site reads the latest saved scan. A category with no saved scan is written from general knowledge, and the page says so.

## How it works

```
 brief chat ──► category scan ──► behavioural engine ──► takes, second by second
 (up to 15 Qs)   (live ads of the     (principles + laws,     (each beat says which
                  most visible         picked by the brief)     principle it uses)
                  D2C and famous
                  brands)                     │
                                              ▼
                                   Inference Switchboard ──► any free model with room
```

1. **A short chat.** Brand questions once (saved as a brand kit), then the ad. About 60% are a tap with an "Other" write-in; the rest are in your own words. Follow-ups are chosen by the engine from your answers, and each says why it's being asked.
2. **The category scan.** Fastcut reads the live ads of a blend of brands in your category: well-known D2C brands, household names, and emerging brands it spots in the ad library that week. It marks what they all repeat and sums it up in five points. Long-running ads count more: brands keep the ones that work.
3. **The engine.** Your answers pick the principles that fit: distinctiveness, distinctive brand assets, framing, picture superiority, the peak-end rule, social proof, anchoring and others. The clichés from the scan are banned.
4. **The writing.** Takes are written through the Switchboard, then checked against the laws before you see them.

## What's private, and why

Two parts hold the thinking, and both live outside this repo, on my machine, read only by the server:

| Part | What it is | What the app gets |
|---|---|---|
| **The behavioural engine** | About 100 behavioural principles drawn from behavioural science and advertising-effectiveness research, each with the evidence behind it; 15 laws with checks; channel rules for messages; a 7-step writing playbook; and a layer of peer-reviewed findings | Finished takes and reports, plus the plain-language reason for each choice |
| **The category scan** | A curated list of the most visible D2C and household brands in India across about 20 categories, the rules that spot emerging brands live, the matching that finds each brand's ad page, the filters that drop retailers and marketplaces, and the weighting of long-running ads | The brands and live ads it found, with links back to the source |

The scan is built to stand alone, because it may become its own tool.

The app finds the private engine through one setting, `FASTCUT_PRIVATE_DIR`. `/api/health` tells you whether it's connected.

## What you get

| | |
|---|---|
| **Second-by-second scripts** | Picture, sound, on-screen text and brand-on-screen for every second, with the principle behind each beat |
| **A category scan you can see** | D2C, household and emerging brands, their live ads, five points on what they all say, and what nobody owns yet |
| **Reasons, not vibes** | Every take names the behavioural principles it uses and which answer in your brief triggered them |
| **Unscored writing, scored tests** | Written takes are never scored; tested ads get one score, plus an optional rival scored the same way |
| **Export** | CSV with one row per second for every take; PDF with one page per take |
| **One AI endpoint** | All model calls go through the Inference Switchboard, so no keys live in the app |

## Run it

```bash
npm install
cp .env.example .env.local   # set FASTCUT_PRIVATE_DIR and the Switchboard settings
npm run dev
```

Deploying to Vercel through GitHub, and keeping the engine private while you do, is in the [setup guide](docs/setup.md). The clickable design prototype is at `/mockups/app.html` once it's running.

## Files that matter

| File | What it holds |
|---|---|
| `src/app/` | Pages (home, write ads, messages, test, about) and `/api/health` |
| `src/components/` | Top bar, the croc, the hero that writes a script on every snap |
| `src/lib/engine.ts` | Server-only bridge to the private engine |
| `src/lib/switchboard.ts` | Server-only client for the Inference Switchboard |
| `scripts/fetch-engine.mjs` | At build time on Vercel, pulls the private engine from a private repo |
| `docs/mockups/` | The design prototype |

## License

All rights reserved for now. The code may be opened later; the engine stays private.

Built by Sooraj Ram.
