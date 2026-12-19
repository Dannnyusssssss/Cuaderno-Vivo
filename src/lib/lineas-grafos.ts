// Líneas de GrafoMatriz.cpp y GrafoLista.cpp (2.5) que corresponden a cada
// nombre de línea de los motores de grafos (C0: «bfs.desencola»,
// «dijkstra.relaja»…). Como en lineas-arboles.ts, se calculan en el build a
// partir del archivo real: el bloque vivo escribe bajo el mensaje la línea que
// corre de verdad, con su archivo, su número y en las dos notaciones.
//
// Cada nombre se busca dentro de su método, reconocido por su cabecera completa,
// por el texto exacto del código sin el comentario final. Si el código cambia y
// un nombre deja de aparecer exactamente una vez en su método, el build se
// detiene. La representación, Dijkstra y el bipartito corren sobre la matriz;
// BFS y DFS, sobre las listas (los dos recorren los vecinos en orden alfabético).
// Lee archivos: solo para el build; el navegador usa nombres-grafo.ts.

import { leerArchivo } from './ejercicios-cpp.ts';
import { lineasPorMetodo, type Busqueda } from './lineas-arboles.ts';
import type { LineaOrdenamiento } from './lineas-ordenamiento.ts';
import { NOMBRES_LINEA_GRAFO, type TipoGrafo } from './nombres-grafo.ts';

/** Los dos programas de la 2.5. */
export const ARCHIVOS_GRAFO = ['GrafoMatriz.cpp', 'GrafoLista.cpp'] as const;
export type ArchivoGrafo = (typeof ARCHIVOS_GRAFO)[number];

/** La carpeta de cada programa (cpp/…). */
export const RUTA_GRAFO: Readonly<Record<ArchivoGrafo, string>> = {
  'GrafoMatriz.cpp': 'estructura-de-datos/2-5-grafos/grafo-matriz',
  'GrafoLista.cpp': 'estructura-de-datos/2-5-grafos/grafo-lista',
};

/** El programa de cada bloque. */
export const ARCHIVO_DE_GRAFO: Readonly<Record<TipoGrafo, ArchivoGrafo>> = {
  representacion: 'GrafoMatriz.cpp',
  bfs: 'GrafoLista.cpp',
  dfs: 'GrafoLista.cpp',
  dijkstra: 'GrafoMatriz.cpp',
  bipartito: 'GrafoMatriz.cpp',
};

const AGREGAR = 'void GrafoMatriz::agregarArista(int u, int v, int peso) {';
const BFS = 'void GrafoLista::bfs(int s) const {';
const DFS = 'void GrafoLista::dfs(int s) {';
const VISITAR = 'void GrafoLista::dfsVisitar(int u, int* estado, int* d, int* f, int* padre) {';
const DIJKSTRA = 'void GrafoMatriz::dijkstra(int s) const {';
const BIPARTITO = 'bool GrafoMatriz::esBipartito() const {';

const CODIGO: Readonly<Record<TipoGrafo, Readonly<Record<string, Busqueda>>>> = {
  representacion: {
    'agregarArista.ida': { metodo: AGREGAR, codigo: '*(*(m + u) + v) = peso;' },
    // Sin flechas, la misma arista se escribe también en la casilla simétrica.
    'agregarArista.vuelta': { metodo: AGREGAR, codigo: '*(*(m + v) + u) = peso;' },
  },
  bfs: {
    'bfs.encolaOrigen': { metodo: BFS, codigo: 'cola.encolar(s);' },
    'bfs.mientras': { metodo: BFS, codigo: 'while (!cola.estaVacia()) {' },
    'bfs.desencola': { metodo: BFS, codigo: 'int u = cola.desencolar();' },
    // Ya visto: el if que no deja entrar dos veces a la cola.
    'bfs.yaVisto': { metodo: BFS, codigo: 'if (!*(visto + v)) {' },
    'bfs.encolaVecino': { metodo: BFS, codigo: 'cola.encolar(v);' },
  },
  dfs: {
    'dfs.reinicia': { metodo: DFS, codigo: 'dfsVisitar(i, estado, d, f, padre);' },
    'dfsVisitar.descubre': { metodo: VISITAR, codigo: '*(d + u) = ++tiempo;' },
    'dfsVisitar.baja': { metodo: VISITAR, codigo: 'dfsVisitar(v, estado, d, f, padre);' },
    'dfsVisitar.mira': {
      metodo: VISITAR,
      codigo: '} else if (dirigido || (*(estado + v) == 1 && v != *(padre + u))) {',
    },
    'dfsVisitar.termina': { metodo: VISITAR, codigo: '*(f + u) = ++tiempo;' },
  },
  dijkstra: {
    'dijkstra.inicio': { metodo: DIJKSTRA, codigo: '*(d + s) = 0;' },
    'dijkstra.elige': { metodo: DIJKSTRA, codigo: '*(S + u) = true;' },
    'dijkstra.corta': { metodo: DIJKSTRA, codigo: 'break;' },
    'dijkstra.yaEnS': { metodo: DIJKSTRA, codigo: 'if (*(S + v)) {' },
    'dijkstra.relaja': { metodo: DIJKSTRA, codigo: '*(d + v) = *(d + u) + peso;' },
    // No mejora: el mismo if de relajar, cuando la suma no es menor.
    'dijkstra.noMejora': { metodo: DIJKSTRA, codigo: 'if (*(d + u) + peso < *(d + v)) {' },
    'dijkstra.fila': { metodo: DIJKSTRA, codigo: 'imprimirFila(d, pi, S, u);' },
  },
  bipartito: {
    'bipartito.inicio': { metodo: BIPARTITO, codigo: '*(color + i) = 0;' },
    'bipartito.saca': { metodo: BIPARTITO, codigo: 'int u = cola.desencolar();' },
    'bipartito.colorea': { metodo: BIPARTITO, codigo: '*(color + v) = 1 - *(color + u);' },
    // Distinto: el if del choque, cuando v está en el otro grupo y no pasa nada.
    'bipartito.distinto': {
      metodo: BIPARTITO,
      codigo: '} else if (*(color + v) == *(color + u)) {',
    },
    'bipartito.choca': { metodo: BIPARTITO, codigo: 'return false;' },
    'bipartito.esBipartito': { metodo: BIPARTITO, codigo: 'return true;' },
  },
};

/** El archivo de las líneas de cada bloque y las líneas resueltas en él. */
export interface LineasBloqueGrafo {
  readonly archivo: ArchivoGrafo;
  readonly lineas: readonly LineaOrdenamiento[];
}

/**
 * Las líneas del programa del bloque para cada nombre que usa su motor. Lanza (y
 * detiene el build) si un nombre no tiene búsqueda o si su código no aparece
 * exactamente una vez en su método. `texto` sirve a los tests para probar un
 * archivo cambiado.
 */
export function lineasDeGrafo(tipo: TipoGrafo, texto?: string): LineasBloqueGrafo {
  const archivo = ARCHIVO_DE_GRAFO[tipo];
  const fuente = texto ?? leerArchivo(RUTA_GRAFO[archivo], archivo);
  return {
    archivo,
    lineas: lineasPorMetodo(archivo, fuente, NOMBRES_LINEA_GRAFO[tipo], CODIGO[tipo]),
  };
}
