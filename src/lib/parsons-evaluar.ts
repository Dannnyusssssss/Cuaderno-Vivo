// Corrección de un Problema de Parsons en el navegador (Hito 3.3 B). Pura y sin
// DOM: la isla le pasa el estado de los bloques en el orden en que están.
// «Fuera de orden» marca solo lo que sobra de la subsecuencia ordenada más
// larga: si falta mover un bloque, se marca ese, no todos los que vienen después.

/** Tope de bloques (más que los del build: 8 del cuerpo y 2 distractores). */
export const BLOQUES_TOPE = 12;

export interface EstadoBloque {
  /** Lugar en la solución (desde 0) o null si es un distractor. */
  readonly lugar: number | null;
  readonly descartado: boolean;
}

export type Veredicto = 'bien' | 'fuera' | 'sobra' | 'falta';

export interface Correccion {
  readonly veredictos: readonly Veredicto[];
  readonly fuera: number;
  readonly sobran: number;
  readonly faltan: number;
  readonly completo: boolean;
}

/** Índices (en `valores`) de una subsecuencia creciente más larga (la primera que encuentra). */
export function subsecuenciaCreciente(valores: readonly number[]): Set<number> {
  const largo = valores.map(() => 1);
  const previo = valores.map(() => -1);
  let mejor = -1;
  valores.forEach((v, i) => {
    for (let j = 0; j < i; j++) {
      const lj = largo[j] ?? 1;
      if ((valores[j] ?? 0) < v && lj + 1 > (largo[i] ?? 1)) {
        largo[i] = lj + 1;
        previo[i] = j;
      }
    }
    if (mejor === -1 || (largo[i] ?? 0) > (largo[mejor] ?? 0)) mejor = i;
  });
  const indices = new Set<number>();
  for (let i = mejor; i !== -1; i = previo[i] ?? -1) indices.add(i);
  return indices;
}

/** Corrige el orden actual. Lanza si el estado no es coherente (tope, lugares). */
export function corregirParsons(bloques: readonly EstadoBloque[]): Correccion {
  if (bloques.length === 0 || bloques.length > BLOQUES_TOPE) {
    throw new Error('Parsons: cantidad de bloques fuera de rango.');
  }
  const lugares = bloques.flatMap((b) => (b.lugar === null ? [] : [b.lugar]));
  const esperados = lugares.map((_, i) => i);
  if ([...lugares].sort((a, b) => a - b).some((l, i) => l !== esperados[i])) {
    throw new Error('Parsons: los lugares deben ir de 0 a n - 1, sin repetir.');
  }
  const enCodigo = bloques.flatMap((b, i) => (b.lugar !== null && !b.descartado ? [i] : []));
  const ordenados = subsecuenciaCreciente(enCodigo.map((i) => bloques[i]?.lugar ?? 0));
  const enOrden = new Set([...ordenados].map((k) => enCodigo[k]));
  const veredictos = bloques.map((b, i): Veredicto => {
    if (b.lugar === null) return b.descartado ? 'bien' : 'sobra';
    if (b.descartado) return 'falta';
    return enOrden.has(i) ? 'bien' : 'fuera';
  });
  const cuenta = (v: Veredicto) => veredictos.filter((x) => x === v).length;
  const fuera = cuenta('fuera');
  const sobran = cuenta('sobra');
  const faltan = cuenta('falta');
  return { veredictos, fuera, sobran, faltan, completo: fuera + sobran + faltan === 0 };
}

/** Resumen escrito de la corrección. */
export function resumenParsons(c: Correccion): string {
  if (c.completo) return '✓ Ordenado. En «Ver la solución» está el porqué de este orden.';
  const partes = [
    c.fuera > 0 ? `${String(c.fuera)} fuera de orden` : '',
    c.sobran > 0 ? `${String(c.sobran)} que no ${c.sobran === 1 ? 'va' : 'van'}` : '',
    c.faltan > 0 ? `${String(c.faltan)} que sí ${c.faltan === 1 ? 'va' : 'van'}` : '',
  ].filter((p) => p !== '');
  return `✗ Todavía no: ${partes.join(', ')}. Las demás ya están bien.`;
}

// ---------------------------------------------------------------------------
// Mover bloques (Hito 5 P5): arrastrar y soltar, y «elegir y tocar el destino».
// Puras: la isla les pasa posiciones y los lee del DOM.

/**
 * La lista con el elemento de `desde` movido a `hasta` (los dos, índices de la
 * lista): queda exactamente en `hasta`. Si alguno está fuera de rango, la misma
 * lista (copia).
 */
export function moverEn<T>(lista: readonly T[], desde: number, hasta: number): T[] {
  const copia = [...lista];
  const fuera = (i: number) => !Number.isInteger(i) || i < 0 || i >= lista.length;
  if (fuera(desde) || fuera(hasta) || desde === hasta) return copia;
  // Sin desempaquetar: si T admite undefined, también se reinserta.
  copia.splice(hasta, 0, ...copia.splice(desde, 1));
  return copia;
}

/**
 * Al arrastrar, la ranura donde caería el bloque entre los demás: cuántos de
 * sus centros (en el orden de la lista, sin el que se arrastra) quedan por
 * encima del puntero. De 0 (antes de todos) a `centros.length` (después de todos).
 */
export function ranuraDeCaida(centros: readonly number[], y: number): number {
  let ranura = 0;
  for (const c of centros) {
    if (c < y) ranura += 1;
    else break;
  }
  return ranura;
}
