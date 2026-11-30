// Tapa de cada materia, leída de su JSON en el build (los mismos archivos que
// carga la colección `materias`). Los componentes la emiten como `data-tapa` y
// src/styles/materias.css le da su color: el JSON decide el color de la tapa.

import type { SlugMateria } from '../config/site.ts';
import type { Tapa } from '../config/tapas.ts';
import { construirTemarios } from './esquemas-contenido.ts';

const temarios = construirTemarios(
  import.meta.glob<unknown>('../content/materias/*.json', { eager: true, import: 'default' }),
);

/** Tapa de una materia visible; falla si su JSON falta o no es válido. */
export function tapaDe(materia: SlugMateria): Tapa {
  const tapa = temarios.get(materia)?.tapa;
  if (tapa === undefined) {
    throw new Error(
      `La materia «${materia}» no tiene un JSON válido en src/content/materias/ (falta su tapa).`,
    );
  }
  return tapa;
}
