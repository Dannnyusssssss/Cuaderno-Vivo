// Recorridos de un grafo (Hito 7, Unidad 2.5; DESIGN.md §5, fila «Recorridos
// (BFS y DFS)»), portados de `algBFS` y `algDFS` del HTML «Grafos a lápiz y
// papel» con los mismos pasos: BFS con una cola (marca al encolar, nivel y
// padre) y DFS recursivo con su pila de llamadas (decisión de C0: la variante
// del C++ de clase, `dfsVisitar`), tiempos d/f y el tipo de cada arista; si
// quedan vértices sin descubrir, el DFS empieza otro árbol (como `dfs` del C++).
//
// Los vecinos se miran en orden alfabético (la regla de la tabla a mano). Cada
// paso trae el estado entero: estados de vértices y aristas, la cola o la pila,
// el orden de visita, la tabla a mano, el mensaje (con el porqué), la línea del
// programa por su nombre y las variables.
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

/** Líneas del programa (`bfs`, `dfs` y `dfsVisitar`, en D0). */
export const LINEAS_RECORRIDOS = {
  /** `encolaOrigen`: visto[s] = true y encolar(s). `mientras`: while (!cola.vacia()). */
  bfs: ['encolaOrigen', 'mientras', 'desencola', 'yaVisto', 'encolaVecino'],
  /** `reinicia`: el for de dfs que empieza otro árbol desde un vértice sin descubrir. */
  dfs: ['reinicia'],
  /** `baja`: estado[v] == 0 → padre[v] = u y la llamada; `mira`: el if cuando v no es blanco. */
  dfsVisitar: ['descubre', 'baja', 'mira', 'termina'],
} as const;

export type LineaRecorrido = NombresLinea<typeof LINEAS_RECORRIDOS>;

interface PasoGrafo<L> {
  readonly vertices: EstadosVertices;
  readonly aristas: EstadosAristas;
  readonly mensaje: string;
  /** La línea del programa, o null en el resumen final. */
  readonly linea: L | null;
  readonly variables: Variables;
}

export interface PasoBfs extends PasoGrafo<LineaRecorrido> {
  /** La cola, del frente (sale) al fin (entra). */
  readonly cola: readonly number[];
  /** El que acaba de entrar a la cola en este paso. */
  readonly entra: number | null;
  /** Orden de visita (salida de la cola). */
  readonly orden: readonly number[];
  /** nivel[v]: aristas desde el origen (null = aún no visto). */
  readonly nivel: readonly (number | null)[];
  readonly padre: readonly (number | null)[];
}

export type TipoAristaDfs = 'arbol' | 'retroceso' | 'avance' | 'cruce';

export interface PasoDfs extends PasoGrafo<LineaRecorrido> {
  /** La pila de llamadas, del fondo a la cima (la de la cima es la llamada que corre). */
  readonly pila: readonly number[];
  /** Orden de descubrimiento. */
  readonly orden: readonly number[];
  /** d[v]: al descubrir; f[v]: al terminar (null = aún no). */
  readonly d: readonly (number | null)[];
  readonly f: readonly (number | null)[];
  readonly padre: readonly (number | null)[];
  /** Tipo de cada arista ya mirada, por su índice. */
  readonly tipos: Readonly<Record<number, TipoAristaDfs>>;
}

// ---------------------------------------------------------------------------
// BFS

/** Pasos del BFS desde `origen` (etiqueta de un vértice). */
export function pasosBfs(grafo: unknown, origen: unknown): PasoBfs[] {
  const g = comprobarGrafo(grafo);
  const s = comprobarOrigen(g, origen);
  const A = vecinos(g);
  const N = g.vertices;
  const n = N.length;
  const estado: (0 | 1 | 2)[] = N.map(() => 0);
  const nivel: (number | null)[] = N.map(() => null);
  const padre: (number | null)[] = N.map(() => null);
  const cola: number[] = [];
  const orden: number[] = [];
  const arbol = new Set<number>();
  const pasos: PasoBfs[] = [];
  let actual = -1;

  const paso = (
    mensaje: string,
    linea: LineaRecorrido | null,
    extra: { mira?: Record<number, EstadoArista>; entra?: number; variables?: Variables } = {},
  ) => {
    comprobarTope(pasos.length);
    const vs: Record<number, EstadoVertice> = {};
    for (let i = 0; i < n; i++) {
      if (estado[i] === 1) vs[i] = 'frontera';
      else if (estado[i] === 2) vs[i] = 'terminado';
    }
    if (actual >= 0) vs[actual] = 'actual';
    const as: Record<number, EstadoArista> = {};
    for (const k of arbol) as[k] = 'arbol';
    Object.assign(as, extra.mira);
    pasos.push({
      vertices: vs,
      aristas: as,
      cola: [...cola],
      entra: extra.entra ?? null,
      orden: [...orden],
      nivel: [...nivel],
      padre: [...padre],
      mensaje,
      linea,
      variables: { ...extra.variables },
    });
  };

  const S = nombre(N, s);
  estado[s] = 1;
  nivel[s] = 0;
  cola.push(s);
  paso(
    `Marco ${S} como visto (nivel 0: está a 0 aristas de sí mismo) y lo encolo. Se marca al ` +
      'encolar y no al sacar: así, mientras espera en la cola, ningún otro vecino lo vuelve a ' +
      'meter y cada vértice entra una sola vez.',
    'bfs.encolaOrigen',
    { entra: s, variables: { s: S } },
  );

  while (cola.length > 0) {
    const u = cola.shift() ?? -1;
    const U = nombre(N, u);
    actual = u;
    orden.push(u);
    const lista = A[u] ?? [];
    paso(
      `Saco ${U} del frente de la cola: es el siguiente en visitarse, porque entró antes que ` +
        'los que esperan detrás (primero en entrar, primero en salir). ' +
        (lista.length > 0
          ? `Reviso sus vecinos en orden alfabético: ${nombres(
              N,
              lista.map((a) => a.vertice),
            )}.`
          : 'No tiene vecinos que revisar.'),
      'bfs.desencola',
      { variables: { u: U } },
    );
    for (const a of lista) {
      const v = a.vertice;
      const V = nombre(N, v);
      const arista = nombreArista(N, g.dirigido, u, v);
      if (nivel[v] === null) {
        const nu = (nivel[u] ?? 0) + 1;
        nivel[v] = nu;
        padre[v] = u;
        estado[v] = 1;
        cola.push(v);
        arbol.add(a.arista);
        paso(
          `${arista}: ${V} no estaba visto. Lo marco ya, nivel[${V}] = nivel[${U}] + 1 = ` +
            `${String(nu)} (una arista más que ${U}), padre[${V}] = ${U}, y lo encolo al fin: ` +
            `se visitará después de todos los de nivel ${String(nu - 1)} que ya esperan.`,
          'bfs.encolaVecino',
          {
            mira: { [a.arista]: 'mira' },
            entra: v,
            variables: { u: U, v: V, [`nivel[${V}]`]: nu },
          },
        );
      } else {
        // En un no dirigido, la arista al padre es la del árbol por la que u entró.
        const porDondeLlego = arbol.has(a.arista);
        paso(
          `${arista}: ` +
            (porDondeLlego
              ? `es la arista por la que ${U} entró a la cola (${V} es su padre en el árbol ` +
                'BFS). '
              : '') +
            `${V} ya estaba visto (está en la cola o ya salió), así que no se encola ` +
            'otra vez: saldría dos veces y se visitaría dos veces. Y no hace falta: el camino ' +
            `que ya le dio nivel ${String(nivel[v])} no es más largo que pasar por ${U}.`,
          'bfs.yaVisto',
          { mira: { [a.arista]: 'descartada' }, variables: { u: U, v: V } },
        );
      }
    }
    estado[u] = 2;
    actual = -1;
    paso(
      `Termino con ${U}: ya encolé a todos sus vecinos nuevos. Vuelvo a preguntar si la ` +
        'cola está vacía.',
      'bfs.mientras',
      { variables: { u: U } },
    );
  }

  const fuera: number[] = [];
  for (let i = 0; i < n; i++) if (estado[i] === 0) fuera.push(i);
  const ultimo = pasos.at(-1);
  if (!ultimo) throw new Error('El motor no generó pasos.');
  comprobarTope(pasos.length);
  pasos.push({
    ...ultimo,
    vertices: { ...ultimo.vertices },
    aristas: { ...ultimo.aristas },
    cola: [...ultimo.cola],
    orden: [...ultimo.orden],
    nivel: [...ultimo.nivel],
    padre: [...ultimo.padre],
    mensaje:
      `Cola vacía: fin. Orden BFS = ${nombres(N, orden)}. ` +
      (fuera.length > 0
        ? `No se llega desde ${S} a ${nombres(N, fuera)} (otra componente, o sin camino): ` +
          'el BFS solo visita lo alcanzable desde su origen.'
        : 'Las aristas del árbol BFS dan, para cada vértice, un camino con el menor número ' +
          `de aristas desde ${S}; su largo es el nivel.`),
    linea: null,
    variables: {},
  });
  return pasos;
}

// ---------------------------------------------------------------------------
// DFS

/** Pasos del DFS recursivo desde `origen`; si queda alguno sin descubrir, sigue desde él. */
export function pasosDfs(grafo: unknown, origen: unknown): PasoDfs[] {
  const g = comprobarGrafo(grafo);
  const s = comprobarOrigen(g, origen);
  const A = vecinos(g);
  const N = g.vertices;
  const n = N.length;
  const color: (0 | 1 | 2)[] = N.map(() => 0);
  const d: (number | null)[] = N.map(() => null);
  const f: (number | null)[] = N.map(() => null);
  const padre: (number | null)[] = N.map(() => null);
  const pila: number[] = [];
  const orden: number[] = [];
  const tipos: Record<number, TipoAristaDfs> = {};
  const pasos: PasoDfs[] = [];
  let tiempo = 0;
  let actual = -1;

  const paso = (
    mensaje: string,
    linea: LineaRecorrido | null,
    extra: { mira?: number; variables?: Variables } = {},
  ) => {
    comprobarTope(pasos.length);
    const vs: Record<number, EstadoVertice> = {};
    for (let i = 0; i < n; i++) {
      if (color[i] === 1) vs[i] = 'frontera';
      else if (color[i] === 2) vs[i] = 'terminado';
    }
    if (actual >= 0) vs[actual] = 'actual';
    const as: Record<number, EstadoArista> = {};
    for (const [k, t] of Object.entries(tipos)) as[Number(k)] = t;
    if (extra.mira !== undefined) as[extra.mira] = 'mira';
    pasos.push({
      vertices: vs,
      aristas: as,
      pila: [...pila],
      orden: [...orden],
      d: [...d],
      f: [...f],
      padre: [...padre],
      tipos: { ...tipos },
      mensaje,
      linea,
      variables: { ...extra.variables, tiempo },
    });
  };

  const visitar = (u: number): void => {
    const U = nombre(N, u);
    color[u] = 1;
    tiempo++;
    d[u] = tiempo;
    pila.push(u);
    orden.push(u);
    actual = u;
    paso(
      `Descubro ${U}: d[${U}] = ${String(tiempo)} (el reloj sube 1). Su llamada entra a la ` +
        `pila y ${U} queda gris: empezó y todavía no termina. Ahora miro sus vecinos en orden ` +
        'alfabético, y en cuanto encuentre uno nuevo bajo por él antes de mirar los demás.',
      'dfsVisitar.descubre',
      { variables: { u: U } },
    );
    for (const a of A[u] ?? []) {
      // Ya mirada desde el otro extremo (en un no dirigido, la arista al padre).
      if (tipos[a.arista] !== undefined) continue;
      const v = a.vertice;
      const V = nombre(N, v);
      const arista = nombreArista(N, g.dirigido, u, v);
      actual = u;
      if (color[v] === 0) {
        tipos[a.arista] = 'arbol';
        padre[v] = u;
        paso(
          `${arista}: ${V} es blanco (nunca descubierto), así que es una arista de árbol: ` +
            `padre[${V}] = ${U} y bajo a ${V} con una llamada nueva. ${U} queda esperando ` +
            `en la pila: seguirá con sus otros vecinos cuando ${V} termine.`,
          'dfsVisitar.baja',
          { mira: a.arista, variables: { u: U, v: V } },
        );
        visitar(v);
        actual = u;
      } else if (color[v] === 1) {
        tipos[a.arista] = 'retroceso';
        paso(
          `${arista}: ${V} es gris, sigue en la pila: es un antepasado de ${U} que no ha ` +
            `terminado. Esta arista vuelve a él y cierra un ciclo (arista de retroceso). No ` +
            'se baja: entrar de nuevo a un vértice de la pila daría vueltas sin fin.',
          'dfsVisitar.mira',
          { mira: a.arista, variables: { u: U, v: V } },
        );
      } else {
        const avance = (d[u] ?? 0) < (d[v] ?? 0);
        tipos[a.arista] = avance ? 'avance' : 'cruce';
        paso(
          `${arista}: ${V} es negro, ya terminó: todo lo que se alcanza desde él ya se ` +
            'exploró, así que no se vuelve a entrar. ' +
            (avance
              ? `Como d[${U}] < d[${V}], ${V} se descubrió dentro de la llamada de ${U}: es ` +
                'descendiente, y esta es una arista de avance.'
              : `Como d[${U}] > d[${V}], ${V} terminó antes de que empezara ${U}: está en otra ` +
                'rama, y esta es una arista de cruce.'),
          'dfsVisitar.mira',
          { mira: a.arista, variables: { u: U, v: V } },
        );
      }
    }
    color[u] = 2;
    tiempo++;
    f[u] = tiempo;
    pila.pop();
    actual = u;
    const arriba = pila[pila.length - 1];
    paso(
      `A ${U} no le quedan vecinos sin mirar: termina, f[${U}] = ${String(tiempo)}, su ` +
        `llamada sale de la pila y queda negro. ` +
        (arriba === undefined
          ? 'La pila queda vacía.'
          : `La llamada regresa a ${nombre(N, arriba)}, que sigue con sus vecinos donde los dejó.`),
      'dfsVisitar.termina',
      { variables: { u: U } },
    );
    actual = -1;
  };

  visitar(s);
  for (let q = 0; q < n; q++) {
    if (color[q] !== 0) continue;
    paso(
      `Quedó ${nombre(N, q)} sin descubrir: desde ${nombre(N, s)} no se llega a él (otra ` +
        'componente, o las flechas no lo permiten). Para recorrer todo el grafo, empiezo un ' +
        `árbol nuevo desde ${nombre(N, q)}.`,
      'dfs.reinicia',
      { variables: { u: nombre(N, q) } },
    );
    visitar(q);
  }

  const ciclo = Object.values(tipos).includes('retroceso');
  const ultimo = pasos.at(-1);
  if (!ultimo) throw new Error('El motor no generó pasos.');
  comprobarTope(pasos.length);
  pasos.push({
    ...ultimo,
    vertices: { ...ultimo.vertices },
    aristas: { ...ultimo.aristas },
    pila: [...ultimo.pila],
    orden: [...ultimo.orden],
    d: [...ultimo.d],
    f: [...ultimo.f],
    padre: [...ultimo.padre],
    tipos: { ...ultimo.tipos },
    mensaje:
      `Fin. Orden DFS = ${nombres(N, orden)}. ` +
      (ciclo
        ? 'Hubo arista de retroceso: el grafo tiene un ciclo.'
        : 'Sin aristas de retroceso: no hay ciclos.'),
    linea: null,
    variables: { tiempo },
  });
  return pasos;
}
