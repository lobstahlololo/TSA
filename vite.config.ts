import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base so the built game runs from any folder or a static file server.
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
