// Plugin del procesador de Markdown de Astro (satteri, `hastPlugins`): da color a
// los bloques de código escritos en el Markdown o el MDX (```cpp). El resaltado
// de Astro está apagado porque pone estilos en línea, que la CSP bloquea; aquí se
// usa el mismo tokenizador propio que los componentes y sus clases (c-keyword,
// c-type…, styles/codigo.css): nunca un atributo style.
//
// Registro cerrado, como los componentes: un bloque de código lleva siempre su
// lenguaje y solo se admiten `cpp` (con color) y `text` (tal cual). Cualquier
// otro, o un bloque sin lenguaje, detiene el build con la ruta del archivo.

import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';
import { CLASE_TOKEN, tokenizar } from '../lib/tokenizador-cpp.ts';

type PluginHast = NonNullable<SatteriProcessorOptions['hastPlugins']>[number];

/** Lenguajes que puede llevar un bloque de código del Markdown o el MDX. */
export const LENGUAJES_CODIGO = ['cpp', 'text'] as const;
export type LenguajeCodigo = (typeof LENGUAJES_CODIGO)[number];

const PREFIJO = 'language-';

/**
 * El lenguaje que el procesador anotó en la clase del <code> («language-cpp»),
 * o null si no lleva ninguno. Acepta la clase como lista o como texto.
 */
export function lenguajeDeClase(clase: unknown): string | null {
  const clases =
    typeof clase === 'string'
      ? clase.split(' ')
      : Array.isArray(clase)
        ? clase.filter((c): c is string => typeof c === 'string')
        : [];
  const marca = clases.find((c) => c.startsWith(PREFIJO));
  return marca === undefined ? null : marca.slice(PREFIJO.length);
}

export function esLenguajeCodigo(lenguaje: string | null): lenguaje is LenguajeCodigo {
  return (LENGUAJES_CODIGO as readonly (string | null)[]).includes(lenguaje);
}

interface NodoTexto {
  readonly type: 'text';
  readonly value: string;
}

interface NodoSpan {
  readonly type: 'element';
  readonly tagName: 'span';
  readonly properties: { readonly className: string[] };
  readonly children: [NodoTexto];
}

/**
 * Los hijos del <code> con color: un <span class="c-…"> por cada token con
 * clase y texto suelto para lo demás. Solo nodos de texto (el procesador los
 * escapa) y clases de la lista CLASE_TOKEN: nunca HTML armado a mano ni style.
 */
export function nodosDeCodigoCpp(texto: string): (NodoTexto | NodoSpan)[] {
  return tokenizar(texto).map((t): NodoTexto | NodoSpan => {
    const clase = CLASE_TOKEN[t.tipo];
    const nodoTexto: NodoTexto = { type: 'text', value: t.texto };
    return clase === undefined
      ? nodoTexto
      : {
          type: 'element',
          tagName: 'span',
          properties: { className: [clase] },
          children: [nodoTexto],
        };
  });
}

function rutaDe(url: URL | undefined): string {
  return url === undefined ? '(archivo desconocido)' : decodeURIComponent(url.pathname);
}

export const codigoCpp = {
  name: 'codigo-cpp',
  element: {
    filter: ['code'],
    visit: (nodo, ctx) => {
      // Solo los bloques (<pre><code>); el código en línea no se toca.
      const padre = ctx.parent(nodo);
      if (padre.type !== 'element' || padre.tagName !== 'pre') return;
      const lenguaje = lenguajeDeClase(nodo.properties.className);
      if (!esLenguajeCodigo(lenguaje)) {
        throw new Error(
          `${rutaDe(ctx.fileURL)}: bloque de código ${
            lenguaje === null ? 'sin lenguaje' : `con lenguaje «${lenguaje}»`
          }. Escribe \`\`\`cpp o \`\`\`text (los únicos admitidos).`,
        );
      }
      if (lenguaje !== 'cpp') return;
      ctx.setField(nodo, 'children', nodosDeCodigoCpp(ctx.textContent(nodo)));
    },
  },
} satisfies PluginHast;
