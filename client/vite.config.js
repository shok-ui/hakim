import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The dev server proxies /api requests to the Hakim API.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The preview gateway forwards requests with its own public host name
    // (e.g. *.fcapp.run), so the dev server must accept any forwarded host.
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true
      }
    }
  }
});
