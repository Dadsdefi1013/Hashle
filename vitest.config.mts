import { defineConfig } from "vitest/config";

// Phase 0: game logic tests run in Node.
// Component tests (jsdom + React Testing Library) get added in Phase 1.
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts", "lib/**/*.test.ts"],
  },
});
