import { defineConfig } from 'vite';

export default defineConfig({
  root: 'web',
  base: './',
  publicDir: 'public',
  build: {
    outDir: '../dist',
    emptyOutDir: true
  },
  worker: {
    format: 'es'
  },
  server: {
    port: 5173
  }
});
