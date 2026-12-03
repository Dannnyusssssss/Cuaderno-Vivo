// Registro cerrado de Estudios de código. El componente Estudio los pide por id
// (lista blanca); cada uno se comprueba contra su archivo real de cpp/ en el
// build (src/lib/estudio.ts). Un mismo Estudio va una sola vez por página (sus
// ids salen del id del Estudio).

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';
import { ESTUDIO_ARREGLO_CPP } from './arreglo-cpp.ts';
import { ESTUDIO_ARREGLO_H } from './arreglo-h.ts';
import { ESTUDIO_NODO_CPP } from './nodo-cpp.ts';
import { ESTUDIO_NODO_H } from './nodo-h.ts';

export const ESTUDIOS = {
  'nodo-h': ESTUDIO_NODO_H,
  'nodo-cpp': ESTUDIO_NODO_CPP,
  'arreglo-h': ESTUDIO_ARREGLO_H,
  'arreglo-cpp': ESTUDIO_ARREGLO_CPP,
} as const satisfies Record<string, DefinicionEstudioCodigo>;

export type IdEstudio = keyof typeof ESTUDIOS;

export function esIdEstudio(id: unknown): id is IdEstudio {
  return typeof id === 'string' && Object.hasOwn(ESTUDIOS, id);
}
