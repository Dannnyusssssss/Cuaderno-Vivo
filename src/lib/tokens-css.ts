// Lee las variables CSS (`--nombre: valor;`) de una hoja de estilos y resuelve
// colores (#rrggbb, rgb(r g b / a%), mezclas y transparencias) para medir
// contraste. Lo usan la página de estilos y los tests.

import { hexARgb, type Rgb } from './contraste.ts';

export function variablesCss(css: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    mapa.set(m[1] ?? '', (m[2] ?? '').trim());
  }
  return mapa;
}

export interface Color {
  readonly rgb: Rgb;
  readonly alfa: number;
}

/** Interpreta «#rrggbb» o «rgb(r g b / a%)». */
export function parsearColor(valor: string): Color {
  const v = valor.trim();
  if (v.startsWith('#')) {
    return { rgb: hexARgb(v), alfa: 1 };
  }
  const m =
    /^rgb\(\s*(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})\s*(?:\/\s*(\d{1,3}(?:\.\d+)?)(%?))?\s*\)$/i.exec(v);
  if (m === null) {
    throw new Error(`Color no reconocido: ${valor}`);
  }
  const alfaCruda = m[4] === undefined ? 1 : Number(m[4]);
  const alfa = m[5] === '%' ? alfaCruda / 100 : alfaCruda;
  return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], alfa };
}

/** Compone un color con transparencia sobre un fondo opaco. */
export function componer(color: Color, fondo: Rgb): Rgb {
  const { rgb, alfa } = color;
  return [
    rgb[0] * alfa + fondo[0] * (1 - alfa),
    rgb[1] * alfa + fondo[1] * (1 - alfa),
    rgb[2] * alfa + fondo[2] * (1 - alfa),
  ];
}

/** Mezcla en sRGB, como color-mix(in srgb, a p%, b). */
export function mezclarRgb(a: Rgb, porcentaje: number, b: Rgb): Rgb {
  const p = porcentaje / 100;
  return [a[0] * p + b[0] * (1 - p), a[1] * p + b[1] * (1 - p), a[2] * p + b[2] * (1 - p)];
}

/** Fondo de un par: un token, un token con transparencia sobre otro, o una mezcla. */
export type Fondo =
  | string
  | { readonly color: string; readonly sobre: string }
  | { readonly mezcla: readonly [string, number | string, string] };

export interface ParContraste {
  readonly uso: string;
  readonly texto: string;
  readonly fondo: Fondo;
  /** 4.5 para texto normal; 3 para texto grande, bordes e indicadores de foco. */
  readonly minimo: number;
}

export function resolverToken(variables: ReadonlyMap<string, string>, nombre: string): Color {
  const valor = variables.get(nombre);
  if (valor === undefined) {
    throw new Error(`Falta el token ${nombre}`);
  }
  return parsearColor(valor);
}

function opaco(variables: ReadonlyMap<string, string>, nombre: string): Rgb {
  const color = resolverToken(variables, nombre);
  if (color.alfa !== 1) {
    throw new Error(`${nombre} tiene transparencia: indica sobre qué fondo va`);
  }
  return color.rgb;
}

export function resolverFondo(variables: ReadonlyMap<string, string>, fondo: Fondo): Rgb {
  if (typeof fondo === 'string') {
    return opaco(variables, fondo);
  }
  if ('color' in fondo) {
    return componer(resolverToken(variables, fondo.color), opaco(variables, fondo.sobre));
  }
  const [a, p, b] = fondo.mezcla;
  return mezclarRgb(opaco(variables, a), porcentaje(variables, p), opaco(variables, b));
}

/** Un porcentaje fijo o el de un token («--boton-hover-mezcla: 85%»). */
function porcentaje(variables: ReadonlyMap<string, string>, valor: number | string): number {
  if (typeof valor === 'number') {
    return valor;
  }
  const m = /^(\d{1,3}(?:\.\d+)?)%$/.exec(variables.get(valor) ?? '');
  if (m === null) {
    throw new Error(`${valor} no es un porcentaje`);
  }
  return Number(m[1]);
}

export function resolverTexto(variables: ReadonlyMap<string, string>, texto: string): Rgb {
  return opaco(variables, texto);
}

/** Consulta de medios del papel de noche: solo en pantalla (al imprimir, siempre claro). */
export const MEDIA_NOCHE = 'screen and (prefers-color-scheme: dark)';

/**
 * Declaraciones de la regla `.ambiente-papel` dentro del bloque del papel de
 * noche de base.css (DESIGN.md §2).
 */
export function declaracionesNoche(baseCss: string): Map<string, string> {
  const inicio = baseCss.indexOf(`@media ${MEDIA_NOCHE}`);
  if (inicio < 0) {
    throw new Error(`base.css no tiene el bloque @media ${MEDIA_NOCHE}`);
  }
  const regla = /\.ambiente-papel\s*\{([^}]*)\}/.exec(baseCss.slice(inicio));
  if (regla === null) {
    throw new Error('El bloque del papel de noche no tiene la regla .ambiente-papel');
  }
  return variablesCss(regla[1] ?? '');
}

/**
 * Tokens del papel de noche: los de tokens.css con los cambios del bloque de
 * base.css, que solo admite `var(--token)` de tokens.css.
 */
export function variablesNoche(
  variables: ReadonlyMap<string, string>,
  baseCss: string,
): Map<string, string> {
  const noche = new Map(variables);
  for (const [nombre, valor] of declaracionesNoche(baseCss)) {
    const referencia = /^var\((--[a-z0-9-]+)\)$/.exec(valor)?.[1];
    const resuelto = referencia === undefined ? undefined : variables.get(referencia);
    if (resuelto === undefined) {
      throw new Error(`${nombre}: el papel de noche solo admite var(--token) de tokens.css`);
    }
    noche.set(nombre, resuelto);
  }
  return noche;
}
