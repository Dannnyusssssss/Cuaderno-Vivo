// Plugin del procesador de Markdown de Astro (satteri, `hastPlugins`): las tablas
// y los bloques de código del Markdown se desplazan por dentro cuando no caben
// (celular, o zoom alto). Chrome y Firefox dejan enfocar esas cajas por su cuenta;
// Safari no, y sin foco las flechas no las mueven. tabindex="0" las pone en el
// orden del Tab en todos, como ya hacen los componentes de código.

import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';

type PluginHast = NonNullable<SatteriProcessorOptions['hastPlugins']>[number];

export const cajasTeclado = {
  name: 'cajas-teclado',
  element: {
    filter: ['pre', 'table'],
    visit: (nodo, ctx) => {
      ctx.setProperty(nodo, 'tabIndex', 0);
      // Una tabla ya dice qué es; un <pre> necesita un papel que admita nombre.
      if (nodo.tagName !== 'pre') return;
      ctx.setProperty(nodo, 'role', 'group');
      ctx.setProperty(nodo, 'ariaLabel', 'Código');
    },
  },
} satisfies PluginHast;
