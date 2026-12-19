// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { satteri } from '@astrojs/markdown-satteri';
import { SITE } from './src/config/site.ts';
import { paginaDeEstilos } from './src/integraciones/pagina-estilos.ts';
import { mdxCerrado } from './src/integraciones/mdx-cerrado.ts';
import { anclasSubtema } from './src/integraciones/anclas-subtema.ts';
import { clavesSubtema } from './src/integraciones/claves-subtema.ts';
import { cajasTeclado } from './src/integraciones/cajas-teclado.ts';
import { codigoCpp } from './src/integraciones/codigo-cpp.ts';
import { precargaModos } from './src/integraciones/precarga-modos.ts';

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
  // Al terminar el build, cada página con la isla de modos precarga su módulo y
  // sus importaciones estáticas (LCP al entrar por un ancla, Hito 4 P3).
  integrations: [mdx(), paginaDeEstilos(), precargaModos()],
  // Sin barra de desarrollo: algunas de sus secciones consultan servicios externos.
  devToolbar: { enabled: false },
  markdown: {
    // Los títulos de subtema llevan el id de su número («1.3.2» → #1-3-2). Tras
    // el registro cerrado, se revisan <Clave> y <Critico> y se añade a cada
    // subtema con claves su lista «Claves de este subtema». Los bloques ```cpp
    // toman color con el tokenizador propio (solo se admiten cpp y text).
    processor: satteri({
      mdastPlugins: [mdxCerrado, clavesSubtema],
      hastPlugins: [anclasSubtema, codigoCpp, cajasTeclado],
    }),
    // El resaltado de código lo hace un tokenizador propio con clases (también
    // el de los bloques del Markdown, plugin codigo-cpp): los resaltadores
    // incluidos usan estilos en línea que la CSP bloquea.
    syntaxHighlight: false,
  },
  security: {
    csp: {
      directives: [...directivasCsp],
    },
  },
});
