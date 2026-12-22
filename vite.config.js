import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Relative base so the build works whether hosted at a domain root or a subfolder
  // (e.g. GitHub Pages project sites, Netlify, Vercel).
  base: './',
});
