// Representación de un grafo (Hito 7, Unidad 2.5; DESIGN.md §5, fila
// «Representación de un grafo»): la matriz y la lista de adyacencia, siempre
// sincronizadas, a partir de `repHtml` del HTML «Grafos a lápiz y papel».
//
// Dos convenciones del sitio (decisión G3 del Hito 7, A0): en la matriz, 0 = no
// hay arista (los pesos van de 1 a 99, así que 0 nunca es un peso; el HTML usaba
// ∞) y, en un grafo sin pesos, 1 = hay arista. Las listas van en orden
// alfabético, el mismo en que los recorridos miran a los vecinos.
//
// Además de la foto final, los pasos construyen las dos vistas arista por arista
// (`agregarArista`), para ver por qué un no dirigido escribe dos veces.
//
// Lógica pura: sin DOM, sin azar, sin reloj.

import type { NombresLinea } from './arbol-comun.ts';
import {
  comprobarGrafo,
  comprobarTope,
  nombre,
  nombreArista,
  type Grafo,
  type Variables,
  type Vecino,
  vecinos,
} from './grafo-comun.ts';
import { plural } from './lista-numeros.ts';

/** Líneas del programa (`GrafoMatriz::agregarArista` y `GrafoLista::agregarArista`, en D0). */
export const LINEAS_REPRESENTACION = {
  /** `ida`: m[u][v] = peso (y v a la lista de u). `vuelta`: el `if (!dirigido)`. */
  agregarArista: ['ida', 'vuelta'],
} as const;

export type LineaRepresentacion = NombresLinea<typeof LINEAS_REPRESENTACION>;

export interface Representacion {
  /** m[u][v] = peso (1 sin pesos); 0 = no hay arista. */
  readonly matriz: readonly (readonly number[])[];
  /** Vecinos de cada vértice, en orden alfabético. */
  readonly listas: readonly (readonly Vecino[])[];
}

export interface PasoRepresentacion extends Representacion {
  /** La arista que se agrega (índice en `grafo.aristas`), o null. */
  readonly arista: number | null;
  /** Las celdas [fila, columna] que se escriben en este paso. */
  readonly celdas: readonly (readonly [number, number])[];
  /** Los nodos de lista que entran: [lista de u, vecino v]. */
  readonly nodos: readonly (readonly [number, number])[];
  readonly mensaje: string;
  readonly linea: LineaRepresentacion | null;
  readonly variables: Variables;
}

/** La foto final: matriz y listas del grafo entero. */
export function representar(grafo: unknown): Representacion {
  const g = comprobarGrafo(grafo);
  return { matriz: matrizDe(g, g.aristas.length), listas: listasDe(g, g.aristas.length) };
}

/** La fila u de la matriz (falla en voz alta si no existe). */
function fila(m: number[][], u: number): number[] {
  const f = m[u];
  if (!f) throw new Error(`Fila ${String(u)} fuera de la matriz.`);
  return f;
}

/** Matriz con las primeras `k` aristas. */
function matrizDe(g: Grafo, k: number): number[][] {
  const m = g.vertices.map(() => g.vertices.map(() => 0));
  for (const a of g.aristas.slice(0, k)) {
    fila(m, a.desde)[a.hacia] = a.peso;
    if (!g.dirigido) fila(m, a.hacia)[a.desde] = a.peso;
  }
  return m;
}

/** Listas con las primeras `k` aristas (y, si `soloIda`, la k-ésima solo de ida). */
function listasDe(g: Grafo, k: number, soloIda = false): Vecino[][] {
  const parcial: Grafo = { ...g, aristas: g.aristas.slice(0, k) };
  const l = vecinos(parcial);
  const a = soloIda ? g.aristas[k] : undefined;
  if (a) {
    l[a.desde]?.push({ vertice: a.hacia, peso: a.peso, arista: k });
    l[a.desde]?.sort((x, y) => x.vertice - y.vertice || x.arista - y.arista);
  }
  return l;
}

function copiaMatriz(m: readonly (readonly number[])[]): number[][] {
  return m.map((f) => [...f]);
}

function copiaListas(l: readonly (readonly Vecino[])[]): Vecino[][] {
  return l.map((f) => f.map((v) => ({ ...v })));
}

/**
 * Pasos: el paso 0 (todo en 0 y las listas vacías), cada arista (en un no
 * dirigido, en dos pasos: ida y vuelta) y el resumen de lo que ocupa cada vista.
 */
export function pasosRepresentacion(grafo: unknown): PasoRepresentacion[] {
  const g = comprobarGrafo(grafo);
  const n = g.vertices.length;
  const N = g.vertices;
  const pasos: PasoRepresentacion[] = [];
  const paso = (
    p: Omit<PasoRepresentacion, 'matriz' | 'listas'>,
    matriz: number[][],
    listas: Vecino[][],
  ) => {
    comprobarTope(pasos.length);
    pasos.push({ ...p, matriz: copiaMatriz(matriz), listas: copiaListas(listas) });
  };

  paso(
    {
      arista: null,
      celdas: [],
      nodos: [],
      mensaje:
        `${plural(n, 'vértice', 'vértices')} y ninguna arista todavía. La matriz ya tiene sus ` +
        `${String(n)} × ${String(n)} = ${String(n * n)} celdas, todas en 0: 0 significa «no hay ` +
        `arista» (los pesos van de 1 a 99, así que 0 nunca se confunde con un peso). Cada lista ` +
        'de vecinos empieza vacía (NULL).' +
        (g.ponderado ? '' : ' Sin pesos, cada arista se anota con un 1.'),
      linea: null,
      variables: { n },
    },
    matrizDe(g, 0),
    listasDe(g, 0),
  );

  g.aristas.forEach((a, k) => {
    const u = nombre(N, a.desde);
    const v = nombre(N, a.hacia);
    const w = String(a.peso);
    const ida =
      `Agrego ${nombreArista(N, g.dirigido, a.desde, a.hacia)}` +
      (g.ponderado ? ` (peso ${w})` : '') +
      `: en la matriz, fila ${u} (de dónde sale) y columna ${v} (adónde llega), m[${u}][${v}] = ${w}; ` +
      `en la lista de ${u} entra el nodo ${v}` +
      (g.ponderado ? ` con su peso ${w}` : '') +
      ', en orden alfabético.';
    if (g.dirigido) {
      paso(
        {
          arista: k,
          celdas: [[a.desde, a.hacia]],
          nodos: [[a.desde, a.hacia]],
          mensaje:
            `${ida} Es dirigido: la flecha solo va de ${u} a ${v}, así que m[${v}][${u}] no ` +
            `cambia y ${u} no entra en la lista de ${v}.`,
          linea: 'agregarArista.ida',
          variables: { u, v, peso: a.peso },
        },
        matrizDe(g, k + 1),
        listasDe(g, k + 1),
      );
      return;
    }
    paso(
      {
        arista: k,
        celdas: [[a.desde, a.hacia]],
        nodos: [[a.desde, a.hacia]],
        mensaje: ida,
        linea: 'agregarArista.ida',
        variables: { u, v, peso: a.peso },
      },
      // La ida sola: la vuelta todavía no se escribió.
      (() => {
        const m = matrizDe(g, k);
        fila(m, a.desde)[a.hacia] = a.peso;
        return m;
      })(),
      listasDe(g, k, true),
    );
    paso(
      {
        arista: k,
        celdas: [[a.hacia, a.desde]],
        nodos: [[a.hacia, a.desde]],
        mensaje:
          `No es dirigido: la arista ${u}–${v} no tiene sentido y se cruza de ${v} a ${u} ` +
          `con el mismo costo. Por eso se escribe también al revés: m[${v}][${u}] = ${w} (la ` +
          `matriz queda simétrica) y ${u} entra en la lista de ${v}.`,
        linea: 'agregarArista.vuelta',
        variables: { u, v, peso: a.peso },
      },
      matrizDe(g, k + 1),
      listasDe(g, k + 1),
    );
  });

  const e = g.aristas.length;
  const nodos = g.dirigido ? e : 2 * e;
  const ceros = n * n - nodos;
  paso(
    {
      arista: null,
      celdas: [],
      nodos: [],
      mensaje:
        `Listo: ${plural(e, 'arista', 'aristas')}. La matriz ocupa siempre las ${String(n * n)} ` +
        `celdas, haya o no arista (aquí ${plural(nodos, 'celda', 'celdas')} con peso y ` +
        `${String(ceros)} en 0), y responde al instante si existe una arista: basta mirar una ` +
        `celda. Las listas guardan solo lo que hay: ${plural(nodos, 'nodo', 'nodos')}` +
        (g.dirigido ? ' (uno por flecha)' : ' (dos por arista: una en cada extremo)') +
        ', y para ver los vecinos de un vértice se recorre solo su lista.',
      linea: null,
      variables: { n, aristas: e },
    },
    matrizDe(g, e),
    listasDe(g, e),
  );
  return pasos;
}
