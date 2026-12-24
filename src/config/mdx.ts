// Registro cerrado de componentes que una unidad puede usar en su MDX.
//
// Es una lista de nombres (sin importar los .astro) para que la lea también el
// plugin de compilación que rechaza todo lo demás (src/integraciones/mdx-cerrado.ts),
// que corre al cargar astro.config.mjs. El mapa nombre → componente está en
// src/components/mdx.ts y TypeScript exige que tenga exactamente estos nombres.
//
// Para sumar un componente: añadirlo aquí y en src/components/mdx.ts; si recibe
// props desde MDX, validarlas con lista blanca dentro del componente.

export const COMPONENTES_MDX = [
  'NotaAdhesiva',
  'Resaltador',
  'Esencial',
  'Definicion',
  'Formula',
  'Figura',
  'Margen',
  'SimuladorMemoria',
  'BloqueCodigo',
  'Estudio',
  'Uml',
  'Clave',
  'Critico',
  'PrimeraVictoria',
  'AntesDelTeclado',
  'ArbolLlamadas',
  'ArbolCambio',
  'Hanoi',
  'PilaExpresiones',
  'BarrasOrdenacion',
  'Cubetas',
  'CintasMezcla',
  'TiraBusqueda',
  'CasillasHash',
  'ArbolBinario',
  'ArbolMultivia',
  'GrafoVivo',
] as const;

export type NombreComponenteMdx = (typeof COMPONENTES_MDX)[number];

// Componentes que además pueden usar las unidades de Estadística (fórmulas en
// MathML, gráficos SVG del build y el código R de los ejercicios de r/). Van en
// su propio mapa (src/components/estadistica/mdx.ts), que solo cargan sus
// páginas: así sus estilos no llegan a las demás. El plugin los admite solo en
// el contenido de Estadística.
export const COMPONENTES_MDX_ESTADISTICA = [
  'Mat',
  'Histograma',
  'Caja',
  'Puntos',
  'Barras',
  'Sectores',
  'GraficoFuncion',
  'Dispersion',
  'ArbolProbabilidad',
  'CodigoR',
  'CalculadoraDescriptiva',
  'ExploradorDistribuciones',
] as const;

export type NombreComponenteMdxEstadistica = (typeof COMPONENTES_MDX_ESTADISTICA)[number];
