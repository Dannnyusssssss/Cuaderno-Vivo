// Figuras de la memoria de «Antes de tocar el teclado» (DESIGN.md §5): un dibujo
// fijo por ficha, el último paso de un escenario corto del motor. Las pinta
// DibujoMemoria en el build, sin JS. El id está en la lista blanca de
// FIGURAS_MEMORIA (esquemas-contenido.ts) y el tipo exige un escenario por id.

import type { FiguraMemoria } from '../../lib/esquemas-contenido.ts';
import type { Escenario } from '../memoria.ts';
import { LINEAS_FACTORIAL } from './recursion.ts';

const nodo = (nombre: string, dato: number) =>
  ({
    op: 'nuevo',
    linea: 1,
    nombre,
    tipo: 'Nodo',
    campos: [
      { nombre: 'dato', valor: { entero: dato } },
      { nombre: 'sig', valor: { nulo: true } },
    ],
  }) as const;

const arreglo = (nombre: string, valores: readonly number[]) =>
  ({
    op: 'objeto',
    linea: 1,
    nombre,
    tipo: 'Arreglo',
    campos: [
      { nombre: 'datos', tipo: 'int*', nuevoArreglo: valores },
      { nombre: 'tam', tipo: 'int', valor: { entero: valores.length } },
    ],
    destructor: { libera: 'datos', arreglo: true },
  }) as const;

export const FIGURAS: Readonly<Record<FiguraMemoria, Escenario>> = {
  /** Nodo* p = new Nodo(5); */
  nodo: { lineas: 1, funcion: 'main', operaciones: [nodo('p', 5)] },
  /** Arreglo a(3); */
  arreglo: { lineas: 1, funcion: 'main', operaciones: [arreglo('a', [0, 0, 0])] },
  /** intercambiarPuntero(&xp, &yp), recién llamada (el par de la versión con punteros). */
  intercambio: {
    lineas: 2,
    funcion: 'main',
    operaciones: [
      { op: 'declarar', linea: 1, nombre: 'xp', tipo: 'int', valor: { entero: 3 } },
      { op: 'declarar', linea: 1, nombre: 'yp', tipo: 'int', valor: { entero: 8 } },
      {
        op: 'llamar',
        linea: 2,
        funcion: 'intercambiarPuntero',
        parametros: [
          { nombre: 'a', tipo: 'int*', valor: { direccionDe: 'xp' } },
          { nombre: 'b', tipo: 'int*', valor: { direccionDe: 'yp' } },
        ],
      },
    ],
  },
  /** primero -> segundo -> tercero -> NULL, como en nodo-cadena antes de liberar. */
  'nodo-cadena': {
    lineas: 1,
    funcion: 'main',
    operaciones: [
      nodo('primero', 1),
      nodo('segundo', 2),
      nodo('tercero', 3),
      { op: 'campo', linea: 1, puntero: 'primero', campo: 'sig', valor: { variable: 'segundo' } },
      { op: 'campo', linea: 1, puntero: 'segundo', campo: 'sig', valor: { variable: 'tercero' } },
    ],
  },
  /** Arreglo copia = original; con copia profunda: un bloque propio para cada uno. */
  'arreglo-copia': {
    lineas: 1,
    funcion: 'main',
    operaciones: [arreglo('original', [4, 7, 1]), arreglo('copia', [4, 7, 1])],
  },
  /** Fraccion a(1, 2); en la pila: dos int, sin nada en el heap. */
  fraccion: {
    lineas: 1,
    funcion: 'main',
    operaciones: [
      {
        op: 'objeto',
        linea: 1,
        nombre: 'a',
        tipo: 'Fraccion',
        campos: [
          { nombre: 'num', tipo: 'int', valor: { entero: 1 } },
          { nombre: 'den', tipo: 'int', valor: { entero: 2 } },
        ],
      },
    ],
  },
  /** Un Vector<int> con 3 valores en un bloque de 4 (después de crecer una vez). */
  vector: {
    lineas: 1,
    funcion: 'main',
    operaciones: [
      {
        op: 'objeto',
        linea: 1,
        nombre: 'v',
        tipo: 'Vector<int>',
        campos: [
          { nombre: 'datos', tipo: 'int*', valor: { nulo: true } },
          { nombre: 'cantidad', tipo: 'int', valor: { entero: 3 } },
          { nombre: 'capacidad', tipo: 'int', valor: { entero: 4 } },
        ],
        destructor: { libera: 'datos', arreglo: true },
      },
      { op: 'nuevoArreglo', linea: 1, nombre: 'v.datos', valores: [3, 8, 5, null] },
    ],
  },
  /** factorial(3) en el caso base: tres marcos que esperan, cada uno con su n y a dónde vuelve. */
  'pila-factorial': {
    lineas: LINEAS_FACTORIAL.total,
    funcion: 'main',
    operaciones: [3, 2, 1].map((n) => ({
      op: 'llamar' as const,
      linea: LINEAS_FACTORIAL.cabecera,
      funcion: 'factorial',
      etiqueta: `factorial(${String(n)})`,
      vuelveA: n === 3 ? LINEAS_FACTORIAL.llamadaMain : LINEAS_FACTORIAL.recursivo,
      parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: n } }],
    })),
  },
  /** Los arreglos inicio y fin de tres actividades: la celda i de los dos es la misma. */
  actividades: {
    lineas: 1,
    funcion: 'main',
    operaciones: [
      { op: 'declarar', linea: 1, nombre: 'n', tipo: 'int', valor: { entero: 3 } },
      { op: 'nuevoArreglo', linea: 1, nombre: 'inicio', valores: [9, 11, 12] },
      { op: 'nuevoArreglo', linea: 1, nombre: 'fin', valores: [12, 13, 16] },
    ],
  },
};
