import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  root: resolve(__dirname),
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
  server: {
    port: 5190,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3999',
        changeOrigin: true,
      },
    },
  },
});
