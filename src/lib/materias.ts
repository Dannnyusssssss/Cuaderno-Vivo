// Orden y filtro de las materias para el estante de la portada, el menú y los
// filtros. Lógica pura: recibe datos ya validados por el esquema de materias.

import { SITE, esSlugMateria, type SlugArea, type SlugMateria } from '../config/site.ts';
import type { Materia } from './esquemas-contenido.ts';

/** Lo que hace falta de una materia para ordenarla y filtrarla. */
export interface MateriaOrdenable {
  readonly slug: string;
  /** El que se ve en el estante y el menú: ordena primero. */
  readonly nombreCorto: string;
  readonly nombre: string;
  readonly semestre: number;
  readonly area: SlugArea;
}

export interface FiltroMaterias {
  /** Sin área, todas. */
  readonly area?: SlugArea | undefined;
  /** Sin semestre, todos. */
  readonly semestre?: number | undefined;
}

const POSICION_AREA: ReadonlyMap<SlugArea, number> = new Map(
  SITE.areas.map((area, indice) => [area.slug, indice]),
);
const COLACION = new Intl.Collator('es', { sensitivity: 'base' });

function posicionArea(area: SlugArea): number {
  const posicion = POSICION_AREA.get(area);
  // Un área sin lugar en SITE.areas es un error de configuración: no se esconde al final.
  if (posicion === undefined) throw new Error(`Área sin orden en SITE.areas: «${area}».`);
  return posicion;
}

/**
 * Orden del estante y del menú: semestre, área (en el orden de `SITE.areas`) y
 * nombre corto (el que se ve); el nombre completo y el slug desempatan para que
 * el orden no dependa del de entrada. Devuelve una copia.
 */
export function ordenarMaterias<T extends MateriaOrdenable>(materias: readonly T[]): T[] {
  return [...materias].sort(
    (a, b) =>
      a.semestre - b.semestre ||
      posicionArea(a.area) - posicionArea(b.area) ||
      COLACION.compare(a.nombreCorto, b.nombreCorto) ||
      COLACION.compare(a.nombre, b.nombre) ||
      COLACION.compare(a.slug, b.slug),
  );
}

/** Materia validada junto con su slug (el nombre de su archivo). */
export type MateriaConSlug = Materia & { readonly slug: SlugMateria };

/**
 * Lista ordenada a partir de las entradas de la colección `materias` (`id` es
 * el slug). Las que no están en `SITE.materiasVisibles` no se muestran (un test
 * exige un JSON por cada materia visible y ninguno más).
 */
export function listaDeMaterias(
  entradas: readonly { readonly id: string; readonly data: Materia }[],
): MateriaConSlug[] {
  return ordenarMaterias(
    entradas.flatMap(({ id, data }) => (esSlugMateria(id) ? [{ ...data, slug: id }] : [])),
  );
}

/** Materias que cumplen el filtro, en el mismo orden en que llegan. */
export function filtrarMaterias<T extends MateriaOrdenable>(
  materias: readonly T[],
  filtro: FiltroMaterias,
): T[] {
  return materias.filter(
    (materia) =>
      (filtro.area === undefined || materia.area === filtro.area) &&
      (filtro.semestre === undefined || materia.semestre === filtro.semestre),
  );
}
