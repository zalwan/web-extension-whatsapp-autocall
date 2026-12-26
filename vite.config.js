import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  base: "./",
  plugins: [svelte()],
  build: {
    outDir: "popup",
    emptyOutDir: true,
    rollupOptions: {
      input: "popup.html"
    }
  }
});
