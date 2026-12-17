import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The whole site is static: `next build` writes it to out/, which Cloudflare
  // serves (wrangler.jsonc). The old redirects live in public/_redirects.
  output: "export",
  // NEXT_BUILD_CPUS=6 builds the ~12,000 pages with fewer workers, for a local
  // machine that runs out of memory with one worker per core. Unset: Next's default.
  ...(process.env.NEXT_BUILD_CPUS ? { experimental: { cpus: Number(process.env.NEXT_BUILD_CPUS) } } : {}),
};

export default nextConfig;
