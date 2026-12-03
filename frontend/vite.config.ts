/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Backend (ASP.NET Core) address used by the dev proxy. Override with API_TARGET=http://localhost:5090 (e.g. a mock server).
const apiTarget = process.env.API_TARGET ?? 'http://localhost:5080'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Separate dep-optimizer caches let several dev servers run side by side (VITE_CACHE_DIR=node_modules/.vite-xyz).
  cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  server: {
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
    },
  },
  preview: {
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
    },
  },
  build: {
    // The production build is served by the ASP.NET Core backend.
    outDir: '../src/DentalAtlas.Api/wwwroot',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
  },
  worker: {
    format: 'es',
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
