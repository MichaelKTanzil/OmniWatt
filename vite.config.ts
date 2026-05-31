import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./"),
      },
    },
    server: {
      host: "0.0.0.0",
      port: parseInt(process.env.PORT || "8080"),
      hmr: process.env.DISABLE_HMR !== "true",
    },
    preview: {
      host: "0.0.0.0",
      port: parseInt(process.env.PORT || "8080"),
      allowedHosts: true, // Testing All Hosts Deploy
    },
  };
});
