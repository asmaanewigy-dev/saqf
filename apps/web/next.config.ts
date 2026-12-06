import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // المحرك وقاعدة البيانات مكتوبين TypeScript ومش متبنيين، فـ Next بيبنيهم مع الموقع
  transpilePackages: ["@saqf/engine", "@saqf/shared", "@saqf/db"],
};

export default nextConfig;
