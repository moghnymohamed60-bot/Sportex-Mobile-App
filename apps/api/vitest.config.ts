import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // esbuild and oxc do not emit the decorator metadata that Nest reads.
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    setupFiles: ['test/database-per-file.ts'],
    maxWorkers: 4,
    // Long workflows need more than the default 5 seconds on a slow computer.
    testTimeout: 20_000,
  },
});
