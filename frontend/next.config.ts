import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  outputFileTracingRoot: path.resolve(__dirname), // this folder is inside the backend repo (monorepo)
  // forbidden() + forbidden.tsx give a real HTTP 403 page (used by /admin/users).
  experimental: { authInterrupts: true },
};

export default nextConfig;
