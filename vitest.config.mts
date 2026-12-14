import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Logic tests run in Node. Component tests opt into a browser-like DOM with
// `// @vitest-environment happy-dom` at the top of the file.
// (happy-dom instead of jsdom: it supports Node 22 as well as Node 24.)
export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}", "lib/**/*.test.ts"],
    setupFiles: ["tests/setup-matchers.ts"],
  },
});
