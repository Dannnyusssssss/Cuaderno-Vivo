// Registro cerrado de escenarios del simulador de memoria. El componente los
// pide por id (lista blanca) y la isla los regenera con «tus datos». Cada
// escenario tiene variantes: el programa correcto y sus trampas («¿Y si me equivoco?»).

import type { Escenario } from '../memoria.ts';
import {
  CODIGO_DOBLE_DELETE,
  CODIGO_NODO_CADENA,
  CODIGO_SIN_DELETE,
  DATOS_NODO_CADENA,
  escenarioDobleDelete,
  escenarioNodoCadena,
  escenarioSinDelete,
} from './nodo-cadena.ts';

/** Código de una variante: un tramo de un archivo de cpp/ o el código propio de una trampa. */
export type CodigoVariante =
  | {
      readonly tipo: 'archivo';
      readonly ejercicio: string;
      readonly archivo: string;
      readonly desde: number;
      readonly hasta: number;
    }
  | { readonly tipo: 'trampa'; readonly lineas: readonly string[] };

export interface DatosVariante {
  readonly cantidad: number;
  readonly min: number;
  readonly max: number;
  readonly porDefecto: readonly number[];
}

export interface Variante {
  readonly id: string;
  readonly titulo: string;
  readonly codigo: CodigoVariante;
  /** Solo si la variante acepta «tus datos». */
  readonly datos?: DatosVariante;
  readonly construir: (datos: readonly number[]) => Escenario;
}

export interface DefinicionEscenario {
  readonly titulo: string;
  readonly variantes: readonly Variante[];
}

export const ESCENARIOS_MEMORIA = {
  'nodo-cadena': {
    titulo: 'La cadena de tres nodos, en la memoria',
    variantes: [
      {
        id: 'correcto',
        titulo: 'El programa',
        codigo: { tipo: 'archivo', ...CODIGO_NODO_CADENA },
        datos: DATOS_NODO_CADENA,
        construir: escenarioNodoCadena,
      },
      {
        id: 'sin-delete',
        titulo: '¿Y si olvido el delete?',
        codigo: { tipo: 'trampa', lineas: CODIGO_SIN_DELETE },
        construir: () => escenarioSinDelete(),
      },
      {
        id: 'doble-delete',
        titulo: '¿Y si libero dos veces?',
        codigo: { tipo: 'trampa', lineas: CODIGO_DOBLE_DELETE },
        construir: () => escenarioDobleDelete(),
      },
    ],
  },
} as const satisfies Record<string, DefinicionEscenario>;

export type IdEscenarioMemoria = keyof typeof ESCENARIOS_MEMORIA;

export function esIdEscenarioMemoria(id: unknown): id is IdEscenarioMemoria {
  return typeof id === 'string' && Object.hasOwn(ESCENARIOS_MEMORIA, id);
}
