// Mapa de los componentes del contenido de Estadística: el común (el de C++) más
// los de Estadística. Solo lo cargan sus páginas (la ruta de sus unidades y la
// vista del borrador): así sus estilos no llegan a las demás. Debe tener
// exactamente los nombres de COMPONENTES_MDX y COMPONENTES_MDX_ESTADISTICA.
import type { NombreComponenteMdx, NombreComponenteMdxEstadistica } from '../../config/mdx.ts';
import { componentesMdx } from '../mdx.ts';
import CalculadoraDescriptiva from './CalculadoraDescriptiva.astro';
import CodigoR from './CodigoR.astro';
import Mat from './Mat.astro';
import Barras from './graficos/Barras.astro';
import Caja from './graficos/Caja.astro';
import GraficoFuncion from './graficos/Funcion.astro';
import Histograma from './graficos/Histograma.astro';
import Puntos from './graficos/Puntos.astro';
import Sectores from './graficos/Sectores.astro';

export const componentesMdxEstadistica = {
  ...componentesMdx,
  Mat,
  Histograma,
  Caja,
  Puntos,
  Barras,
  Sectores,
  GraficoFuncion,
  CodigoR,
  CalculadoraDescriptiva,
} as const satisfies Record<NombreComponenteMdx | NombreComponenteMdxEstadistica, unknown>;
