import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, externalizeDepsPlugin } from "electron-vite";

export default defineConfig({
  // Workspace packages publish TypeScript sources. They must be bundled into
  // Electron's main process: Node refuses to strip types under app.asar/node_modules.
  main: { plugins: [externalizeDepsPlugin({ exclude: ["@pickup/api"] })] },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: { rollupOptions: { output: { format: "cjs" } } },
  },
  renderer: {
    root: resolve(__dirname, "src/renderer"),
    resolve: { alias: { "@": resolve(__dirname, "src/renderer/src") } },
    plugins: [react()],
    worker: { format: "es" },
  },
});
