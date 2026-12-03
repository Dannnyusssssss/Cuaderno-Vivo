// Plugin del procesador de Markdown de Astro (satteri, `hastPlugins`): da a cada
// título h2/h3 que empieza con el número de un subtema el id de ese número
// («## 1.3.2 Operaciones básicas» → id="1-3-2"). Corre antes del plugin de ids
// de Astro, que respeta un id ya puesto; los demás títulos siguen con el suyo.
// Esos títulos son el destino del índice de subtemas, así que también reciben
// tabindex="-1" para que el foco del teclado caiga en ellos al saltar.

import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';
import { anclaDeSubtema } from '../lib/anclas.ts';

type PluginHast = NonNullable<SatteriProcessorOptions['hastPlugins']>[number];

/** Id que hay que poner al título, o null si ya tiene uno o no empieza con un número de subtema. */
export function idParaTitulo(idActual: unknown, texto: string): string | null {
  if (typeof idActual === 'string') return null;
  return anclaDeSubtema(texto);
}

export const anclasSubtema = {
  name: 'anclas-subtema',
  element: {
    filter: ['h2', 'h3'],
    visit: (nodo, ctx) => {
      const id = idParaTitulo(nodo.properties.id, ctx.textContent(nodo));
      if (id === null) return;
      ctx.setProperty(nodo, 'id', id);
      // Enfocable solo por código (no entra en el orden del Tab): al saltar desde
      // el índice de subtemas, el foco cae en el título y el Tab sigue desde ahí.
      ctx.setProperty(nodo, 'tabIndex', -1);
    },
  },
} satisfies PluginHast;
