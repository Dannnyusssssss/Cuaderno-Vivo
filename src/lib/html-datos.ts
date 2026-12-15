// Un trozo de HTML como datos (Hito 7, grafos de la 2.5): src/lib/vista-grafo.ts
// arma la escena de cada paso (el dibujo, la matriz, la lista, la cola o la
// pila y las tablas de Dijkstra) y la pintan igual el build (Html.astro) y la
// isla (src/islands/html.ts, con createElement, setAttribute y textContent).
// Así las dos caras no pueden diferir, y nunca se arma marcado con texto: solo
// etiquetas y atributos de estas listas blancas (sin `on…`, sin `href`, sin
// `style`), y el texto va como texto. Un hijo puede ser un dibujo SVG, que
// sigue las listas de src/lib/svg-datos.ts.

import type { ElementoSvg } from './svg-datos.ts';

export const ETIQUETAS_HTML = [
  'div',
  'p',
  'span',
  'b',
  'i',
  'ol',
  'ul',
  'li',
  'table',
  'caption',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
] as const;
export type EtiquetaHtml = (typeof ETIQUETAS_HTML)[number];

export const ATRIBUTOS_HTML: ReadonlySet<string> = new Set([
  'class',
  'id',
  'scope',
  'role',
  'tabindex',
  'aria-label',
  'aria-labelledby',
  'aria-hidden',
  'data-estado',
  'data-cero',
  'data-elegida',
  'data-actual',
  'data-cambio',
  'data-marca',
]);

/** Un dibujo SVG dentro del HTML (sus listas blancas son las de svg-datos.ts). */
export interface HijoSvg {
  readonly svg: ElementoSvg;
}

export type HijoHtml = ElementoHtml | HijoSvg;

export interface ElementoHtml {
  readonly etiqueta: EtiquetaHtml;
  readonly atributos: Readonly<Record<string, string>>;
  readonly texto?: string;
  readonly hijos?: readonly HijoHtml[];
}

export const esSvg = (h: HijoHtml): h is HijoSvg => 'svg' in h;

/** Comprueba la etiqueta y los atributos contra las listas blancas (lanza si algo no está). */
export function comprobarHtml(
  etiqueta: string,
  atributos: Readonly<Record<string, unknown>>,
): void {
  if (!(ETIQUETAS_HTML as readonly string[]).includes(etiqueta)) {
    throw new Error(`HTML: etiqueta fuera de la lista blanca («${etiqueta}»).`);
  }
  for (const nombre of Object.keys(atributos)) {
    if (!ATRIBUTOS_HTML.has(nombre)) {
      throw new Error(`HTML: atributo fuera de la lista blanca («${nombre}»).`);
    }
  }
}

/**
 * Un elemento, comprobado contra las listas blancas (lanza si algo no está).
 * Un atributo undefined no se escribe; un hijo null tampoco.
 */
export function html(
  etiqueta: EtiquetaHtml,
  atributos: Readonly<Record<string, string | undefined>>,
  hijos: readonly (HijoHtml | null)[] = [],
  texto?: string,
): ElementoHtml {
  comprobarHtml(etiqueta, atributos);
  const limpios: Record<string, string> = {};
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor !== undefined) limpios[nombre] = valor;
  }
  const presentes = hijos.filter((h): h is HijoHtml => h !== null);
  return {
    etiqueta,
    atributos: limpios,
    ...(texto === undefined ? {} : { texto }),
    ...(presentes.length === 0 ? {} : { hijos: presentes }),
  };
}
