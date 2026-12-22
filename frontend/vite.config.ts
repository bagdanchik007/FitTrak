import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { readFileSync } from "node:fs";

const cert = process.env.FITTRACK_TLS_CERT;
const key = process.env.FITTRACK_TLS_KEY;
if (!!cert !== !!key) {
  throw new Error(
    "Für HTTPS werden FITTRACK_TLS_CERT und FITTRACK_TLS_KEY zusammen benötigt.",
  );
}

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  server: {
    https:
      cert && key
        ? { cert: readFileSync(cert), key: readFileSync(key) }
        : undefined,
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
