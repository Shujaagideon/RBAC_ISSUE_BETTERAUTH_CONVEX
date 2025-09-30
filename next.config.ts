import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [new URL('https://valiant-seal-575.convex.cloud/**'), new URL('https://images.unsplash.com/**'), {
      protocol: "https",
      hostname: "images.unsplash.com",
    } , new URL('https://mmg.whatsapp.net/**'), {
      protocol: "https",
      hostname: "mmg.whatsapp.net",
    }],
  },
  async rewrites() {
    return [];
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
