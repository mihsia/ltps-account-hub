import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'functions/tests/**/*.test.{js,ts}',
      'packages/sdk/src/**/*.test.{js,ts,tsx}',
      'console/src/**/*.test.{js,ts,tsx}',
      'scripts/**/*.test.{js,mjs}',
    ],
    exclude: ['rules-tests/**'],
  },
});
