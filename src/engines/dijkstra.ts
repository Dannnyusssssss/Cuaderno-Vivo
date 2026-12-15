// Dijkstra (Hito 7, Unidad 2.5; DESIGN.md §5, fila «Dijkstra»), portado de
// `algDijkstra` del HTML «Grafos a lápiz y papel» con los mismos pasos: la
// versión de clase con arreglos, O(V²) (la del C++ `dijkstra`): en cada vuelta
// se elige el no definitivo de menor d (empate: el primero en orden alfabético),
// pasa a S y se relajan sus aristas. Los pesos van de 1 a 99 (nunca negativos:
// es lo que hace correcto al algoritmo, y el mensaje de cada elección lo dice).
//
// Cada paso trae el estado entero: d, π y S, el elegido, lo que bajó en esta
// ronda, la tabla a mano (una fila por vértice elegido), los estados de vértices
// y aristas (las de π forman el árbol de caminos), el mensaje con el porqué, la
// línea del programa por su nombre y las variables.
//
// Lógica pura: sin DOM, sin azar, sin reloj.

import type { NombresLinea } from './arbol-comun.ts';
import {
  comprobarGrafo,
  comprobarOrigen,
  comprobarTope,
  type EstadoArista,
  type EstadosAristas,
  type EstadosVertices,
  type EstadoVertice,
  nombre,
  nombreArista,
  nombres,
  type Variables,
  vecinos,
} from './grafo-comun.ts';

/** Líneas del programa (`dijkstra`, en D0). */
export const LINEAS_DIJKSTRA = {
  /**
   * `inicio`: d[s] = 0. `elige`: S[u] = true tras buscar el menor. `corta`: el
   * `if (d[u] == INF) break`. `yaEnS`, `noMejora`: el if de relajar cuando no
   * cambia nada (por S o por la suma). `relaja`: d[v] = d[u] + w. `fila`: la fila
   * que se anota al terminar la vuelta.
   */
  dijkstra: ['inicio', 'elige', 'corta', 'yaEnS', 'relaja', 'noMejora', 'fila'],
} as const;

export type LineaDijkstra = NombresLinea<typeof LINEAS_DIJKSTRA>;

/**
 * Marca de una celda de la tabla a mano (DESIGN.md §5): `bajo` = d bajó en esta
 * ronda; `definitiva` = el elegido de la fila; `yaDefinitiva` = ya lo era antes
 * (se escribe «—»); `igual` = se copia de la fila de arriba.
 */
export type MarcaCelda = 'igual' | 'bajo' | 'definitiva' | 'yaDefinitiva';

export interface CeldaAMano {
  /** null = ∞. */
  readonly d: number | null;
  readonly pi: number | null;
  readonly marca: MarcaCelda;
}

export interface FilaAMano {
  /** El vértice elegido en esta fila; null en la fila «inicio». */
  readonly elige: number | null;
  readonly celdas: readonly CeldaAMano[];
  /** La fila que se está escribiendo (aún puede cambiar). */
  readonly enCurso: boolean;
}

export interface PasoDijkstra {
  readonly vertices: EstadosVertices;
  readonly aristas: EstadosAristas;
  /** Mejor distancia conocida (null = ∞). */
  readonly d: readonly (number | null)[];
  /** Predecesor en ese camino (null = ninguno). */
  readonly pi: readonly (number | null)[];
  /** S: d ya es definitiva. */
  readonly definitivo: readonly boolean[];
  /** El elegido de la vuelta en curso (null fuera de una vuelta). */
  readonly elegido: number | null;
  /** Los que bajaron su d en la vuelta en curso. */
  readonly bajaron: readonly number[];
  /** La tabla a mano: «inicio» y una fila por elegido. */
  readonly tabla: readonly FilaAMano[];
  readonly mensaje: string;
  /** La línea del programa, o null en el resultado final. */
  readonly linea: LineaDijkstra | null;
  readonly variables: Variables;
}

const inf = (x: number | null): string => (x === null ? '∞' : String(x));

/** El camino de `s` a `v` siguiendo π hacia atrás (vacío si no se llega). */
export function caminoMinimo(
  pi: readonly (number | null)[],
  d: readonly (number | null)[],
  v: number,
) {
  if (d[v] === null || d[v] === undefined) return [];
  const camino = [v];
  let p = pi[v] ?? null;
  // Cada vértice tiene un solo π y los π forman un árbol: como mucho n saltos.
  while (p !== null && camino.length <= pi.length) {
    camino.unshift(p);
    p = pi[p] ?? null;
  }
  return camino;
}

/** Pasos de Dijkstra desde `origen` (etiqueta de un vértice). */
export function pasosDijkstra(grafo: unknown, origen: unknown): PasoDijkstra[] {
  const g = comprobarGrafo(grafo);
  const s = comprobarOrigen(g, origen);
  const A = vecinos(g);
  const N = g.vertices;
  const n = N.length;
  const d: (number | null)[] = N.map(() => null);
  const pi: (number | null)[] = N.map(() => null);
  /** Arista de π de cada vértice (la que se pinta en el árbol). */
  const pe: (number | null)[] = N.map(() => null);
  const S: boolean[] = N.map(() => false);
  const filas: FilaAMano[] = [];
  const pasos: PasoDijkstra[] = [];
  let actual = -1;
  let bajaron: number[] = [];
  let enCurso = false;
  /** Definitivos antes de la vuelta en curso (para la marca «—»). */
  let antes: boolean[] = [...S];

  const filaViva = (): FilaAMano => ({
    elige: actual,
    celdas: N.map((_, v) => ({
      d: d[v] ?? null,
      pi: pi[v] ?? null,
      marca: antes[v]
        ? 'yaDefinitiva'
        : v === actual
          ? 'definitiva'
          : bajaron.includes(v)
            ? 'bajo'
            : 'igual',
    })),
    enCurso: false,
  });

  const paso = (
    mensaje: string,
    linea: LineaDijkstra | null,
    extra: { mira?: Record<number, EstadoArista>; variables?: Variables } = {},
  ) => {
    comprobarTope(pasos.length);
    const vs: Record<number, EstadoVertice> = {};
    const as: Record<number, EstadoArista> = {};
    for (let i = 0; i < n; i++) {
      if (S[i]) vs[i] = 'terminado';
      else if (d[i] !== null) vs[i] = 'frontera';
      const k = pe[i];
      if (k !== null && k !== undefined) as[k] = 'arbol';
    }
    if (actual >= 0) vs[actual] = 'actual';
    Object.assign(as, extra.mira);
    const tabla: FilaAMano[] = filas.map((f) => ({
      ...f,
      celdas: f.celdas.map((c) => ({ ...c })),
    }));
    if (enCurso) tabla.push({ ...filaViva(), enCurso: true });
    pasos.push({
      vertices: vs,
      aristas: as,
      d: [...d],
      pi: [...pi],
      definitivo: [...S],
      elegido: enCurso ? actual : null,
      bajaron: enCurso ? [...bajaron] : [],
      tabla,
      mensaje,
      linea,
      variables: { ...extra.variables },
    });
  };

  const SN = nombre(N, s);
  d[s] = 0;
  filas.push({
    elige: null,
    celdas: N.map((_, v) => ({ d: v === s ? 0 : null, pi: null, marca: 'igual' })),
    enCurso: false,
  });
  paso(
    `Inicio: d[${SN}] = 0 (el origen está a 0 de sí mismo) y los demás ∞: todavía no se ` +
      'conoce ningún camino hacia ellos. Nadie tiene predecesor (π) y ningún vértice es ' +
      'definitivo (S está vacío).',
    'dijkstra.inicio',
    { variables: { s: SN } },
  );

  for (let vuelta = 0; vuelta < n; vuelta++) {
    let u = -1;
    const candidatos: number[] = [];
    for (let i = 0; i < n; i++) {
      const di = d[i] ?? null;
      if (S[i] || di === null) continue;
      candidatos.push(i);
      if (u < 0 || di < (d[u] ?? Infinity)) u = i;
    }
    if (u < 0) {
      const faltan: number[] = [];
      for (let i = 0; i < n; i++) if (!S[i]) faltan.push(i);
      actual = -1;
      paso(
        `Los que faltan (${nombres(N, faltan)}) tienen d = ∞: no hay ningún camino desde ` +
          `${SN} hasta ellos. Termina el algoritmo (elegir uno con ∞ y sumarle pesos no ` +
          'daría ninguna distancia real).',
        'dijkstra.corta',
      );
      break;
    }
    const du = d[u] ?? 0;
    const U = nombre(N, u);
    antes = [...S];
    actual = u;
    S[u] = true;
    bajaron = [];
    enCurso = true;
    const empatados = candidatos.filter((i) => i !== u && d[i] === du);
    paso(
      `Elijo ${U}: entre los no definitivos con d finita {` +
        candidatos.map((i) => `${nombre(N, i)} = ${inf(d[i] ?? null)}`).join(', ') +
        `} tiene la menor d (${String(du)})` +
        (candidatos.length < S.filter((x) => !x).length + 1
          ? '; los que siguen en ∞ no cuentan, aún no se llega a ellos.'
          : '.') +
        (empatados.length > 0
          ? ` Empata con ${nombres(N, empatados)}: gana el primero en orden alfabético ` +
            '(da la misma distancia; solo fija el orden de la tabla).'
          : '') +
        ` Su d ya es definitiva: cualquier otro camino hasta ${U} tendría que salir por un ` +
        `vértice no definitivo, que ya está a ${String(du)} o más, y los pesos (de 1 en ` +
        `adelante) solo suman. ${U} pasa a S.`,
      'dijkstra.elige',
      { variables: { u: U, [`d[${U}]`]: du } },
    );
    for (const a of A[u] ?? []) {
      const v = a.vertice;
      const V = nombre(N, v);
      const arista = nombreArista(N, g.dirigido, u, v);
      const vars = { u: U, v: V, [`d[${U}]`]: du, w: a.peso };
      if (S[v]) {
        paso(
          `${arista}: ${V} ya es definitivo (está en S). Se eligió antes, con d[${V}] = ` +
            `${inf(d[v] ?? null)} ≤ ${String(du)}, así que llegar a él pasando por ${U} solo ` +
            'puede costar más. No se toca' +
            (pe[u] === a.arista ? ` (es la arista por la que se llegó a ${U}).` : '.'),
          'dijkstra.yaEnS',
          { mira: { [a.arista]: 'descartada' }, variables: vars },
        );
        continue;
      }
      const c = du + a.peso;
      const viejo = d[v] ?? null;
      if (viejo === null || c < viejo) {
        d[v] = c;
        pi[v] = u;
        pe[v] = a.arista;
        bajaron.push(v);
        paso(
          `Relajo ${arista}: d[${U}] + w = ${String(du)} + ${String(a.peso)} = ${String(c)}, ` +
            `menor que d[${V}] = ${inf(viejo)}` +
            (viejo === null ? ' (aún no había camino)' : '') +
            `. Pasar por ${U} es un camino más corto que el mejor conocido, así que lo ` +
            `cambio: d[${V}] = ${String(c)} y π[${V}] = ${U} (a ${V} se llega desde ${U}).`,
          'dijkstra.relaja',
          { mira: { [a.arista]: 'mira' }, variables: { ...vars, [`d[${V}]`]: c } },
        );
      } else {
        paso(
          `${arista}: d[${U}] + w = ${String(du)} + ${String(a.peso)} = ${String(c)}, que no ` +
            `es menor que d[${V}] = ${String(viejo)}. Pasar por ${U} no mejora el camino que ` +
            'ya conocía' +
            (c === viejo ? ' (con empate se queda el de antes: la condición pide «menor»)' : '') +
            ', así que no cambio nada.',
          'dijkstra.noMejora',
          { mira: { [a.arista]: 'descartada' }, variables: { ...vars, [`d[${V}]`]: viejo } },
        );
      }
    }
    filas.push(filaViva());
    enCurso = false;
    paso(
      `Termino la fila de ${U}: ya revisé todas sus aristas. La anoto en la tabla ` +
        (bajaron.length > 0 ? `(bajaron ${nombres(N, bajaron)}).` : '(no bajó ninguno).'),
      'dijkstra.fila',
      { variables: { u: U } },
    );
    actual = -1;
    bajaron = [];
  }

  const ultimo = pasos.at(-1);
  if (!ultimo) throw new Error('El motor no generó pasos.');
  const arbol: Record<number, EstadoArista> = {};
  for (const k of pe) if (k !== null) arbol[k] = 'arbol';
  const lineas = N.map((V, v) => {
    const dv = d[v] ?? null;
    return dv === null
      ? `${V}: inalcanzable`
      : `${V}: ${String(dv)} (${nombres(N, caminoMinimo(pi, d, v)).replaceAll(', ', ' → ')})`;
  });
  comprobarTope(pasos.length);
  pasos.push({
    ...ultimo,
    vertices: { ...ultimo.vertices },
    aristas: arbol,
    d: [...d],
    pi: [...pi],
    definitivo: [...S],
    elegido: null,
    bajaron: [],
    tabla: filas.map((f) => ({ ...f, celdas: f.celdas.map((c) => ({ ...c })) })),
    mensaje:
      `Resultado desde ${SN}: ${lineas.join('; ')}. Las aristas marcadas son las de cada π ` +
      '(una por vértice alcanzado) y forman el árbol de caminos mínimos: siguiéndolas hacia ' +
      'atrás desde un destino sale su camino.',
    linea: null,
    variables: {},
  });
  return pasos;
}
