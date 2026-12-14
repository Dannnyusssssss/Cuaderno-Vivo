// Un dibujo SVG como datos (Hito 7, árboles de la 2.4): src/lib/vista-arbol.ts
// arma el árbol de elementos de cada paso y lo pintan igual el build (Svg.astro)
// y la isla (src/islands/svg.ts, con createElementNS, setAttribute y
// textContent). Así las dos caras no pueden diferir, y nunca se arma marcado
// con texto: solo etiquetas y atributos de estas listas blancas (sin `on…`, sin
// `href`, sin `style`), y el texto va como texto.

export const ETIQUETAS_SVG = [
  'svg',
  'g',
  'rect',
  'line',
  'text',
  'circle',
  'path',
  'defs',
  'marker',
] as const;
export type EtiquetaSvg = (typeof ETIQUETAS_SVG)[number];

export const ATRIBUTOS_SVG: ReadonlySet<string> = new Set([
  'class',
  'id',
  'viewBox',
  'width',
  'height',
  'role',
  'aria-label',
  'aria-hidden',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'd',
  'dominant-baseline',
  'marker-end',
  'refX',
  'refY',
  'markerWidth',
  'markerHeight',
  'markerUnits',
  'orient',
  'data-estado',
  'data-insignia',
  'data-desequilibrado',
  'data-guia',
  'data-marcada',
]);

export interface ElementoSvg {
  readonly etiqueta: EtiquetaSvg;
  readonly atributos: Readonly<Record<string, string>>;
  readonly texto?: string;
  readonly hijos?: readonly ElementoSvg[];
}

/** Un elemento, comprobado contra las listas blancas (lanza si algo no está). */
export function svg(
  etiqueta: EtiquetaSvg,
  atributos: Readonly<Record<string, string | undefined>>,
  hijos: readonly ElementoSvg[] = [],
  texto?: string,
): ElementoSvg {
  if (!(ETIQUETAS_SVG as readonly string[]).includes(etiqueta)) {
    throw new Error(`SVG: etiqueta fuera de la lista blanca («${etiqueta}»).`);
  }
  const limpios: Record<string, string> = {};
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (!ATRIBUTOS_SVG.has(nombre)) {
      throw new Error(`SVG: atributo fuera de la lista blanca («${nombre}»).`);
    }
    if (valor !== undefined) limpios[nombre] = valor;
  }
  return {
    etiqueta,
    atributos: limpios,
    ...(texto === undefined ? {} : { texto }),
    ...(hijos.length === 0 ? {} : { hijos }),
  };
}

/** Un número con un decimal como mucho («12», «12.5»): coordenadas cortas y estables. */
export function num(x: number): string {
  if (!Number.isFinite(x)) throw new Error(`SVG: coordenada no finita (${String(x)}).`);
  return String(Math.round(x * 10) / 10);
}
