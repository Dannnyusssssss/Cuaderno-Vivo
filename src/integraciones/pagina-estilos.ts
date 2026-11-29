import type { AstroIntegration } from 'astro';

/**
 * Página de estilos solo en desarrollo (`astro dev`): tokens, tipografías,
 * estados, espacios, sombras y contraste medido. No existe en el build.
 */
export function paginaDeEstilos(): AstroIntegration {
  return {
    name: 'pagina-de-estilos',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command === 'dev') {
          injectRoute({ pattern: '/estilos', entrypoint: './src/dev/estilos.astro' });
        }
      },
    },
  };
}
