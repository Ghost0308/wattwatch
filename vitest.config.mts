import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      // The screens only wire these modules to React Native, so the logic and
      // the SQL are what's measured.
      include: ["src/lib/**/*.ts", "src/db/**/*.ts"],
      thresholds: { statements: 95, branches: 90, functions: 95, lines: 95 },
    },
  },
});
