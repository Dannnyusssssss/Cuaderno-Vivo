// Registro cerrado de explicaciones «línea por línea». El componente LineaPorLinea
// las pide por id (lista blanca); cada una se comprueba contra su archivo real de
// cpp/ en el build (src/lib/linea-por-linea.ts).

import type { DefinicionLineaPorLinea } from '../lib/linea-por-linea.ts';
import { LINEA_POR_LINEA_ARREGLO } from './arreglo.ts';
import { LINEA_POR_LINEA_NODO } from './nodo.ts';

export const EXPLICACIONES = {
  nodo: LINEA_POR_LINEA_NODO,
  arreglo: LINEA_POR_LINEA_ARREGLO,
} as const satisfies Record<string, DefinicionLineaPorLinea>;

export type IdExplicacion = keyof typeof EXPLICACIONES;

export function esIdExplicacion(id: unknown): id is IdExplicacion {
  return typeof id === 'string' && Object.hasOwn(EXPLICACIONES, id);
}
