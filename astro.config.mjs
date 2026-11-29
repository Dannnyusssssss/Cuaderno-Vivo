// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { satteri } from '@astrojs/markdown-satteri';
import { SITE } from './src/config/site.ts';
import { paginaDeEstilos } from './src/integraciones/pagina-estilos.ts';
import { mdxCerrado } from './src/integraciones/mdx-cerrado.ts';

// Directivas de la política de seguridad de contenido que se suman a las que
// Astro genera con hashes (script-src y style-src). Solo recursos propios.
const directivasCsp = /** @type {const} */ ([
  "default-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
]);

export default defineConfig({
  site: SITE.origin,
  base: SITE.base,
  output: 'static',
  // El contenido MDX solo puede usar Markdown y los componentes registrados.
  integrations: [mdx(), paginaDeEstilos()],
  // Sin barra de desarrollo: algunas de sus secciones consultan servicios externos.
  devToolbar: { enabled: false },
  markdown: {
    processor: satteri({ mdastPlugins: [mdxCerrado] }),
    // El resaltado de código lo hace un tokenizador propio con clases:
    // los resaltadores incluidos usan estilos en línea que la CSP bloquea.
    syntaxHighlight: false,
  },
  security: {
    csp: {
      directives: [...directivasCsp],
    },
  },
});
