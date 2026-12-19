// Datos de la página de repaso de una materia (solo en el build): junta las
// preguntas del quiz y las tarjetas de las unidades publicadas, en el orden del
// sílabo, y le da a cada tarjeta su identificador.

import { createHash } from 'node:crypto';
import type { Unidad } from './esquemas-contenido.ts';
import type { EntradaIndice } from './indice.ts';
import { MAX_TARJETAS } from './tarjetas.ts';

/**
 * Identificador de una tarjeta para guardar en qué caja está. Sale de su unidad y
 * su pregunta, no de su posición: agregar o reordenar tarjetas no mueve las
 * demás. Si cambia la pregunta, es otra tarjeta y vuelve a «sin ver».
 */
export function idTarjeta(unidad: string, pregunta: string): string {
  return createHash('sha256').update(`${unidad}\n${pregunta}`).digest('hex').slice(0, 8);
}

export interface TarjetaRepaso {
  readonly id: string;
  readonly pregunta: string;
  readonly respuesta: string;
}

export interface GrupoRepaso {
  readonly numero: string;
  readonly slug: string;
  readonly titulo: string;
  /** Ruta interna de la unidad. */
  readonly ruta: string;
  readonly preguntas: Unidad['quiz'];
  readonly tarjetas: readonly TarjetaRepaso[];
}

/** Un grupo por unidad publicada, en el orden del índice. Incluye la Unidad 0. */
export function gruposDeRepaso(
  indice: readonly EntradaIndice[],
  unidades: readonly Pick<Unidad, 'unidad' | 'quiz' | 'tarjetas'>[],
): GrupoRepaso[] {
  const grupos = indice.flatMap((entrada) => {
    if (entrada.ruta === undefined) return [];
    const unidad = unidades.find((u) => u.unidad === entrada.numero);
    if (unidad === undefined) {
      throw new Error(`gruposDeRepaso: la unidad ${entrada.numero} no trae su contenido.`);
    }
    return [
      {
        numero: entrada.numero,
        slug: entrada.slug,
        titulo: entrada.titulo,
        ruta: entrada.ruta,
        preguntas: unidad.quiz,
        tarjetas: unidad.tarjetas.map((t) => ({ ...t, id: idTarjeta(entrada.numero, t.pregunta) })),
      },
    ];
  });
  const ids = grupos.flatMap((g) => g.tarjetas.map((t) => t.id));
  if (new Set(ids).size !== ids.length) {
    throw new Error('gruposDeRepaso: dos tarjetas tienen el mismo identificador.');
  }
  if (ids.length > MAX_TARJETAS) {
    throw new Error(`gruposDeRepaso: más de ${String(MAX_TARJETAS)} tarjetas en una materia.`);
  }
  return grupos;
}
