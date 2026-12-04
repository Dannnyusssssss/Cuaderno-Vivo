import type { AstroIntegration } from 'astro';

/**
 * Páginas solo en desarrollo (`astro dev`): la de estilos (tokens, tipografías,
 * estados, espacios, sombras y contraste medido), la unidad de prueba de los
 * tests pintada con la página de unidad real y el prototipo del bloque Estudio
 * (Hito 3.1 C0) y la maqueta de «Resaltar claves» (Hito 3.1 E0). No existen
 * en el build.
 */
export function paginaDeEstilos(): AstroIntegration {
  return {
    name: 'pagina-de-estilos',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command === 'dev') {
          injectRoute({ pattern: '/estilos', entrypoint: './src/dev/estilos.astro' });
          injectRoute({ pattern: '/unidad-de-prueba', entrypoint: './src/dev/unidad.astro' });
          injectRoute({ pattern: '/estudio-prototipo', entrypoint: './src/dev/estudio.astro' });
          injectRoute({ pattern: '/claves-prototipo', entrypoint: './src/dev/claves.astro' });
        }
      },
    },
  };
}
