import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Los tests de dist/ necesitan el sitio construido: `npm run test:dist`.
    exclude: ['tests/dist/**', 'node_modules/**'],
    testTimeout: 30_000,
  },
});
