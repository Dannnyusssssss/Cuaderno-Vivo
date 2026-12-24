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
