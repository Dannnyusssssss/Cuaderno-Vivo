// Orden de los ejercicios propuestos: del nivel más fácil al más difícil y, dentro
// de un nivel, en el orden en que los escribió el frontmatter (orden estable). Y el
// ancla de cada uno, a la que enlaza la teoría («Practica este tema en Práctica: …»).

import type { MetaEjercicio } from './meta-ejercicio.ts';

export type Nivel = MetaEjercicio['nivel'];

export const NIVELES: readonly Nivel[] = ['basico', 'intermedio', 'examen', 'reto'];

export const NOMBRE_NIVEL: Readonly<Record<Nivel, string>> = {
  basico: 'Básico',
  intermedio: 'Intermedio',
  examen: 'Examen',
  reto: 'Reto',
};

export function ordenarPorNivel<T extends { readonly nivel: Nivel }>(lista: readonly T[]): T[] {
  return lista
    .map((item, i) => ({ item, i }))
    .sort((a, b) => NIVELES.indexOf(a.item.nivel) - NIVELES.indexOf(b.item.nivel) || a.i - b.i)
    .map(({ item }) => item);
}

/** Ancla del propuesto en la página: `#propuesto-estructura-de-datos-1-3-listas-lista-simple`. */
export function idPropuesto(ejercicio: string): string {
  return `propuesto-${ejercicio.replaceAll('/', '-')}`;
}
