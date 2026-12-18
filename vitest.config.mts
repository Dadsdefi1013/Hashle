import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Logic tests run in Node. Component tests opt into a browser-like DOM with
// `// @vitest-environment happy-dom` at the top of the file.
// (happy-dom instead of jsdom: it supports Node 22 as well as Node 24.)
export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // The real package throws outside a Next.js server build; tests need to import it.
      "server-only": fileURLToPath(
        new URL("./tests/stubs/server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}", "lib/**/*.test.ts"],
    setupFiles: ["tests/setup-matchers.ts"],
    // Run tests in a non-UTC time zone so any accidental use of local time fails loudly.
    env: { TZ: "America/New_York" },
  },
});
