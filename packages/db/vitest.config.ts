import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // اختبارات قاعدة البيانات بتشتغل على قاعدة واحدة، فلازم تمشي واحدة ورا التانية
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
