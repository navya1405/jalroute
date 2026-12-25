import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Tests need nothing from .env, so do not load any env files.
  envDir: false,
  test: {
    // Each file starts its own in-memory MongoDB; the first run also downloads it.
    fileParallelism: false,
    hookTimeout: 300000,
  },
});
