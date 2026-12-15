// Las líneas de C++ de los bloques de grafos de la 2.5 (Hito 7). Los motores
// (C0) ya nombran la línea de cada paso («bfs.desencola», «dijkstra.relaja»…);
// aquí se reúnen por bloque. Los programas GrafoMatriz.cpp y GrafoLista.cpp
// llegan en D0: hasta entonces ningún nombre está resuelto en un archivo, el
// bloque no lleva línea de código bajo el mensaje y la isla no la busca.
//
// En D0, LINEAS_RESUELTAS se llenará como src/lib/lineas-arboles.ts: cada
// nombre por la cabecera exacta de su función y la línea exacta del .cpp
// (lanza si falta o se repite), y el bloque mostrará la línea como los árboles
// (ControlesGrafo.astro ya deja la plantilla y la isla ya la copia).

import { LINEAS_BIPARTITO } from '../engines/bipartito.ts';
import { LINEAS_DIJKSTRA } from '../engines/dijkstra.ts';
import { LINEAS_RECORRIDOS } from '../engines/recorridos-grafo.ts';
import { LINEAS_REPRESENTACION } from '../engines/representacion-grafo.ts';
import type { LineaOrdenamiento } from './lineas-ordenamiento.ts';
import { nombresLinea } from './vista-arbol.ts';

export const TIPOS_GRAFO = ['representacion', 'bfs', 'dfs', 'dijkstra', 'bipartito'] as const;
export type TipoGrafo = (typeof TIPOS_GRAFO)[number];

/** Los programas de D0 (aún no existen en cpp/). */
export const ARCHIVOS_GRAFO = ['GrafoMatriz.cpp', 'GrafoLista.cpp'] as const;

const { bfs, dfs, dfsVisitar } = LINEAS_RECORRIDOS;

/** Los nombres de línea que usa el motor de cada bloque («función.nombre»). */
export const NOMBRES_LINEA_GRAFO: Readonly<Record<TipoGrafo, readonly string[]>> = {
  representacion: nombresLinea(LINEAS_REPRESENTACION),
  bfs: nombresLinea({ bfs }),
  dfs: nombresLinea({ dfs, dfsVisitar }),
  dijkstra: nombresLinea(LINEAS_DIJKSTRA),
  bipartito: nombresLinea(LINEAS_BIPARTITO),
};

/** El archivo de las líneas de cada bloque y las líneas resueltas en él. */
export interface LineasBloqueGrafo {
  readonly archivo: string;
  readonly lineas: readonly LineaOrdenamiento[];
}

/** Vacías hasta D0: sin GrafoMatriz.cpp ni GrafoLista.cpp no hay línea que mostrar. */
const LINEAS_RESUELTAS: Readonly<Record<TipoGrafo, LineasBloqueGrafo>> = {
  representacion: { archivo: 'GrafoMatriz.cpp', lineas: [] },
  bfs: { archivo: 'GrafoLista.cpp', lineas: [] },
  dfs: { archivo: 'GrafoLista.cpp', lineas: [] },
  dijkstra: { archivo: 'GrafoMatriz.cpp', lineas: [] },
  bipartito: { archivo: 'GrafoLista.cpp', lineas: [] },
};

/** Las líneas del bloque (vacías mientras el .cpp no exista). */
export const lineasDeGrafo = (tipo: TipoGrafo): LineasBloqueGrafo => LINEAS_RESUELTAS[tipo];

/**
 * Los nombres que la isla busca en la plantilla del build: todos los del motor
 * si el bloque tiene líneas; ninguno si aún no las tiene.
 */
export const nombresConLinea = (tipo: TipoGrafo): readonly string[] =>
  LINEAS_RESUELTAS[tipo].lineas.length === 0 ? [] : NOMBRES_LINEA_GRAFO[tipo];
