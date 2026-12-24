// Nodos SVG de los bloques vivos de Estadística: un árbol de datos con etiquetas
// y atributos de una lista blanca, que pinta Astro en el build (NodoSvg.astro) y
// createElementNS en el navegador (src/islands/estadistica/comun.ts). Nunca se arma
// HTML con texto. Lo usan la calculadora descriptiva y el explorador.

export const ETIQUETAS_SVG = ['g', 'line', 'rect', 'circle', 'path', 'text', 'title'] as const;
export const ATRIBUTOS_SVG = [
  'class',
  'd',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'cx',
  'cy',
  'r',
  'width',
  'height',
  'text-anchor',
  'dominant-baseline',
] as const;
export type EtiquetaSvg = (typeof ETIQUETAS_SVG)[number];
export type AtributoSvg = (typeof ATRIBUTOS_SVG)[number];

export interface NodoSvg {
  readonly etiqueta: EtiquetaSvg;
  readonly atributos: Readonly<Partial<Record<AtributoSvg, string>>>;
  readonly texto?: string;
  readonly hijos?: readonly NodoSvg[];
}

export const nodo = (
  etiqueta: EtiquetaSvg,
  atributos: NodoSvg['atributos'],
  extra: { texto?: string; hijos?: NodoSvg[] } = {},
): NodoSvg => ({ etiqueta, atributos, ...extra });

/** El nodo con su <title> (descripción emergente nativa, sin JavaScript). */
export const conTitulo = (base: NodoSvg, titulo: string): NodoSvg => ({
  ...base,
  hijos: [...(base.hijos ?? []), nodo('title', {}, { texto: titulo })],
});
