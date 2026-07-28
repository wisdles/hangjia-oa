import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 是原生模块，需要特殊处理
  serverExternalPackages: ["better-sqlite3"],
  // 独立输出模式，便于部署
  output: "standalone",
  // 构建时忽略 TypeScript 错误
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
