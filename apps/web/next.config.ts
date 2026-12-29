import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@pulsedesk/core", "@pulsedesk/db", "@pulsedesk/media", "@pulsedesk/connectors", "@pulsedesk/growth"],
  serverExternalPackages: ["@prisma/client", "bullmq", "ioredis"],
};

export default nextConfig;
