import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: { allowedHosts: ["nzwft-91-73-11-232.a.free.pinggy.link"] },
  test: {
    environment: "jsdom",
    setupFiles: "./tests/support/setup.js",
    // Worktrees are other checkouts with their own copy of the tests
    exclude: [...configDefaults.exclude, ".claude/worktrees/**"],
    maxWorkers: 4,
    // The address of the pages in jsdom, so that requests are same-origin
    env: { VITE_API_BASE_URL: "http://localhost:3000/api" },
  },
});
