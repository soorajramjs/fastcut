import type { NextConfig } from "next";

// The behavioural engine lives outside this repo. On Vercel, scripts/fetch-engine.mjs pulls it into
// .engine/ before the build; this makes sure the server functions ship with it. Nothing reaches the browser.
const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/**": ["./.engine/**/*"],
  },
};

export default nextConfig;
