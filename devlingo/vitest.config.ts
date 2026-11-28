import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/**/test/**/*.test.ts'],
    environment: 'node',
  },
  resolve: {
    alias: {
      '@devlingo/core': new URL('./packages/core/src/index.ts', import.meta.url).pathname,
      '@devlingo/content': new URL('./packages/content/src/index.ts', import.meta.url).pathname,
      '@devlingo/store': new URL('./packages/store/src/index.ts', import.meta.url).pathname,
    },
  },
});
