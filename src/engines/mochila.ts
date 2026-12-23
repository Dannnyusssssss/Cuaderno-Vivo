// Motor de la mochila 0/1 (3.1.4): la tabla de programación dinámica, fila por
// objeto y columna por capacidad, y los objetos elegidos, leídos de abajo arriba.
// Da lo mismo que Mochila.cpp (ejercicio «3-1-metodologias/mochila»).
//
// Lógica pura: sin DOM, sin azar, sin reloj. La entrada se valida aquí con los
// topes de main.cpp: fuera de ellos lanza ErrorMochila antes de calcular nada.

import { comprobarEntero, comprobarLista, en } from './lista-numeros.ts';

export class ErrorMochila extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorMochila';
  }
}

const error = (mensaje: string) => new ErrorMochila(`Mochila: ${mensaje}`);

export const TOPES_MOCHILA = { objetos: 10, capacidad: 50, peso: 50, valor: 99 } as const;

export interface Mochila {
  /** Fila i, columna w: el mayor valor con los primeros i objetos y capacidad w. */
  readonly tabla: readonly (readonly number[])[];
  readonly valor: number;
  readonly peso: number;
  /** Los objetos que se llevan, contados desde 1 y en orden. */
  readonly elegidos: readonly number[];
}

/** Resuelve la mochila. El objeto i tiene `pesos[i - 1]` y `valores[i - 1]`. */
export function resolverMochila(pesos: unknown, valores: unknown, capacidad: unknown): Mochila {
  const cantidad = { minCantidad: 1, maxCantidad: TOPES_MOCHILA.objetos };
  const peso = comprobarLista(pesos, { min: 1, max: TOPES_MOCHILA.peso, ...cantidad }, error);
  const valor = comprobarLista(valores, { min: 0, max: TOPES_MOCHILA.valor, ...cantidad }, error);
  if (peso.length !== valor.length) throw error('cada objeto lleva un peso y un valor.');
  const tope = comprobarEntero(capacidad, 0, TOPES_MOCHILA.capacidad, error);

  const tabla: number[][] = [Array.from({ length: tope + 1 }, () => 0)];
  peso.forEach((p, i) => {
    const arriba = en(tabla, i);
    const v = en(valor, i);
    // Sin el objeto, lo de arriba; con él, su valor más lo mejor del resto, también de arriba.
    tabla.push(arriba.map((sin, w) => (p <= w ? Math.max(sin, en(arriba, w - p) + v) : sin)));
  });

  const elegidos: number[] = [];
  let w = tope;
  for (let i = peso.length; i >= 1; i--) {
    if (en(en(tabla, i), w) === en(en(tabla, i - 1), w)) continue;
    elegidos.unshift(i);
    w -= en(peso, i - 1);
  }
  return { tabla, valor: en(en(tabla, peso.length), tope), peso: tope - w, elegidos };
}
