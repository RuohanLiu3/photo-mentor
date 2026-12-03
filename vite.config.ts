import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react({ jsxImportSource: "@frame/i18n" })],
  resolve: {
    alias: {
      "@frame/i18n": fileURLToPath(new URL("./src/i18n", import.meta.url)),
    },
  },
  base: "./",
  server: { proxy: { "/api/portrait": "http://127.0.0.1:8787" } },
});
