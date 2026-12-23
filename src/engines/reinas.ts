// Motor de las n reinas (3.1.5): cuántas soluciones hay, cuántas llamadas hace la
// vuelta atrás y el primer tablero que encuentra. Da lo mismo que Reinas.cpp
// (ejercicio «3-1-metodologias/reinas»).
//
// Lógica pura: sin DOM, sin azar, sin reloj. n va de 1 a 8, el tope de main.cpp:
// fuera de él lanza ErrorReinas antes de buscar.

import { comprobarEntero, en } from './lista-numeros.ts';

export class ErrorReinas extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorReinas';
  }
}

export const TOPES_REINAS = { min: 1, max: 8 } as const;

export interface Reinas {
  readonly soluciones: number;
  /** Llamadas de `colocar`, contando la primera y las que encuentran una solución. */
  readonly llamadas: number;
  /** La columna de la reina de cada fila en la primera solución, o null si no hay. */
  readonly primera: readonly number[] | null;
}

/** ¿Puede ir una reina en la fila siguiente a `columnas`, en la columna c? */
export function esSegura(columnas: readonly number[], c: number): boolean {
  const fila = columnas.length;
  return columnas.every((x, i) => x !== c && Math.abs(c - x) !== fila - i);
}

export function contarReinas(entrada: unknown): Reinas {
  const n = comprobarEntero(
    entrada,
    TOPES_REINAS.min,
    TOPES_REINAS.max,
    (mensaje) => new ErrorReinas(`Reinas: ${mensaje}`),
  );
  const halladas: number[][] = [];
  let llamadas = 0;
  const colocar = (columnas: readonly number[]): void => {
    llamadas++;
    if (columnas.length === n) {
      halladas.push([...columnas]);
      return;
    }
    for (let c = 0; c < n; c++) {
      if (esSegura(columnas, c)) colocar([...columnas, c]);
    }
  };
  colocar([]);
  return {
    soluciones: halladas.length,
    llamadas,
    primera: halladas.length === 0 ? null : en(halladas, 0),
  };
}
