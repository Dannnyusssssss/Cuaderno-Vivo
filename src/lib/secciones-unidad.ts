// Secciones fijas de la página de unidad (DOMAIN.md §4, DESIGN.md §4.4): una sola
// fuente para su id, el nombre corto que muestra el índice lateral y los modos de
// lectura en que se ven. PaginaUnidad pone estos modos en cada sección y en su
// entrada del índice: así el índice nunca enlaza a una sección que el modo oculta.

import type { Modo } from './modos.ts';

export interface SeccionUnidad {
  /** Id de la sección en la página (destino del ancla). */
  readonly id: string;
  /** Nombre corto en el índice lateral. */
  readonly nombre: string;
  /** Modos de lectura en que se ve (valor de data-modos). */
  readonly modos: readonly Modo[];
}

/** Modos en que se ve el índice lateral (en Repaso rápido no hay teoría ni índice). */
export const MODOS_INDICE = ['completo', 'esencial'] as const satisfies readonly Modo[];

/** En el orden de la página, después de la teoría. */
export const SECCIONES_UNIDAD = [
  { id: 'trampas', nombre: 'Errores típicos', modos: ['completo', 'esencial'] },
  { id: 'papel', nombre: 'En papel', modos: ['completo'] },
  { id: 'practica', nombre: 'Práctica', modos: ['completo'] },
  { id: 'recordar', nombre: 'Recordar', modos: ['completo', 'esencial', 'repaso'] },
  { id: 'tarjetas', nombre: 'Tarjetas', modos: ['completo', 'repaso'] },
] as const satisfies readonly SeccionUnidad[];

export type IdSeccion = (typeof SECCIONES_UNIDAD)[number]['id'];

/** Valor de data-modos de una sección («completo esencial»). */
export function modosDeSeccion(id: IdSeccion): string {
  const seccion = SECCIONES_UNIDAD.find((s) => s.id === id);
  if (seccion === undefined) throw new Error(`Sección desconocida: ${id}`);
  return seccion.modos.join(' ');
}

/**
 * Las secciones que el índice lateral lista: solo las que se ven en algún modo en
 * que el índice también se ve (el índice no aparece en Repaso rápido).
 */
export function seccionesDelIndice(modosDelIndice: readonly Modo[]): readonly SeccionUnidad[] {
  return SECCIONES_UNIDAD.filter((s) => s.modos.some((m) => modosDelIndice.includes(m)));
}
