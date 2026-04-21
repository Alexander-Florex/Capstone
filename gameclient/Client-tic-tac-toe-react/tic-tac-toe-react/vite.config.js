import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react({ include: '**/*.{jsx,js}' })],
  resolve: { extensions: ['.js', '.jsx', '.json'] },
  envPrefix: 'VITE_',

  server: {
    port: 3000,
    host: true,
    open: true,
    // Dev proxy: only active locally, not in production build
    proxy: {
      '/api':  { target: 'http://localhost:5000', changeOrigin: true },
      '/hubs': { target: 'http://localhost:5000', changeOrigin: true, ws: true },
    },
  },

  build: { outDir: 'dist', sourcemap: false },

  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.jsx?$/,
    exclude: [],
  },
  optimizeDeps: {
    esbuildOptions: { loader: { '.js': 'jsx' } },
  },
});
