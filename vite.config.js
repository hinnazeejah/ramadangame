import { defineConfig } from 'vite';

// base './' makes the build work from any sub-path (GitHub Pages project sites, Vercel, Netlify...)
export default defineConfig({
  base: './',
  build: { target: 'es2019', assetsInlineLimit: 0 },
  server: { host: true },
});
