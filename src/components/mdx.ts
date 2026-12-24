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
import Estudio from './Estudio.astro';
import Uml from './Uml.astro';
import Clave from './Clave.astro';
import Critico from './Critico.astro';
import PrimeraVictoria from './PrimeraVictoria.astro';
import AntesDelTeclado from './AntesDelTeclado.astro';
import ArbolLlamadas from './ArbolLlamadas.astro';
import ArbolCambio from './ArbolCambio.astro';
import Hanoi from './Hanoi.astro';
import PilaExpresiones from './PilaExpresiones.astro';
import BarrasOrdenacion from './BarrasOrdenacion.astro';
import Cubetas from './Cubetas.astro';
import CintasMezcla from './CintasMezcla.astro';
import TiraBusqueda from './TiraBusqueda.astro';
import CasillasHash from './CasillasHash.astro';
import ArbolBinario from './ArbolBinario.astro';
import ArbolMultivia from './ArbolMultivia.astro';
import GrafoVivo from './GrafoVivo.astro';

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
  Estudio,
  Uml,
  Clave,
  Critico,
  PrimeraVictoria,
  AntesDelTeclado,
  ArbolLlamadas,
  ArbolCambio,
  Hanoi,
  PilaExpresiones,
  BarrasOrdenacion,
  Cubetas,
  CintasMezcla,
  TiraBusqueda,
  CasillasHash,
  ArbolBinario,
  ArbolMultivia,
  GrafoVivo,
} as const satisfies Record<NombreComponenteMdx, unknown>;
