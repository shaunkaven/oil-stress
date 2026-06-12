import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/oil-stress/",
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1300,
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ["echarts", "echarts-for-react"]
        }
      }
    }
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/oil-stress/api": {
        target: "http://127.0.0.1:8710",
        rewrite: (path) => path.replace(/^\/oil-stress\/api/, "/api")
      },
      "/api": "http://127.0.0.1:8710"
    }
  }
});
