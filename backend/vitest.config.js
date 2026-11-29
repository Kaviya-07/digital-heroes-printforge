import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    pool: "threads",
    maxWorkers: 1,
    minWorkers: 1,
    testTimeout: 10000,
    include: ["tests/**/*.test.js"],
  },
});
