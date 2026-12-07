import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const apiServer = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:4000";
    return [{
      source: "/api/:path*",
      destination: `${apiServer}/api/:path*`,
    }];
  },
};

export default nextConfig;
