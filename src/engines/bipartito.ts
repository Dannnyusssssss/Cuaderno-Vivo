// ¿Es bipartito? (Hito 7, Unidad 2.5), a partir de `bipartite` del HTML «Grafos
// a lápiz y papel», que no tenía pasos: el mismo coloreo de dos grupos en BFS
// (cada componente empieza en el grupo 1, cada vecino va al grupo contrario) y
// el mismo orden, ahora paso a paso. Si una arista une dos del mismo grupo, se
// detiene y muestra el ciclo impar que lo impide (el porqué del «no»).
//
// La dirección no importa: en un dirigido se miran las aristas sin flecha.
// Los grupos se llaman 1 y 2 (en el motor, 0 y 1).
//
// Lógica pura: sin DOM, sin azar, sin reloj.

import type { NombresLinea } from './arbol-comun.ts';
import {
  comprobarGrafo,
  comprobarTope,
  type EstadoArista,
  type EstadosAristas,
  type EstadosVertices,
  type EstadoVertice,
  nombre,
  nombres,
  type Variables,
  vecinos,
} from './grafo-comun.ts';

/** Líneas del programa (`esBipartito`, en D0). */
export const LINEAS_BIPARTITO = {
  /**
   * `inicio`: color[i] = 0 y encolar (cada componente). `saca`: u = desencolar.
   * `colorea`: color[v] = 1 − color[u]. `distinto`: el if cuando v ya tiene el
   * otro grupo. `choca`: return false. `esBipartito`: return true.
   */
  bipartito: ['inicio', 'saca', 'colorea', 'distinto', 'choca', 'esBipartito'],
} as const;

export type LineaBipartito = NombresLinea<typeof LINEAS_BIPARTITO>;

export type Grupo = 0 | 1;

export interface Conflicto {
  /** La arista que une dos vértices del mismo grupo. */
  readonly arista: number;
  /** El ciclo impar, vértice por vértice (el último se une con el primero por `arista`). */
  readonly ciclo: readonly number[];
  /** Las aristas de ese ciclo. */
  readonly aristasCiclo: readonly number[];
}

export interface PasoBipartito {
  readonly vertices: EstadosVertices;
  readonly aristas: EstadosAristas;
  /** Grupo de cada vértice (null = aún sin grupo). */
  readonly grupo: readonly (Grupo | null)[];
  readonly cola: readonly number[];
  /** El que acaba de entrar a la cola. */
  readonly entra: number | null;
  /** null mientras no hay choque. */
  readonly conflicto: Conflicto | null;
  /** null hasta el final; true o false en el último paso. */
  readonly bipartito: boolean | null;
  readonly mensaje: string;
  readonly linea: LineaBipartito;
  readonly variables: Variables;
}

const nombreGrupo = (c: Grupo): string => (c === 0 ? 'grupo 1' : 'grupo 2');

/** Pasos del coloreo: hasta el primer choque o hasta pintar todo el grafo. */
export function pasosBipartito(grafo: unknown): PasoBipartito[] {
  const g = comprobarGrafo(grafo);
  const A = vecinos(g, true);
  const N = g.vertices;
  const n = N.length;
  const grupo: (Grupo | null)[] = N.map(() => null);
  const padre: (number | null)[] = N.map(() => null);
  const aristaPadre: (number | null)[] = N.map(() => null);
  const hecho: boolean[] = N.map(() => false);
  const cola: number[] = [];
  const pasos: PasoBipartito[] = [];
  let actual = -1;

  const paso = (
    mensaje: string,
    linea: LineaBipartito,
    extra: {
      mira?: Record<number, EstadoArista>;
      entra?: number;
      conflicto?: Conflicto;
      bipartito?: boolean;
      variables?: Variables;
    } = {},
  ) => {
    comprobarTope(pasos.length);
    const vs: Record<number, EstadoVertice> = {};
    const as: Record<number, EstadoArista> = {};
    for (let i = 0; i < n; i++) {
      if (hecho[i]) vs[i] = 'terminado';
      else if (grupo[i] !== null) vs[i] = 'frontera';
      const k = aristaPadre[i];
      if (k !== null && k !== undefined) as[k] = 'arbol';
    }
    if (actual >= 0) vs[actual] = 'actual';
    Object.assign(as, extra.mira);
    const c = extra.conflicto;
    pasos.push({
      vertices: vs,
      aristas: as,
      grupo: [...grupo],
      cola: [...cola],
      entra: extra.entra ?? null,
      conflicto: c
        ? { arista: c.arista, ciclo: [...c.ciclo], aristasCiclo: [...c.aristasCiclo] }
        : null,
      bipartito: extra.bipartito ?? null,
      mensaje,
      linea,
      variables: { ...extra.variables },
    });
  };

  /** u, padre(u), …, hasta la raíz de su árbol de coloreo. */
  const subir = (u: number): number[] => {
    const camino = [u];
    let p = padre[u] ?? null;
    while (p !== null && camino.length <= n) {
      camino.push(p);
      p = padre[p] ?? null;
    }
    return camino;
  };

  /** El ciclo que cierra la arista k entre u y v (del mismo grupo): u → … → ancestro común → … → v. */
  const cicloImpar = (u: number, v: number, k: number): Conflicto => {
    const deU = subir(u);
    const deV = subir(v);
    const comun = deU.find((x) => deV.includes(x)) ?? u;
    const tramoU = deU.slice(0, deU.indexOf(comun) + 1);
    const tramoV = deV.slice(0, deV.indexOf(comun)).reverse();
    const ciclo = [...tramoU, ...tramoV];
    const aristasCiclo: number[] = [];
    for (const x of [...deU.slice(0, deU.indexOf(comun)), ...deV.slice(0, deV.indexOf(comun))]) {
      const e = aristaPadre[x];
      if (e !== null && e !== undefined) aristasCiclo.push(e);
    }
    aristasCiclo.push(k);
    return { arista: k, ciclo, aristasCiclo };
  };

  for (let i = 0; i < n; i++) {
    if (grupo[i] !== null) continue;
    const I = nombre(N, i);
    grupo[i] = 0;
    cola.push(i);
    actual = -1;
    paso(
      i === 0
        ? `Empiezo por ${I} y le doy el grupo 1 (da igual cuál: los dos grupos se pueden ` +
            'intercambiar). La regla: toda arista debe unir un vértice de cada grupo, así que ' +
            'cada vecino irá al grupo contrario. Recorro en anchura, con una cola.' +
            (g.dirigido
              ? ' Las flechas no importan aquí: solo se mira qué vértices están unidos.'
              : '')
        : `${I} no tiene grupo: no está unido a nada de lo ya pintado (es otra componente), ` +
            'así que ninguna arista lo obliga. Empiezo de nuevo desde él, con el grupo 1.',
      'bipartito.inicio',
      { entra: i, variables: { u: I } },
    );
    while (cola.length > 0) {
      const u = cola.shift() ?? -1;
      const U = nombre(N, u);
      const gu: Grupo = grupo[u] ?? 0;
      const otro: Grupo = gu === 0 ? 1 : 0;
      actual = u;
      const lista = A[u] ?? [];
      paso(
        `Saco ${U} (${nombreGrupo(gu)}) de la cola: todos sus vecinos tienen que quedar en el ` +
          `${nombreGrupo(otro)}. ` +
          (lista.length > 0
            ? `Los reviso: ${nombres(
                N,
                lista.map((a) => a.vertice),
              )}.`
            : 'No tiene vecinos.'),
        'bipartito.saca',
        { variables: { u: U } },
      );
      for (const a of lista) {
        const v = a.vertice;
        const V = nombre(N, v);
        const arista = `${U}–${V}`;
        const gv = grupo[v] ?? null;
        if (gv === null) {
          grupo[v] = otro;
          padre[v] = u;
          aristaPadre[v] = a.arista;
          cola.push(v);
          paso(
            `${arista}: ${V} todavía no tiene grupo. Como está unido a ${U}, no puede ir con ` +
              `él: va al ${nombreGrupo(otro)}, y lo encolo para revisar después sus vecinos.`,
            'bipartito.colorea',
            { mira: { [a.arista]: 'mira' }, entra: v, variables: { u: U, v: V } },
          );
        } else if (gv !== gu) {
          paso(
            `${arista}: ${V} ya está en el ${nombreGrupo(gv)}, el contrario de ${U}: esta ` +
              'arista une los dos grupos, como debe ser' +
              (aristaPadre[u] === a.arista
                ? ` (es la arista por la que ${U} recibió su grupo).`
                : '.'),
            'bipartito.distinto',
            { mira: { [a.arista]: 'descartada' }, variables: { u: U, v: V } },
          );
        } else {
          const c = cicloImpar(u, v, a.arista);
          const largo = c.aristasCiclo.length;
          const mira: Record<number, EstadoArista> = {};
          for (const k of c.aristasCiclo) mira[k] = 'conflicto';
          paso(
            `${arista}: ${V} ya está en el ${nombreGrupo(gv)}, el mismo que ${U}, y son ` +
              `vecinos: choque. Mira el ciclo ${[...c.ciclo, u].map((x) => nombre(N, x)).join(' → ')}: ` +
              `tiene ${String(largo)} aristas, un número impar. Al recorrer un ciclo los grupos se ` +
              'alternan (1, 2, 1, 2…); con un número impar de aristas, al cerrar la vuelta dos ' +
              'vecinos quedan en el mismo grupo. Ningún reparto lo arregla: el grafo no es bipartito.',
            'bipartito.choca',
            { mira, conflicto: c, bipartito: false, variables: { u: U, v: V } },
          );
          return pasos;
        }
      }
      hecho[u] = true;
    }
  }

  actual = -1;
  const g1 = N.map((_, i) => i).filter((i) => grupo[i] === 0);
  const g2 = N.map((_, i) => i).filter((i) => grupo[i] === 1);
  paso(
    `Es bipartito: grupo 1 = {${nombres(N, g1)}} y grupo 2 = {${nombres(N, g2)}}` +
      (g2.length === 0 ? ' (vacío: no hay aristas)' : '') +
      '. Toda arista une un vértice de cada grupo, y por eso ningún ciclo del grafo es impar.',
    'bipartito.esBipartito',
    { bipartito: true },
  );
  return pasos;
}
