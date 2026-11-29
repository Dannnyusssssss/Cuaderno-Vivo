// Mapa de los componentes que se pasan al contenido MDX de una unidad
// (<Content components={componentesMdx} />). Debe tener exactamente los nombres
// de COMPONENTES_MDX: `satisfies` falla si falta uno o sobra otro.
import type { NombreComponenteMdx } from '../config/mdx.ts';
import NotaAdhesiva from './NotaAdhesiva.astro';
import Resaltador from './Resaltador.astro';

export const componentesMdx = {
  NotaAdhesiva,
  Resaltador,
} as const satisfies Record<NombreComponenteMdx, unknown>;
