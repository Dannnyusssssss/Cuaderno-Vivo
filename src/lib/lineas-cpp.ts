// Código C++ resaltado, línea por línea (para resaltar la línea activa de un
// simulador). Parte los tokens del tokenizador propio en los saltos de línea,
// también los que caen dentro de un comentario de varias líneas.

import { CLASE_TOKEN, tokenizar } from './tokenizador-cpp.ts';

export interface Fragmento {
  readonly texto: string;
  readonly clase: string | undefined;
}

/**
 * Tope de la sangría colgante (en caracteres). codigo.css tiene una regla
 * `[data-sangria]` por cada valor par de 2 a este tope; un test lo comprueba.
 */
export const SANGRIA_MAXIMA = 24;

/**
 * Sangría de una línea para partirla con sangría colgante: los espacios del
 * principio (un tabulador cuenta 4, como `tab-size`), redondeados al par de
 * abajo y con tope. Así las continuaciones de una línea larga quedan dos
 * caracteres más adentro que su propio código, no en la columna 0.
 */
export function sangriaDe(linea: readonly Fragmento[]): number {
  let n = 0;
  for (const c of linea.map((f) => f.texto).join('')) {
    if (c === ' ') n += 1;
    else if (c === '\t') n += 4;
    else break;
  }
  return Math.min(SANGRIA_MAXIMA, n - (n % 2));
}

/** Lista de líneas; cada línea es una lista de fragmentos con su clase de color. */
export function lineasResaltadas(codigo: string): Fragmento[][] {
  const lineas: Fragmento[][] = [[]];
  for (const token of tokenizar(codigo)) {
    const clase = CLASE_TOKEN[token.tipo];
    token.texto.split('\n').forEach((parte, i) => {
      if (i > 0) lineas.push([]);
      if (parte !== '') lineas.at(-1)?.push({ texto: parte, clase });
    });
  }
  return lineas;
}
