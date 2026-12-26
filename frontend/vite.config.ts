import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig(({ mode }) => {
  // loadEnv exposes .env values to this config file (process.env does not
  // include VITE_* variables automatically).
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      port: 5173,
      proxy: {
        // Proxy API calls to the Express backend during development.
        "/api": {
          target: env.VITE_API_PROXY || "http://localhost:5000",
          changeOrigin: true,
        },
      },
    },
  };
});
