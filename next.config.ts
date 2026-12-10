import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pg và PGlite chạy phía server, không để Next.js gộp (bundle) vào code
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
   allowedDevOrigins: ['192.168.1.138'],
};

export default nextConfig;
