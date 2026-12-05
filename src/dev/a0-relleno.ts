// Maqueta A0 del Hito 3.3 (solo `astro dev`): tramos de relleno propuestos por
// escenario y variante, con su línea resumen. En A1 pasan a los escenarios
// (src/engines/escenarios/) y el build los valida; aquí solo se ven.
//
// Criterio aprobado: se colapsan los bucles y comprobaciones de lectura con
// leerEntero; los cout del programa quedan visibles.

export interface TramoRelleno {
  readonly desde: number;
  readonly hasta: number;
  readonly resumen: string;
}

export const RELLENO_MAQUETA: Readonly<
  Record<string, Readonly<Record<string, readonly TramoRelleno[]>>>
> = {
  'memoria-basica': {
    correcto: [{ desde: 30, hasta: 39, resumen: 'lee x hasta que esté entre -1000 y 1000' }],
  },
  'nodo-cadena': {
    correcto: [
      { desde: 37, hasta: 42, resumen: 'lee a, b y c (si faltan datos, termina sin crear nodos)' },
    ],
  },
  'arreglo-copia': {
    correcto: [
      { desde: 27, hasta: 36, resumen: 'lee n hasta que esté entre 1 y 10' },
      { desde: 42, hasta: 46, resumen: 'lee valor (si no hay más datos, termina)' },
      { desde: 56, hasta: 65, resumen: 'lee posicion hasta que sea válida en la copia' },
      { desde: 67, hasta: 70, resumen: 'lee nuevo (si no hay más datos, termina)' },
    ],
  },
};
