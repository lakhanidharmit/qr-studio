/**
 * Vite configuration for QR Studio.
 *
 * Uses @vitejs/plugin-react for JSX transform.
 */

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 1024,
    rollupOptions: {
      input: "index.html",
    },
  },
});
