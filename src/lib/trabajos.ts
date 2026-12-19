// Trabajos y proyectos (DESIGN.md §4.6): orden de la galería, ruta de cada ficha y
// materias por las que se puede filtrar. Lógica pura: recibe las entradas ya
// validadas por el esquema. Un nombre de archivo raro o un texto fuera del
// frontmatter detienen el build: nada se pierde en silencio.

import type { SlugMateria } from '../config/site.ts';
import type { Trabajo } from './esquemas-contenido.ts';

/** Un trabajo listo para pintar. `slug` es el nombre de su archivo. */
export interface TrabajoConSlug extends Trabajo {
  readonly slug: string;
}

interface Entrada {
  readonly id: string;
  readonly data: Trabajo;
  readonly body?: string | undefined;
  /** Ruta del archivo: el `id` llega ya normalizado y escondería un nombre raro. */
  readonly filePath?: string | undefined;
}

/** Lo que hace falta de cada materia: llega ordenada como en el estante. */
interface MateriaConNombre {
  readonly slug: SlugMateria;
  readonly nombreCorto: string;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COLACION = new Intl.Collator('es', { sensitivity: 'base' });

/** Ruta interna de la ficha de un trabajo. */
export const rutaTrabajo = (slug: string): string => `trabajos/${slug}/`;

/** El día de la fecha: las del contenido son medianoche UTC. */
export const diaDe = (fecha: Date): string => fecha.toISOString().slice(0, 10);

/** Los trabajos, del más reciente al más antiguo; los del mismo día, por título. */
export function listaDeTrabajos(entradas: readonly Entrada[]): TrabajoConSlug[] {
  return entradas
    .map(({ id, data, body, filePath }) => {
      const nombre = filePath?.replace(/^.*[\\/]/, '').replace(/\.md$/, '') ?? id;
      if (!SLUG.test(id) || nombre !== id) {
        throw new Error(
          `Trabajos: «${nombre}» no sirve como nombre de archivo (minúsculas, números y guiones, sin subcarpetas).`,
        );
      }
      if (body !== undefined && body.trim() !== '') {
        throw new Error(
          `Trabajos: «${id}» trae texto fuera del frontmatter y la ficha no lo mostraría; va en «descripcion» o «aprendido».`,
        );
      }
      return { ...data, slug: id };
    })
    .sort(
      (a, b) =>
        b.fecha.getTime() - a.fecha.getTime() ||
        COLACION.compare(a.titulo, b.titulo) ||
        COLACION.compare(a.slug, b.slug),
    );
}

/** Las materias con algún trabajo. Con menos de dos no hay nada que filtrar: lista vacía. */
export function materiasParaFiltrar<M extends MateriaConNombre>(
  trabajos: readonly TrabajoConSlug[],
  materias: readonly M[],
): M[] {
  const usadas = new Set<string>(trabajos.map((t) => t.materia));
  const conTrabajos = materias.filter((m) => usadas.has(m.slug));
  return conTrabajos.length < 2 ? [] : conTrabajos;
}
