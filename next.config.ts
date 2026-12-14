import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This folder is the project, even when a parent folder has its own
  // package-lock.json (Next.js would otherwise warn on every start).
  outputFileTracingRoot: __dirname,
  outputFileTracingExcludes: {
    "/*": ["./app/backend/.venv/**/*"],
  },
  // The production build uses Turbopack, which stops when it finds only a webpack
  // setting; the one below is for `next dev --webpack`.
  turbopack: {},
  webpack: (config, { dev }) => {
    if (dev) {
      // The app saves each group's time log in data/. Without this, every
      // save makes the dev server reload all open pages.
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules/**", "**/.git/**", "**/.next/**", "**/data/**", "**/app/backend/.venv/**"],
      };
    }
    return config;
  },
};

export default nextConfig;
