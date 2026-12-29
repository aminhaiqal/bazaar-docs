import type { NextConfig } from "next";

const config: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  output: process.env.NEXT_PUBLIC_BASE_PATH ? "export" : undefined,
  devIndicators: false,
  turbopack: { root: process.cwd() },
};

export default config;
