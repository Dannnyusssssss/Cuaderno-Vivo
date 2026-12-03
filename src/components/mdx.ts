// Mapa de los componentes que se pasan al contenido MDX de una unidad
// (<Content components={componentesMdx} />). Debe tener exactamente los nombres
// de COMPONENTES_MDX: `satisfies` falla si falta uno o sobra otro.
import type { NombreComponenteMdx } from '../config/mdx.ts';
import Definicion from './Definicion.astro';
import Esencial from './Esencial.astro';
import Figura from './Figura.astro';
import Formula from './Formula.astro';
import Margen from './Margen.astro';
import NotaAdhesiva from './NotaAdhesiva.astro';
import Resaltador from './Resaltador.astro';
import SimuladorMemoria from './SimuladorMemoria.astro';
import BloqueCodigo from './BloqueCodigo.astro';
import LineaPorLinea from './LineaPorLinea.astro';
import Uml from './Uml.astro';

export const componentesMdx = {
  NotaAdhesiva,
  Resaltador,
  Esencial,
  Definicion,
  Formula,
  Figura,
  Margen,
  SimuladorMemoria,
  BloqueCodigo,
  LineaPorLinea,
  Uml,
} as const satisfies Record<NombreComponenteMdx, unknown>;
