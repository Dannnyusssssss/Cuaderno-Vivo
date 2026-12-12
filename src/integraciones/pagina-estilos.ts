import type { AstroIntegration } from 'astro';

/**
 * Páginas solo en desarrollo (`astro dev`): la de estilos (tokens, tipografías,
 * estados, espacios, sombras y contraste medido), la unidad de prueba de los
 * tests pintada con la página de unidad real y el prototipo del bloque Estudio
 * (Hito 3.1 C0), la maqueta de «Resaltar claves» (Hito 3.1 E0) y la de
 * «Primera victoria», «Antes de tocar el teclado» y las pistas por nivel
 * (Hito 3.2 C0), la maqueta A0 del Hito 6 y la teoría de la Unidad 2.2 antes de
 * publicarse (Hito 6 C3). No existen en el build.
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
          injectRoute({ pattern: '/c0-prototipo', entrypoint: './src/dev/c0.astro' });
          // Maqueta A0 del Hito 6 (bloques de ordenación, cubetas, cintas y hash).
          injectRoute({ pattern: '/a0-hito6-prototipo', entrypoint: './src/dev/a0-hito6.astro' });
          // Teoría de la Unidad 2.2 antes de publicarse (Hito 6 C3).
          injectRoute({ pattern: '/unidad-2-2-previa', entrypoint: './src/dev/unidad-2-2.astro' });
        }
      },
    },
  };
}
