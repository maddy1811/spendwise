import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // In development the browser calls /api on the Vite server, which forwards
    // to Express. This avoids CORS issues and hard-coded API URLs.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
