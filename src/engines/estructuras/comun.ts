// Lo común a los modelos de listas, pilas y colas (Hito 5): el resultado de una
// operación, los topes aprobados y la comprobación de valores. Los modelos son
// lógica pura e inmutable (cada operación devuelve un estado nuevo): con ellos
// los escenarios del simulador calculan qué pasa con «tus datos» y los tests
// comprueban los bordes (vacía, llena, un elemento). No dibujan nada.

import { TOPES } from '../memoria.ts';

/** Por qué no se pudo hacer una operación (no es un error de programación). */
export type Motivo = 'vacia' | 'llena' | 'no-esta';

export type Operacion<E, V = undefined> =
  | { readonly ok: true; readonly estado: E; readonly valor: V }
  | { readonly ok: false; readonly motivo: Motivo };

export const hecho = <E, V = undefined>(estado: E, valor: V): Operacion<E, V> => ({
  ok: true,
  estado,
  valor,
});
export const fallo = (motivo: Motivo): { readonly ok: false; readonly motivo: Motivo } => ({
  ok: false,
  motivo,
});

/**
 * Topes aprobados (DECISIONS.md, Hito 5 A0): nodos por estructura dinámica,
 * celdas de un arreglo dentro de un objeto y rangos de valores. Así caben en
 * el dibujo del simulador a 320 px.
 */
export const TOPES_ESTRUCTURAS = {
  /** Lista simple, circular, pila y cola dinámicas, cola de prioridad. */
  nodos: 6,
  /** Lista doble y bicola (NodoDoble: cada nodo es más alto). */
  nodosDobles: 5,
  /** Capacidad de una pila o cola con arreglo (de 1 a 6): la del motor de memoria. */
  capacidad: TOPES.celdasObjeto,
  /** Valor de una celda de un arreglo dentro de un objeto: el del motor de memoria. */
  valorCelda: TOPES.valorCelda,
  /** Valor de un nodo. */
  valorNodo: 999,
  /** Prioridad de la cola de prioridad (de 0 a 9; menor número, antes). */
  prioridad: 9,
} as const;

/** Lanza si `x` no es un entero de `min` a `max` (los datos ya vienen validados del borde). */
export function comprobarEntero(x: number, min: number, max: number, que: string): number {
  if (!Number.isSafeInteger(x) || x < min || x > max) {
    throw new Error(`${que}: se esperaba un entero de ${String(min)} a ${String(max)}.`);
  }
  return x;
}

export const comprobarNodo = (x: number): number =>
  comprobarEntero(x, -TOPES_ESTRUCTURAS.valorNodo, TOPES_ESTRUCTURAS.valorNodo, 'valor del nodo');

export const comprobarCelda = (x: number): number =>
  comprobarEntero(
    x,
    -TOPES_ESTRUCTURAS.valorCelda,
    TOPES_ESTRUCTURAS.valorCelda,
    'valor de la celda',
  );

export const comprobarCapacidad = (n: number): number =>
  comprobarEntero(n, 1, TOPES_ESTRUCTURAS.capacidad, 'capacidad');
