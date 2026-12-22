import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const pkgJson = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, "package.json"), "utf-8")
) as { version?: string };

const buildPlatform = process.env.VERCEL_PROJECT_ID
  ? "vercel"
  : process.env.SITE_ID
    ? "netlify"
    : process.env.CF_PAGES_URL
      ? "cloudflare"
      : "";

const rawSiteId =
  process.env.VERCEL_PROJECT_ID ||
  process.env.SITE_ID ||
  process.env.CF_PAGES_URL ||
  "";

const buildSiteHash = rawSiteId
  ? crypto
      .createHash("sha256")
      .update(`birthday-bloom:${buildPlatform}:${rawSiteId}`)
      .digest("hex")
  : "";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  define: {
    __BB_SITE_HASH__: JSON.stringify(buildSiteHash),
    __BB_PLATFORM__: JSON.stringify(buildPlatform),
    __BB_APP_VERSION__: JSON.stringify(pkgJson.version ?? "unknown"),
  },
  envPrefix: ['VITE_', 'NEXT_PUBLIC_', 'PHOTO', 'BIRTHDAY_', 'PASSWORD', 'PASS'],
  server: {
    host: "0.0.0.0",
    port: 5000,
  },
  build: {
    // Ensure fresh builds - no cache
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1000,
    // Add cache busting with content hashes.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('Cake3D') ||
            id.includes('CakeKnife3D')
          ) {
            return 'three';
          }
          if (
            id.includes('hindiTemplates') ||
            id.includes('bengaliTemplates') ||
            id.includes('frenchTemplates')
          ) {
            return 'templates';
          }
          if (id.includes('node_modules')) {
            if (
              id.includes('three') ||
              id.includes('@react-three') ||
              id.includes('@react-spring')
            ) {
              return 'three';
            }
            if (id.includes('framer-motion')) {
              return 'framer-motion';
            }
            if (id.includes('radix-ui') || id.includes('@radix-ui')) {
              return 'radix-ui';
            }
            return 'vendor';
          }
        },
        entryFileNames: '[name].[hash].js',
        chunkFileNames: '[name].[hash].js',
        assetFileNames: '[name].[hash][extname]',
      },
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
}));
