// Código C++ resaltado, línea por línea (para resaltar la línea activa de un
// simulador). Parte los tokens del tokenizador propio en los saltos de línea,
// también los que caen dentro de un comentario de varias líneas.

import { CLASE_TOKEN, tokenizar } from './tokenizador-cpp.ts';

export interface Fragmento {
  readonly texto: string;
  readonly clase: string | undefined;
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
