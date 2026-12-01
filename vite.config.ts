import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
// Worker Hono (/api/*) jalan langsung di dalam Vite lewat plugin cloudflare,
// jadi nggak perlu proxy ke wrangler dev terpisah.
export default defineConfig({
  plugins: [react(), cloudflare(), tailwindcss()],
});
