// Los cinco bloques de grafos de la 2.5 y los nombres de línea que usa el motor
// de cada uno («bfs.desencola», «dijkstra.relaja»…). No lee archivos: lo usan
// también vista-grafo.ts y la isla en el navegador. Las líneas del .cpp que
// corresponden a cada nombre las resuelve lineas-grafos.ts, solo en el build.

import { LINEAS_BIPARTITO } from '../engines/bipartito.ts';
import { LINEAS_DIJKSTRA } from '../engines/dijkstra.ts';
import { LINEAS_RECORRIDOS } from '../engines/recorridos-grafo.ts';
import { LINEAS_REPRESENTACION } from '../engines/representacion-grafo.ts';
import { nombresLinea } from './vista-arbol.ts';

export const TIPOS_GRAFO = ['representacion', 'bfs', 'dfs', 'dijkstra', 'bipartito'] as const;
export type TipoGrafo = (typeof TIPOS_GRAFO)[number];

const { bfs, dfs, dfsVisitar } = LINEAS_RECORRIDOS;

/** Los nombres de línea que usa el motor de cada bloque («función.nombre»). */
export const NOMBRES_LINEA_GRAFO: Readonly<Record<TipoGrafo, readonly string[]>> = {
  representacion: nombresLinea(LINEAS_REPRESENTACION),
  bfs: nombresLinea({ bfs }),
  dfs: nombresLinea({ dfs, dfsVisitar }),
  dijkstra: nombresLinea(LINEAS_DIJKSTRA),
  bipartito: nombresLinea(LINEAS_BIPARTITO),
};

/**
 * Los nombres que la isla busca en la plantilla del build: todos los del motor
 * (cada uno tiene su línea; si faltara, el build se habría detenido).
 */
export const nombresConLinea = (tipo: TipoGrafo): readonly string[] => NOMBRES_LINEA_GRAFO[tipo];
