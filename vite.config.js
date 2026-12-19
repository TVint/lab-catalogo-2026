import { defineConfig } from 'vite';

export default defineConfig({
  base: '/lab-catalogo-2026/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
  },
  server: {
    port: 5173,
    open: false,
  },
});
