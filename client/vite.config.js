import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The browser only talks to Vite, which passes /api on to the server, so no CORS is needed.
const proxy = { '/api': 'http://localhost:5001' };

export default defineConfig({
  plugins: [react()],
  // The client needs no environment variables, so no .env files are loaded.
  envDir: false,
  server: { proxy },
  preview: { proxy },
  test: {
    environment: 'jsdom',
    setupFiles: './test/setup.js',
  },
});
