import type { AstroIntegration } from 'astro';

/**
 * Páginas solo en desarrollo (`astro dev`): la de estilos (tokens, tipografías,
 * estados, espacios, sombras y contraste medido) y la unidad de prueba de los
 * tests pintada con la página de unidad real. No existen en el build.
 */
export function paginaDeEstilos(): AstroIntegration {
  return {
    name: 'pagina-de-estilos',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command === 'dev') {
          injectRoute({ pattern: '/estilos', entrypoint: './src/dev/estilos.astro' });
          injectRoute({ pattern: '/unidad-de-prueba', entrypoint: './src/dev/unidad.astro' });
        }
      },
    },
  };
}
