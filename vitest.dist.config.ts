import { defineConfig } from 'vitest/config';

// Tests del sitio construido (dist/). Se ejecutan después de `astro build`.
export default defineConfig({
  test: {
    include: ['tests/dist/**/*.test.ts'],
  },
});
