import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Resolves the "@/…" import alias from tsconfig.json so tested modules can use it.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
