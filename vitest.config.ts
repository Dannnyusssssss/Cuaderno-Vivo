import { getViteConfig } from 'astro/config';

// getViteConfig: Vitest usa la configuración de Astro y puede compilar .astro
// (tests de componentes con el contenedor de Astro).
export default getViteConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Los tests de dist/ necesitan el sitio construido: `npm run test:dist`.
    exclude: ['tests/dist/**', 'node_modules/**'],
    testTimeout: 30_000,
  },
});
