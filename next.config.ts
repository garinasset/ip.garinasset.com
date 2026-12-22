import type { NextConfig } from "next";

import { clientIpEndpoints } from "./config/clientIpEndpoints";

const nextConfig: NextConfig = {
  generateBuildId: async () => process.env.GIT_HASH || null,
  rewrites() {
    if (process.env.NODE_ENV !== "development") {
      return [];
    }

    return Object.values(clientIpEndpoints).flat().map(({ path, url }) => ({
      source: path,
      destination: url,
    }));
  },
  allowedDevOrigins: ['172.16.1.*'],
};

export default nextConfig;
