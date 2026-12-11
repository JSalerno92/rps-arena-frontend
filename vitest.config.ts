import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/**/*.d.ts",
        "src/api/contracts.ts",
        "src/main.tsx",
      ],
      reporter: ["text", "html", "json-summary"],
    },
  },
  esbuild: { jsx: "automatic" },
});
