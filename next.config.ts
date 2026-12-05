import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  env: { SITE: process.env.SITE || "milleresq" },
};

export default nextConfig;
