// Comprobación defensiva de las listas de números que reciben los motores de
// ordenación y búsqueda (Hito 6). El texto que escribe el lector se valida antes
// en src/lib/validation.ts; esto solo protege al motor de un uso indebido desde
// el código (un valor que no es entero, fuera de rango o una lista larga).

/** Topes de una lista: mínimo, máximo y cuántos valores. */
export interface TopesLista {
  readonly min: number;
  readonly max: number;
  readonly maxCantidad: number;
  readonly minCantidad: number;
}

/** Devuelve una copia de la lista si cumple los topes; si no, lanza con `error`. */
export function comprobarLista(
  entrada: unknown,
  topes: TopesLista,
  error: (mensaje: string) => Error,
): number[] {
  if (!Array.isArray(entrada)) throw error('La entrada debe ser una lista de números.');
  const lista: unknown[] = entrada;
  if (lista.length < topes.minCantidad || lista.length > topes.maxCantidad) {
    throw error(
      `Se admiten de ${String(topes.minCantidad)} a ${String(topes.maxCantidad)} números.`,
    );
  }
  // Se leen las posiciones 0 … largo − 1 (no el iterador, que un arreglo con
  // Symbol.iterator propio podría hacer infinito); un hueco llega como undefined.
  const largo = lista.length;
  const copia: number[] = [];
  for (let i = 0; i < largo; i++) {
    const v = lista[i];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < topes.min || v > topes.max) {
      throw error(`Cada número va de ${String(topes.min)} a ${String(topes.max)}.`);
    }
    copia.push(v + 0);
  }
  return copia;
}

/**
 * Lee la posición `i` de una lista y falla en voz alta si no existe: un índice
 * fuera de rango es un error del motor, nunca un 0 silencioso.
 */
export function en<T>(lista: readonly T[], i: number): T {
  const v = lista[i];
  if (v === undefined)
    throw new Error(`Índice ${String(i)} fuera de la lista (largo ${String(lista.length)}).`);
  return v;
}

/** Un entero dentro de [min, max]; si no, lanza con `error`. */
export function comprobarEntero(
  entrada: unknown,
  min: number,
  max: number,
  error: (mensaje: string) => Error,
): number {
  if (
    typeof entrada !== 'number' ||
    !Number.isSafeInteger(entrada) ||
    entrada < min ||
    entrada > max
  ) {
    throw error(`El número va de ${String(min)} a ${String(max)}.`);
  }
  return entrada + 0;
}

/** Posiciones de `desde` a `hasta - 1` (como range() del HTML original). */
export const rango = (desde: number, hasta: number): number[] =>
  Array.from({ length: Math.max(0, hasta - desde) }, (_, k) => desde + k);

/** «1 comparación», «3 comparaciones». */
export const plural = (n: number, singular: string, varios: string): string =>
  `${String(n)} ${n === 1 ? singular : varios}`;
