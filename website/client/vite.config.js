import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite serves the React app with hot reload; /api is proxied to the Node service.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
});
