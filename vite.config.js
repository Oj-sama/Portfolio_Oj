import { defineConfig } from 'vite';
import pages from './plugins/pages.js';

// BASE lets the site live in a sub-folder, e.g. BASE=/portfolio/ for a GitHub Pages project site.
export default defineConfig({
  base: process.env.BASE || '/',
  plugins: [pages()],
  appType: 'custom',
  build: {
    outDir: 'dist',
    manifest: true,
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    rolldownOptions: { input: { main: 'src/main.js' } },
  },
  server: { port: 5173, strictPort: false },
  preview: { port: 4173 },
});
