
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  server: {
    port: 5173,
  },

  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{js,jsx}"],
    pool: "threads",
    maxWorkers: 1,
    minWorkers: 1,
  },
});
