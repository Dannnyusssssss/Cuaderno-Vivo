// Registro cerrado de Estudios: de código y de diagrama. El componente Estudio
// los pide por id (lista blanca); cada uno se comprueba contra su archivo real
// de cpp/ en el build (src/lib/estudio.ts y src/lib/estudio-uml.ts). Un mismo
// Estudio va una sola vez por página (sus ids salen del id del Estudio).

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';
import type { DefinicionEstudioUml } from '../../lib/estudio-uml.ts';
import { ESTUDIO_ABB_CPP } from './abb-cpp.ts';
import { ESTUDIO_ARBOL_B_CPP } from './arbol-b-cpp.ts';
import { ESTUDIO_ARREGLO_CPP } from './arreglo-cpp.ts';
import { ESTUDIO_ARREGLO_H } from './arreglo-h.ts';
import { ESTUDIO_ARREGLO_UML } from './arreglo-uml.ts';
import { ESTUDIO_AVL_CPP } from './avl-cpp.ts';
import { ESTUDIO_BICOLA_CPP } from './bicola-cpp.ts';
import { ESTUDIO_BUSQUEDA_CPP } from './busqueda-cpp.ts';
import { ESTUDIO_CAMBIO_MONEDAS_CPP } from './cambio-monedas-cpp.ts';
import { ESTUDIO_COLA_CIRCULAR_CPP } from './cola-circular-cpp.ts';
import { ESTUDIO_COLA_CIRCULAR_H } from './cola-circular-h.ts';
import { ESTUDIO_COLA_DINAMICA_CPP } from './cola-dinamica-cpp.ts';
import { ESTUDIO_COLA_PRIORIDAD_CPP } from './cola-prioridad-cpp.ts';
import { ESTUDIO_CONTEO_CPP } from './conteo-cpp.ts';
import { ESTUDIO_FACTORIAL_CPP } from './factorial-cpp.ts';
import { ESTUDIO_GRAFO_LISTA_CPP } from './grafo-lista-cpp.ts';
import { ESTUDIO_GRAFO_MATRIZ_CPP } from './grafo-matriz-cpp.ts';
import { ESTUDIO_LISTA_CIRCULAR_CPP } from './lista-circular-cpp.ts';
import { ESTUDIO_LISTA_DOBLE_CPP } from './lista-doble-cpp.ts';
import { ESTUDIO_LISTA_SIMPLE_CPP } from './lista-simple-cpp.ts';
import { ESTUDIO_LISTA_SIMPLE_H } from './lista-simple-h.ts';
import { ESTUDIO_MEZCLA_CPP } from './mezcla-cpp.ts';
import { ESTUDIO_NODO_CPP } from './nodo-cpp.ts';
import { ESTUDIO_NODO_DOBLE_H } from './nodo-doble-h.ts';
import { ESTUDIO_NODO_H } from './nodo-h.ts';
import { ESTUDIO_NODO_MAIN } from './nodo-main.ts';
import { ESTUDIO_NODO_UML } from './nodo-uml.ts';
import { ESTUDIO_ORDEN_MEZCLA_CPP } from './orden-mezcla-cpp.ts';
import { ESTUDIO_ORDENAMIENTO_CPP } from './ordenamiento-cpp.ts';
import { ESTUDIO_PARENTESIS_CPP } from './parentesis-cpp.ts';
import { ESTUDIO_PILA_DINAMICA_CPP } from './pila-dinamica-cpp.ts';
import { ESTUDIO_PILA_ESTATICA_CPP } from './pila-estatica-cpp.ts';
import { ESTUDIO_PILA_ESTATICA_H } from './pila-estatica-h.ts';
import { ESTUDIO_PILA_H } from './pila-h.ts';
import { ESTUDIO_POLINOMIO_CPP } from './polinomio-cpp.ts';
import { ESTUDIO_RECURRENCIAS_CPP } from './recurrencias-cpp.ts';
import { ESTUDIO_REINAS_CPP } from './reinas-cpp.ts';
import { ESTUDIO_TABLA_HASH_CPP } from './tabla-hash-cpp.ts';
import { ESTUDIO_TABLA_LINEAL_CPP } from './tabla-lineal-cpp.ts';

export type DefinicionEstudio = DefinicionEstudioCodigo | DefinicionEstudioUml;

export const ESTUDIOS = {
  'nodo-h': ESTUDIO_NODO_H,
  'nodo-cpp': ESTUDIO_NODO_CPP,
  'nodo-main': ESTUDIO_NODO_MAIN,
  'arreglo-h': ESTUDIO_ARREGLO_H,
  'arreglo-cpp': ESTUDIO_ARREGLO_CPP,
  'nodo-uml': ESTUDIO_NODO_UML,
  'arreglo-uml': ESTUDIO_ARREGLO_UML,
  'lista-simple-h': ESTUDIO_LISTA_SIMPLE_H,
  'lista-simple-cpp': ESTUDIO_LISTA_SIMPLE_CPP,
  'nodo-doble-h': ESTUDIO_NODO_DOBLE_H,
  'lista-doble-cpp': ESTUDIO_LISTA_DOBLE_CPP,
  'lista-circular-cpp': ESTUDIO_LISTA_CIRCULAR_CPP,
  'polinomio-cpp': ESTUDIO_POLINOMIO_CPP,
  'pila-estatica-h': ESTUDIO_PILA_ESTATICA_H,
  'pila-estatica-cpp': ESTUDIO_PILA_ESTATICA_CPP,
  'pila-dinamica-cpp': ESTUDIO_PILA_DINAMICA_CPP,
  'pila-h': ESTUDIO_PILA_H,
  'factorial-cpp': ESTUDIO_FACTORIAL_CPP,
  'parentesis-cpp': ESTUDIO_PARENTESIS_CPP,
  'cola-circular-h': ESTUDIO_COLA_CIRCULAR_H,
  'cola-circular-cpp': ESTUDIO_COLA_CIRCULAR_CPP,
  'cola-dinamica-cpp': ESTUDIO_COLA_DINAMICA_CPP,
  'bicola-cpp': ESTUDIO_BICOLA_CPP,
  'cola-prioridad-cpp': ESTUDIO_COLA_PRIORIDAD_CPP,
  'ordenamiento-cpp': ESTUDIO_ORDENAMIENTO_CPP,
  'mezcla-cpp': ESTUDIO_MEZCLA_CPP,
  'busqueda-cpp': ESTUDIO_BUSQUEDA_CPP,
  'tabla-hash-cpp': ESTUDIO_TABLA_HASH_CPP,
  'tabla-lineal-cpp': ESTUDIO_TABLA_LINEAL_CPP,
  'abb-cpp': ESTUDIO_ABB_CPP,
  'avl-cpp': ESTUDIO_AVL_CPP,
  'arbol-b-cpp': ESTUDIO_ARBOL_B_CPP,
  'grafo-matriz-cpp': ESTUDIO_GRAFO_MATRIZ_CPP,
  'grafo-lista-cpp': ESTUDIO_GRAFO_LISTA_CPP,
  'conteo-cpp': ESTUDIO_CONTEO_CPP,
  'recurrencias-cpp': ESTUDIO_RECURRENCIAS_CPP,
  'cambio-monedas-cpp': ESTUDIO_CAMBIO_MONEDAS_CPP,
  'orden-mezcla-cpp': ESTUDIO_ORDEN_MEZCLA_CPP,
  'reinas-cpp': ESTUDIO_REINAS_CPP,
} as const satisfies Record<string, DefinicionEstudio>;

export type IdEstudio = keyof typeof ESTUDIOS;

export function esIdEstudio(id: unknown): id is IdEstudio {
  return typeof id === 'string' && Object.hasOwn(ESTUDIOS, id);
}

/** ¿Es un Estudio de diagrama? */
export function esEstudioUml(def: DefinicionEstudio): def is DefinicionEstudioUml {
  return def.artefacto === 'uml';
}
