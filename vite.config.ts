import { defineConfig } from 'vite';

// base relativa: el mismo build sirve para GitHub Pages, Electron (file://) y Capacitor.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', chunkSizeWarningLimit: 2000 }
});
