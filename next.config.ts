import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This folder is the project, even when a parent folder has its own
  // package-lock.json (Next.js would otherwise warn on every start).
  outputFileTracingRoot: __dirname,
  outputFileTracingExcludes: {
    "/*": ["./app/backend/.venv/**/*"],
  },
};

export default nextConfig;
