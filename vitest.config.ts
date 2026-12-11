import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

/**
 * Vitest had no configuration in this repo, so `src/lib/classCallEngine.test.ts`
 * was never actually executed — Vitest reported "No test suite found" and the
 * script inside it silently did nothing.
 *
 * The engine under test reads and writes `localStorage`, so these run in jsdom
 * rather than node. `environmentMatchGlobs` keeps any future pure-logic test on
 * the faster node environment.
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules", ".next", "dist", "out"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/lib/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/**/*.d.ts"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
