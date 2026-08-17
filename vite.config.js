import { defineConfig } from 'vite';
import { resolve } from 'path';

// The base path the app is served from.
// For GitHub Pages project sites this must be '/' + repository name (e.g. '/bangladesh-watch/'),
// or leave '/' when deploying to a custom domain / root path.
const base = process.env.VITE_BASE_URL || '/';

export default defineConfig({
  base,
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
    },
  },
  server: {
    port: 5173,
    open: false,
  },
});
