import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const pkg = (name: string) => fileURLToPath(new URL(`../../packages/${name}/src/index.ts`, import.meta.url));

export default defineConfig({
  plugins: [react()],
  // Relative base so the static build works from any path or host.
  base: './',
  resolve: {
    alias: {
      '@devlingo/core': pkg('core'),
      '@devlingo/content': pkg('content'),
      '@devlingo/store': pkg('store'),
    },
  },
  // Pyodide resolves its own wasm and stdlib at runtime; pre-bundling breaks that.
  optimizeDeps: { exclude: ['pyodide'] },
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { host: true, port: 5173 },
});
