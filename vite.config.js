import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  root: 'web',
  base: './',
  publicDir: 'public',
  plugins: [
    {
      name: 'inject-app-version',
      transformIndexHtml(html) {
        return html.replace(/%APP_VERSION%/g, pkg.version || '0.0.0');
      }
    }
  ],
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
