import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // محرك الحساب مكتوب TypeScript ومش متبني، فـ Next بيبنيه مع الموقع
  transpilePackages: ["@saqf/engine"],
};

export default nextConfig;
