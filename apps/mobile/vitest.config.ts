import { defineConfig } from "vitest/config";

// الاختبارات هنا للمنطق بس (من غير React Native)
export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
});
