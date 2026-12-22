import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Native SQLite driver stays a plain Node require on the server.
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  // The Vercel demo database built by `npm run build:vercel` ships with every server function.
  outputFileTracingIncludes: { "/**": ["./prisma/demo.db"] },
  experimental: {
    // Meeting recordings and documents are uploaded through Server Actions (limit enforced again in code: 50 MB).
    serverActions: { bodySizeLimit: "55mb" },
    proxyClientMaxBodySize: "55mb",
  },
  redirects() {
    return [{ source: "/", destination: "/dashboard", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
