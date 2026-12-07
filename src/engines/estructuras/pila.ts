// Modelos de las pilas de la 1.4 (DOMAIN.md §3): la estática (arreglo `datos`
// y `tope`, como `int datos[5]` dentro del objeto: lo desapilado sigue escrito
// en su celda, pero ya no cuenta) y la dinámica (nodos; la cima es el último
// dato de la lista).

import {
  TOPES_ESTRUCTURAS,
  comprobarCapacidad,
  comprobarCelda,
  comprobarNodo,
  fallo,
  hecho,
  type Operacion,
} from './comun.ts';

export interface PilaEstatica {
  /** Las celdas del arreglo (null: sin iniciar). Lo de encima de `tope` ya no cuenta. */
  readonly datos: readonly (number | null)[];
  /** Índice de la cima; -1 si está vacía. */
  readonly tope: number;
}

export function pilaEstaticaVacia(capacidad: number): PilaEstatica {
  return { datos: Array.from({ length: comprobarCapacidad(capacidad) }, () => null), tope: -1 };
}

export const estaVaciaEstatica = (p: PilaEstatica): boolean => p.tope === -1;
export const estaLlenaEstatica = (p: PilaEstatica): boolean => p.tope === p.datos.length - 1;

/** `datos[++tope] = x`, si no está llena (con la pila llena sería desbordamiento). */
export function apilarEstatica(p: PilaEstatica, x: number): Operacion<PilaEstatica> {
  const v = comprobarCelda(x);
  if (estaLlenaEstatica(p)) return fallo('llena');
  const tope = p.tope + 1;
  const datos = p.datos.map((d, k) => (k === tope ? v : d));
  return hecho({ datos, tope }, undefined);
}

/** `return datos[tope--]`: el valor sigue escrito en su celda, pero ya está fuera de la pila. */
export function desapilarEstatica(p: PilaEstatica): Operacion<PilaEstatica, number> {
  const cima = p.datos[p.tope];
  if (estaVaciaEstatica(p) || cima === undefined || cima === null) return fallo('vacia');
  return hecho({ datos: p.datos, tope: p.tope - 1 }, cima);
}

/** La cima sin quitarla. */
export function cimaEstatica(p: PilaEstatica): number | undefined {
  const cima = p.datos[p.tope];
  return cima ?? undefined;
}

/** Los datos que cuentan, del fondo a la cima. */
export function contenidoEstatica(p: PilaEstatica): readonly number[] {
  return p.datos.slice(0, p.tope + 1).filter((d): d is number => d !== null);
}

/** Pila dinámica: los datos del fondo a la cima (la cima es el nodo al que apunta `tope`). */
export interface PilaDinamica {
  readonly datos: readonly number[];
}

export const pilaDinamicaVacia = (): PilaDinamica => ({ datos: [] });

/** Nodo nuevo encima (con el tope de nodos del simulador). */
export function apilarDinamica(p: PilaDinamica, x: number): Operacion<PilaDinamica> {
  const v = comprobarNodo(x);
  if (p.datos.length >= TOPES_ESTRUCTURAS.nodos) return fallo('llena');
  return hecho({ datos: [...p.datos, v] }, undefined);
}

export function desapilarDinamica(p: PilaDinamica): Operacion<PilaDinamica, number> {
  const cima = p.datos.at(-1);
  if (cima === undefined) return fallo('vacia');
  return hecho({ datos: p.datos.slice(0, -1) }, cima);
}

export const cimaDinamica = (p: PilaDinamica): number | undefined => p.datos.at(-1);
