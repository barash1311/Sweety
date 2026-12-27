import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    setupFiles: ['./tests/helpers/setupEnv.js'],
    testTimeout: 15000,
    hookTimeout: 15000,
    fileParallelism: false,
  },
});
