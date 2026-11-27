import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  generateBuildId: async () => process.env.GIT_HASH || null,
  /* config options here */
};

export default nextConfig;
