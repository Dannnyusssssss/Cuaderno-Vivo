// Modelos de las listas enlazadas de la 1.3 (DOMAIN.md §3): simple, doble y
// circular con puntero `ultimo` (DECISIONS.md, Hito 5). Una lista es la
// secuencia de sus datos en el orden de los enlaces `sig`: en la simple y la
// doble, de `primero` a `ultimo`; en la circular, de `ultimo->sig` (el primero)
// a `ultimo`, y después de `ultimo` vuelve al primero.

import { TOPES_ESTRUCTURAS, comprobarNodo, fallo, hecho, type Operacion } from './comun.ts';

export type TipoLista = 'simple' | 'doble' | 'circular';

export interface Lista {
  readonly tipo: TipoLista;
  readonly datos: readonly number[];
}

/** Cuántos nodos admite cada lista. */
export function topeDeLista(tipo: TipoLista): number {
  return tipo === 'doble' ? TOPES_ESTRUCTURAS.nodosDobles : TOPES_ESTRUCTURAS.nodos;
}

export function listaVacia(tipo: TipoLista): Lista {
  return { tipo, datos: [] };
}

/** Una lista con estos datos (en orden), o lanza si no caben o no son válidos. */
export function listaCon(tipo: TipoLista, datos: readonly number[]): Lista {
  if (datos.length > topeDeLista(tipo)) throw new Error(`lista ${tipo}: más nodos que el tope.`);
  return { tipo, datos: datos.map(comprobarNodo) };
}

const llena = (l: Lista): boolean => l.datos.length >= topeDeLista(l.tipo);
const con = (l: Lista, datos: readonly number[]): Lista => ({ tipo: l.tipo, datos });

/** Nuevo nodo al principio (en la circular: queda después de `ultimo`; `ultimo` no cambia, salvo si estaba vacía). */
export function insertarInicio(l: Lista, x: number): Operacion<Lista> {
  const v = comprobarNodo(x);
  if (llena(l)) return fallo('llena');
  return hecho(con(l, [v, ...l.datos]), undefined);
}

/** Nuevo nodo al final (en la circular: el nuevo pasa a ser `ultimo`). */
export function insertarFinal(l: Lista, x: number): Operacion<Lista> {
  const v = comprobarNodo(x);
  if (llena(l)) return fallo('llena');
  return hecho(con(l, [...l.datos, v]), undefined);
}

/** Nuevo nodo antes del primero que sea mayor (la lista queda ordenada si ya lo estaba). */
export function insertarOrdenado(l: Lista, x: number): Operacion<Lista, number> {
  const v = comprobarNodo(x);
  if (llena(l)) return fallo('llena');
  const k = l.datos.findIndex((d) => d > v);
  const posicion = k === -1 ? l.datos.length : k;
  return hecho(con(l, [...l.datos.slice(0, posicion), v, ...l.datos.slice(posicion)]), posicion);
}

/** Quita el primero y devuelve su dato. */
export function eliminarInicio(l: Lista): Operacion<Lista, number> {
  const [primero, ...resto] = l.datos;
  if (primero === undefined) return fallo('vacia');
  return hecho(con(l, resto), primero);
}

/** Quita el último y devuelve su dato (en la simple hay que recorrer hasta el penúltimo). */
export function eliminarFinal(l: Lista): Operacion<Lista, number> {
  const ultimo = l.datos.at(-1);
  if (ultimo === undefined) return fallo('vacia');
  return hecho(con(l, l.datos.slice(0, -1)), ultimo);
}

/** Quita el primer nodo con ese dato y devuelve dónde estaba. */
export function eliminarValor(l: Lista, x: number): Operacion<Lista, number> {
  const v = comprobarNodo(x);
  if (l.datos.length === 0) return fallo('vacia');
  const k = l.datos.indexOf(v);
  if (k === -1) return fallo('no-esta');
  return hecho(con(l, [...l.datos.slice(0, k), ...l.datos.slice(k + 1)]), k);
}

/** Posición del primer nodo con ese dato (0 = el primero) o -1; cuántos nodos se visitaron. */
export function buscar(
  l: Lista,
  x: number,
): { readonly posicion: number; readonly visitados: number } {
  const k = l.datos.indexOf(comprobarNodo(x));
  return { posicion: k, visitados: k === -1 ? l.datos.length : k + 1 };
}

/** Recorrido de ida (por `sig`); en la circular, desde `ultimo->sig` hasta volver. */
export function recorrer(l: Lista): readonly number[] {
  return [...l.datos];
}

/** Recorrido de vuelta (por `ant`): solo la lista doble lo tiene. */
export function recorrerAlReves(l: Lista): readonly number[] {
  if (l.tipo !== 'doble') throw new Error('Solo la lista doble se recorre al revés (por ant).');
  return [...l.datos].reverse();
}

/** En la circular: el índice del nodo que sigue a `i` (después del último, el primero). */
export function siguienteCircular(l: Lista, i: number): number {
  if (l.tipo !== 'circular') throw new Error('siguienteCircular es de la lista circular.');
  if (l.datos.length === 0) throw new Error('La lista está vacía.');
  return (i + 1) % l.datos.length;
}
