// Motores de grafos del Hito 7 (representación, BFS, DFS, Dijkstra y
// bipartito). Las cifras de referencia (pasos, órdenes y distancias de los
// ejemplos) salen de ejecutar `algBFS`, `algDFS`, `algDijkstra`, `bipartite` y
// `repHtml` del HTML «Grafos a lápiz y papel»; además se comparó paso a paso
// (estado de cada vértice y arista, insignias, cola o pila, orden y tablas) en
// 6097 casos (los ejemplos desde cada vértice y 6000 grafos al azar), sin
// ninguna diferencia. Aquí se fijan esas cifras, las tablas de Dijkstra hechas a
// mano, que los mensajes digan el porqué, invariantes de cada paso con grafos al
// azar (con semilla) contra referencias independientes, las entradas que el
// motor no admite y que los pasos no compartan nada.

import { describe, expect, it } from 'vitest';
import { LINEAS_BIPARTITO, pasosBipartito } from '../src/engines/bipartito.ts';
import {
  caminoMinimo,
  LINEAS_DIJKSTRA,
  pasosDijkstra,
  type FilaAMano,
} from '../src/engines/dijkstra.ts';
import {
  comprobarGrafo,
  EJEMPLO_CLASE,
  EJEMPLO_CLASE_DIRIGIDO,
  EJEMPLOS_BIPARTITO,
  EJEMPLOS_DIJKSTRA,
  EJEMPLOS_RECORRIDOS,
  EJEMPLOS_REPRESENTACION,
  ErrorGrafo,
  MAX_PASOS_GRAFO,
  TOPES_GRAFO,
  type EjemploGrafo,
  type EntradaArista,
  type EntradaGrafo,
  type Grafo,
} from '../src/engines/grafo-comun.ts';
import { LINEAS_RECORRIDOS, pasosBfs, pasosDfs } from '../src/engines/recorridos-grafo.ts';
import {
  LINEAS_REPRESENTACION,
  pasosRepresentacion,
  representar,
} from '../src/engines/representacion-grafo.ts';

const SIN_HTML = /<[a-z/]|&[a-z]+;/i;

/** Nombres «función.nombre» de una tabla de líneas. */
const nombresLinea = (t: Readonly<Record<string, readonly string[]>>): Set<string> =>
  new Set(Object.entries(t).flatMap(([f, ns]) => ns.map((n) => `${f}.${n}`)));

/** El último paso (falla en voz alta si no hay ninguno). */
function ultimo<T>(pasos: readonly T[]): T {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('Sin pasos.');
  return p;
}

const ejemplo = (lista: readonly EjemploGrafo[], nombre: string): EjemploGrafo => {
  const e = lista.find((x) => x.nombre === nombre);
  if (!e) throw new Error(`Falta el ejemplo ${nombre}`);
  return e;
};

const letras = (g: EntradaGrafo, ids: readonly number[]): string => {
  const N = comprobarGrafo(g).vertices;
  return ids.map((i) => N[i]).join('');
};

/** Una fila de la tabla a mano como en el papel: «—» ya definitivo, «*» se vuelve definitivo, «↓» bajó. */
function filaPapel(N: readonly string[], f: FilaAMano): string {
  const celdas = f.celdas.map((c) =>
    c.marca === 'yaDefinitiva'
      ? '—'
      : (c.d === null ? '∞' : String(c.d)) +
        (c.pi === null ? '' : `,${N[c.pi] ?? '?'}`) +
        (c.marca === 'definitiva' ? '*' : c.marca === 'bajo' ? '↓' : ''),
  );
  return [f.elige === null ? 'inicio' : (N[f.elige] ?? '?'), ...celdas].join(' ');
}

// ---------------------------------------------------------------------------
// Grafos al azar (semilla fija) en todo el dominio del editor

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function grafosAlAzar(cantidad: number, semilla: number): { g: EntradaGrafo; origen: string }[] {
  const r = mulberry(semilla);
  const ent = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const casos: { g: EntradaGrafo; origen: string }[] = [];
  for (let k = 0; k < cantidad; k++) {
    const n = ent(1, 8);
    const vs = new Set<string>();
    while (vs.size < n) {
      let s = '';
      const largo = r() < 0.7 ? 1 : ent(2, 3);
      for (let i = 0; i < largo; i++) s += LET[ent(0, 25)] ?? 'A';
      vs.add(s);
    }
    const vertices = [...vs];
    const dirigido = r() < 0.5;
    const ponderado = r() < 0.7;
    const pares: [number, number][] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) if (i !== j && (dirigido || i < j)) pares.push([i, j]);
    for (let i = pares.length - 1; i > 0; i--) {
      const j = ent(0, i);
      const t = pares[i];
      const o = pares[j];
      if (t && o) [pares[i], pares[j]] = [o, t];
    }
    // La mitad, densos (para llegar al tope de 20 aristas).
    const m = r() < 0.5 ? ent(0, Math.min(20, pares.length)) : Math.min(20, pares.length);
    const aristas: EntradaArista[] = pares.slice(0, m).map(([i, j]) => {
      const desde = vertices[i] ?? 'A';
      const hacia = vertices[j] ?? 'A';
      return ponderado ? { desde, hacia, peso: r() < 0.2 ? 1 : ent(1, 99) } : { desde, hacia };
    });
    casos.push({
      g: { vertices, aristas, dirigido, ponderado },
      origen: vertices[ent(0, n - 1)] ?? 'A',
    });
  }
  return casos;
}

const AZAR = grafosAlAzar(400, 20261214);

// Referencias independientes (no comparten código con los motores).

/** Arcos que se pueden cruzar (en un no dirigido, en los dos sentidos). */
function arcos(g: Grafo, sinDireccion = false): [number, number, number][] {
  return g.aristas.flatMap((a) =>
    g.dirigido && !sinDireccion
      ? [[a.desde, a.hacia, a.peso] as [number, number, number]]
      : [
          [a.desde, a.hacia, a.peso] as [number, number, number],
          [a.hacia, a.desde, a.peso] as [number, number, number],
        ],
  );
}

/** Distancias por relajación repetida (Bellman-Ford); con `unidad`, cada arista cuesta 1. */
function distancias(g: Grafo, s: number, unidad: boolean): (number | null)[] {
  const d: (number | null)[] = g.vertices.map((_, i) => (i === s ? 0 : null));
  const vueltas = g.vertices.length;
  for (let vuelta = 0; vuelta < vueltas; vuelta++) {
    for (const [u, v, w] of arcos(g)) {
      const du = d[u];
      if (du === null || du === undefined) continue;
      const c = du + (unidad ? 1 : w);
      const dv = d[v];
      if (dv === null || dv === undefined || c < dv) d[v] = c;
    }
  }
  return d;
}

/** ¿Tiene ciclo? No dirigido: más aristas que n − componentes. Dirigido: Kahn no termina. */
function tieneCiclo(g: Grafo): boolean {
  const n = g.vertices.length;
  if (!g.dirigido) {
    const p = g.vertices.map((_, i) => i);
    const raiz = (x: number): number => (p[x] === x ? x : raiz(p[x] ?? x));
    let comp = n;
    for (const a of g.aristas) {
      const x = raiz(a.desde);
      const y = raiz(a.hacia);
      if (x !== y) {
        p[x] = y;
        comp--;
      }
    }
    return g.aristas.length > n - comp;
  }
  const entra = g.vertices.map(() => 0);
  for (const a of g.aristas) entra[a.hacia] = (entra[a.hacia] ?? 0) + 1;
  const cola = entra.flatMap((x, i) => (x === 0 ? [i] : []));
  let salen = 0;
  while (cola.length > 0) {
    const u = cola.pop() ?? 0;
    salen++;
    for (const a of g.aristas) {
      if (a.desde !== u) continue;
      entra[a.hacia] = (entra[a.hacia] ?? 0) - 1;
      if (entra[a.hacia] === 0) cola.push(a.hacia);
    }
  }
  return salen < n;
}

/** ¿Bipartito? Por fuerza bruta: alguna de las 2^n maneras de repartir funciona. */
function bipartitoBruto(g: Grafo): boolean {
  const n = g.vertices.length;
  for (let m = 0; m < 1 << n; m++) {
    if (g.aristas.every((a) => ((m >> a.desde) & 1) !== ((m >> a.hacia) & 1))) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------

describe('ejemplos del HTML', () => {
  const todos = [
    ...EJEMPLOS_REPRESENTACION,
    ...EJEMPLOS_RECORRIDOS,
    ...EJEMPLOS_DIJKSTRA,
    ...EJEMPLOS_BIPARTITO,
  ];

  it('todos cumplen los topes del editor y su origen existe', () => {
    for (const e of todos) {
      const g = comprobarGrafo(e.grafo);
      expect(g.vertices).toContain(e.origen);
      expect(g.vertices.length).toBeLessThanOrEqual(TOPES_GRAFO.maxVertices);
      expect(g.aristas.length).toBeLessThanOrEqual(TOPES_GRAFO.maxAristas);
    }
  });

  // [nombre, representación, BFS, orden BFS, DFS, orden DFS, Dijkstra, bipartito]
  const CIFRAS: readonly [string, number, number, string, number, string, number, number][] = [
    ['Ejemplo de clase', 20, 32, 'ABCFDE', 22, 'ABCDEF', 32, 8],
    ['Ejemplo de clase, dirigido', 11, 23, 'ABCFDE', 22, 'ABCDEF', 23, 8],
    ['Dirigido sin pesos', 7, 15, 'ABCD', 14, 'ABCD', 15, 8],
    ['No dirigido sin pesos', 14, 24, 'ABCDE', 17, 'ABCDE', 24, 7],
    ['Dirigido: los cuatro tipos de arista', 8, 16, 'ABCD', 15, 'ABDC', 16, 9],
    ['Árbol (7 vértices)', 14, 28, 'ABCDEFG', 21, 'ABDECFG', 28, 21],
    ['Dos componentes (no conexo)', 10, 14, 'ABC', 16, 'ABCDE', 15, 7],
    ['Ciclo de 5 vértices', 12, 22, 'ABECD', 16, 'ABCDE', 22, 13],
    ['Hay vértices inalcanzables (dirigido)', 6, 10, 'ABC', 16, 'ABCDE', 11, 15],
    ['Ejemplo de 7 vértices', 22, 36, 'ABCDEFG', 25, 'ABCDFEG', 36, 7],
    ['Atajos que mejoran', 12, 20, 'ABCD', 14, 'ABCD', 20, 7],
    ['Ciclo de 4 (sí)', 10, 18, 'ABDC', 13, 'ABCD', 18, 14],
    ['K₃,₃ (sí)', 20, 32, 'AXYZBC', 22, 'AXBYCZ', 32, 26],
  ];

  it.each(CIFRAS)('%s: pasos y órdenes de visita', (nombre, rep, nb, ob, nd, od, nk, np) => {
    const e = todos.find((x) => x.nombre === nombre);
    if (!e) throw new Error(nombre);
    expect(pasosRepresentacion(e.grafo)).toHaveLength(rep);
    const b = pasosBfs(e.grafo, e.origen);
    expect(b).toHaveLength(nb);
    expect(letras(e.grafo, b.at(-1)?.orden ?? [])).toBe(ob);
    const d = pasosDfs(e.grafo, e.origen);
    expect(d).toHaveLength(nd);
    expect(letras(e.grafo, d.at(-1)?.orden ?? [])).toBe(od);
    expect(pasosDijkstra(e.grafo, e.origen)).toHaveLength(nk);
    expect(pasosBipartito(e.grafo)).toHaveLength(np);
  });

  it('BFS del ejemplo de clase: niveles y padres a mano', () => {
    const fin = ultimo(pasosBfs(EJEMPLO_CLASE.grafo, 'A'));
    // A–F: B, C y F a una arista; D (por B) y E (por F) a dos.
    expect(fin.nivel).toEqual([0, 1, 1, 2, 2, 1]);
    expect(fin.padre).toEqual([null, 0, 0, 1, 5, 0]);
  });

  it('DFS: tiempos d/f a mano y los cuatro tipos de arista', () => {
    const clase = ultimo(pasosDfs(EJEMPLO_CLASE.grafo, 'A'));
    expect(clase.d).toEqual([1, 2, 3, 4, 5, 6]);
    expect(clase.f).toEqual([12, 11, 10, 9, 8, 7]);
    // A → B → C → D → E → F en fila; A–C, B–D, A–F y C–F vuelven a la pila.
    expect(Object.values(clase.tipos).filter((t) => t === 'retroceso')).toHaveLength(4);
    expect(clase.mensaje).toContain('el grafo tiene un ciclo');

    const cuatro = ejemplo(EJEMPLOS_RECORRIDOS, 'Dirigido: los cuatro tipos de arista');
    const fin = ultimo(pasosDfs(cuatro.grafo, 'A'));
    // Aristas: A→B, A→C, A→D, B→D, C→B, D→A.
    expect(fin.tipos).toEqual({
      0: 'arbol',
      1: 'arbol',
      2: 'avance',
      3: 'arbol',
      4: 'cruce',
      5: 'retroceso',
    });
    expect(fin.d).toEqual([1, 2, 6, 3]);
    expect(fin.f).toEqual([8, 5, 7, 4]);
  });

  it('el árbol sin ciclos y dos componentes: el DFS empieza un árbol nuevo', () => {
    const arbol = pasosDfs(ejemplo(EJEMPLOS_RECORRIDOS, 'Árbol (7 vértices)').grafo, 'A');
    expect(arbol.at(-1)?.mensaje).toContain('no hay ciclos');
    const dos = ejemplo(EJEMPLOS_RECORRIDOS, 'Dos componentes (no conexo)');
    const d = pasosDfs(dos.grafo, 'A');
    expect(d.filter((p) => p.linea === 'dfs.reinicia')).toHaveLength(1);
    const b = pasosBfs(dos.grafo, 'A');
    expect(b.at(-1)?.mensaje).toContain('No se llega desde A a D, E');
  });
});

describe('Dijkstra contra la solución hecha a mano', () => {
  // Cada celda «d,π»; «*» = se vuelve definitiva en esa fila; «↓» = bajó; «—» = ya era definitiva.
  const A_MANO: readonly [EjemploGrafo, readonly string[], string][] = [
    [
      EJEMPLO_CLASE,
      [
        'inicio 0 ∞ ∞ ∞ ∞ ∞',
        'A 0* 7,A↓ 9,A↓ ∞ ∞ 14,A↓',
        'B — 7,A* 9,A 22,B↓ ∞ 14,A',
        'C — — 9,A* 20,C↓ ∞ 11,C↓',
        'F — — — 20,C 20,F↓ 11,C*',
        'D — — — 20,C* 20,F —',
        'E — — — — 20,F* —',
      ],
      'A: 0 (A); B: 7 (A → B); C: 9 (A → C); D: 20 (A → C → D); E: 20 (A → C → F → E); F: 11 (A → C → F)',
    ],
    [
      EJEMPLO_CLASE_DIRIGIDO,
      [
        'inicio 0 ∞ ∞ ∞ ∞ ∞',
        'A 0* 7,A↓ 9,A↓ ∞ ∞ 14,A↓',
        'B — 7,A* 9,A 22,B↓ ∞ 14,A',
        'C — — 9,A* 20,C↓ ∞ 14,A',
        'F — — — 20,C 23,F↓ 14,A*',
        'D — — — 20,C* 23,F —',
        'E — — — — 23,F* —',
      ],
      'E: 23 (A → F → E); F: 14 (A → F)',
    ],
    [
      ejemplo(EJEMPLOS_DIJKSTRA, 'Hay vértices inalcanzables (dirigido)'),
      ['inicio 0 ∞ ∞ ∞ ∞', 'A 0* 4,A↓ ∞ ∞ ∞', 'B — 4,A* 6,B↓ ∞ ∞', 'C — — 6,B* ∞ ∞'],
      'D: inalcanzable; E: inalcanzable',
    ],
    [
      ejemplo(EJEMPLOS_DIJKSTRA, 'Ejemplo de 7 vértices'),
      [
        'inicio 0 ∞ ∞ ∞ ∞ ∞ ∞',
        'A 0* 2,A↓ 5,A↓ ∞ ∞ ∞ ∞',
        'B — 2,A* 3,B↓ 6,B↓ ∞ ∞ ∞',
        'C — — 3,B* 5,C↓ 9,C↓ ∞ ∞',
        'D — — — 5,C* 9,C 8,D↓ ∞',
        'F — — — — 9,C 8,D* 10,F↓',
        'E — — — — 9,C* — 10,F',
        'G — — — — — — 10,F*',
      ],
      'G: 10 (A → B → C → D → F → G)',
    ],
    [
      ejemplo(EJEMPLOS_DIJKSTRA, 'Atajos que mejoran'),
      [
        'inicio 0 ∞ ∞ ∞',
        'A 0* 4,A↓ 1,A↓ ∞',
        'C — 3,C↓ 1,A* 6,C↓',
        'B — 3,C* — 4,B↓',
        'D — — — 4,B*',
      ],
      'B: 3 (A → C → B); C: 1 (A → C); D: 4 (A → C → B → D)',
    ],
  ];

  it.each(A_MANO.map(([e, filas, res]) => [e.nombre, e, filas, res] as const))(
    '%s: la tabla a mano, fila por fila, y los caminos',
    (_nombre, e, filas, resultado) => {
      const N = comprobarGrafo(e.grafo).vertices;
      const pasos = pasosDijkstra(e.grafo, e.origen);
      const fin = ultimo(pasos);
      expect(fin.tabla.map((f) => filaPapel(N, f))).toEqual(filas);
      expect(fin.mensaje).toContain(resultado);
      // Control del papel: las d que se fijan salen en orden no decreciente.
      const fijadas = pasos
        .filter((p) => p.linea === 'dijkstra.elige')
        .map((p) => p.d[p.elegido ?? 0]);
      expect(fijadas).toEqual([...fijadas].sort((a, b) => (a ?? 0) - (b ?? 0)));
    },
  );

  it('el empate (D y E a 20) se rompe en orden alfabético y lo dice', () => {
    const pasos = pasosDijkstra(EJEMPLO_CLASE.grafo, 'A');
    const d = pasos.find((p) => p.linea === 'dijkstra.elige' && p.elegido === 3);
    expect(d?.mensaje).toContain('Empata con E: gana el primero en orden alfabético');
  });

  it('el empate al relajar (F–E con 8 + 1 = 9) no cambia π: pide «menor»', () => {
    const e = ejemplo(EJEMPLOS_DIJKSTRA, 'Ejemplo de 7 vértices');
    const pasos = pasosDijkstra(e.grafo, 'A');
    const empate = pasos.find((p) => p.mensaje.startsWith('F–E:'));
    expect(empate?.linea).toBe('dijkstra.noMejora');
    expect(empate?.mensaje).toContain('con empate se queda el de antes');
    expect(empate?.pi[4]).toBe(2);
  });

  it('una arista hacia un definitivo usa su propia línea y dice por qué no se toca', () => {
    const pasos = pasosDijkstra(EJEMPLO_CLASE.grafo, 'A');
    const enS = pasos.filter((p) => p.linea === 'dijkstra.yaEnS');
    expect(enS.length).toBeGreaterThan(0);
    for (const p of enS) expect(p.mensaje).toContain('ya es definitivo');
  });

  it('inalcanzables: corta al quedar solo ∞', () => {
    const e = ejemplo(EJEMPLOS_DIJKSTRA, 'Hay vértices inalcanzables (dirigido)');
    const pasos = pasosDijkstra(e.grafo, 'A');
    const corta = pasos.filter((p) => p.linea === 'dijkstra.corta');
    expect(corta).toHaveLength(1);
    expect(corta[0]?.mensaje).toContain('Los que faltan (D, E) tienen d = ∞');
    expect(caminoMinimo(pasos.at(-1)?.pi ?? [], pasos.at(-1)?.d ?? [], 3)).toEqual([]);
  });
});

describe('bipartito', () => {
  it('los que sí, con sus dos grupos', () => {
    const c4 = pasosBipartito(ejemplo(EJEMPLOS_BIPARTITO, 'Ciclo de 4 (sí)').grafo).at(-1);
    expect(c4?.bipartito).toBe(true);
    expect(c4?.grupo).toEqual([0, 1, 0, 1]);
    expect(c4?.mensaje).toContain('grupo 1 = {A, C} y grupo 2 = {B, D}');
    const k33 = pasosBipartito(ejemplo(EJEMPLOS_BIPARTITO, 'K₃,₃ (sí)').grafo).at(-1);
    expect(k33?.mensaje).toContain('grupo 1 = {A, B, C} y grupo 2 = {X, Y, Z}');
  });

  it('los que no: el ciclo impar que choca', () => {
    const c5 = pasosBipartito(ejemplo(EJEMPLOS_BIPARTITO, 'Ciclo de 5 (no)').grafo).at(-1);
    expect(c5?.bipartito).toBe(false);
    expect(c5?.linea).toBe('bipartito.choca');
    expect(c5?.mensaje).toContain('C → B → A → E → D → C: tiene 5 aristas, un número impar');
    const clase = pasosBipartito(EJEMPLO_CLASE.grafo).at(-1);
    // El triángulo A, B, C.
    expect(clase?.conflicto?.ciclo).toEqual([1, 0, 2]);
    expect(clase?.mensaje).toContain('tiene 3 aristas');
  });

  it('un dirigido se mira sin flechas, y lo dice', () => {
    const g: EntradaGrafo = {
      vertices: ['A', 'B', 'C'],
      aristas: [
        { desde: 'A', hacia: 'B' },
        { desde: 'C', hacia: 'B' },
        { desde: 'C', hacia: 'A' },
      ],
      dirigido: true,
      ponderado: false,
    };
    const pasos = pasosBipartito(g);
    expect(pasos[0]?.mensaje).toContain('Las flechas no importan');
    expect(pasos.at(-1)?.bipartito).toBe(false);
  });

  it('dirigido con A→B y B→A: el mismo par se mira por las dos aristas', () => {
    const g: EntradaGrafo = {
      vertices: ['A', 'B'],
      aristas: [
        { desde: 'A', hacia: 'B' },
        { desde: 'B', hacia: 'A' },
      ],
      dirigido: true,
      ponderado: false,
    };
    const pasos = pasosBipartito(g);
    expect(ultimo(pasos).bipartito).toBe(true);
    expect(pasos.filter((p) => p.linea === 'bipartito.colorea')).toHaveLength(1);
    expect(pasos.filter((p) => p.linea === 'bipartito.distinto')).toHaveLength(3);
  });

  it('vértices sueltos: otra componente, y sin aristas el grupo 2 queda vacío', () => {
    const g: EntradaGrafo = {
      vertices: ['A', 'B'],
      aristas: [],
      dirigido: false,
      ponderado: false,
    };
    const pasos = pasosBipartito(g);
    expect(pasos.find((p) => p.variables['u'] === 'B')?.mensaje).toContain('B no tiene grupo');
    expect(pasos.at(-1)?.mensaje).toContain('(vacío: no hay aristas)');
  });
});

describe('representación', () => {
  it('ejemplo de clase: matriz simétrica, 0 = sin arista, listas en orden alfabético', () => {
    const r = representar(EJEMPLO_CLASE.grafo);
    expect(r.matriz).toEqual([
      [0, 7, 9, 0, 0, 14],
      [7, 0, 10, 15, 0, 0],
      [9, 10, 0, 11, 0, 2],
      [0, 15, 11, 0, 6, 0],
      [0, 0, 0, 6, 0, 9],
      [14, 0, 2, 0, 9, 0],
    ]);
    expect(r.listas[2]?.map((v) => [v.vertice, v.peso])).toEqual([
      [0, 9],
      [1, 10],
      [3, 11],
      [5, 2],
    ]);
  });

  it('dirigido: solo de ida; sin pesos: 1', () => {
    const r = representar(ejemplo(EJEMPLOS_REPRESENTACION, 'Dirigido sin pesos').grafo);
    expect(r.matriz).toEqual([
      [0, 1, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
      [1, 0, 0, 0],
    ]);
    expect(r.listas[3]?.map((v) => v.vertice)).toEqual([0]);
  });

  it('el resumen cuenta las celdas llenas y en 0 (también en un grafo denso)', () => {
    const V = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const aristas: EntradaArista[] = [];
    for (let i = 0; i < 8 && aristas.length < 20; i++)
      for (let j = i + 1; j < 8 && aristas.length < 20; j++)
        aristas.push({ desde: V[i] ?? 'A', hacia: V[j] ?? 'A' });
    const denso = ultimo(
      pasosRepresentacion({ vertices: V, aristas, dirigido: false, ponderado: false }),
    );
    expect(denso.mensaje).toContain('aquí 40 celdas con peso y 24 en 0');
    expect(ultimo(pasosRepresentacion(EJEMPLO_CLASE.grafo)).mensaje).toContain(
      'aquí 18 celdas con peso y 18 en 0',
    );
  });

  it('una arista no dirigida se escribe en dos pasos (ida y vuelta) y dice por qué', () => {
    const pasos = pasosRepresentacion(EJEMPLO_CLASE.grafo);
    const [ida, vuelta] = [pasos[1], pasos[2]];
    expect(ida?.linea).toBe('agregarArista.ida');
    expect(ida?.celdas).toEqual([[0, 1]]);
    expect(ida?.matriz[1]?.[0]).toBe(0);
    expect(ida?.listas[1]).toEqual([]);
    expect(vuelta?.linea).toBe('agregarArista.vuelta');
    expect(vuelta?.matriz[1]?.[0]).toBe(7);
    expect(vuelta?.mensaje).toContain('la matriz queda simétrica');
    const dir = pasosRepresentacion(EJEMPLO_CLASE_DIRIGIDO.grafo);
    expect(dir[1]?.mensaje).toContain('Es dirigido: la flecha solo va de A a B');
    expect(dir.at(-1)?.mensaje).toContain('9 nodos (uno por flecha)');
    expect(pasos.at(-1)?.mensaje).toContain('18 nodos (dos por arista');
  });
});

describe('invariantes con grafos al azar', () => {
  it('representación: cada paso escribe solo sus celdas y termina igual que la foto', () => {
    for (const { g } of AZAR) {
      const G = comprobarGrafo(g);
      const pasos = pasosRepresentacion(g);
      for (let i = 1; i < pasos.length; i++) {
        const antes = pasos[i - 1];
        const ahora = pasos[i];
        if (!antes || !ahora) continue;
        const cambiadas: string[] = [];
        ahora.matriz.forEach((f, u) => {
          f.forEach((x, v) => {
            if (x !== antes.matriz[u]?.[v]) cambiadas.push(`${String(u)},${String(v)}`);
          });
        });
        expect(cambiadas).toEqual(ahora.celdas.map(([u, v]) => `${String(u)},${String(v)}`));
      }
      const r = representar(g);
      const fin = pasos.at(-1);
      expect(fin?.matriz).toEqual(r.matriz);
      const llenas = r.matriz.flat().filter((x) => x !== 0).length;
      const nodos = r.listas.flat().length;
      expect(llenas).toBe(G.dirigido ? G.aristas.length : 2 * G.aristas.length);
      expect(nodos).toBe(llenas);
      if (!G.dirigido)
        r.matriz.forEach((f, u) => {
          f.forEach((x, v) => {
            expect(r.matriz[v]?.[u]).toBe(x);
          });
        });
      for (const l of r.listas) {
        expect(l.map((x) => x.vertice)).toEqual([...l.map((x) => x.vertice)].sort((a, b) => a - b));
      }
    }
  });

  it('BFS: cada vértice entra una vez; nivel = menor número de aristas; la cola, por niveles', () => {
    for (const { g, origen } of AZAR) {
      const G = comprobarGrafo(g);
      const s = G.vertices.indexOf(origen);
      const pasos = pasosBfs(g, origen);
      const entradas = pasos.flatMap((p) => (p.entra === null ? [] : [p.entra]));
      expect(new Set(entradas).size).toBe(entradas.length);
      const ref = distancias(G, s, true);
      const fin = ultimo(pasos);
      expect(fin.nivel).toEqual(ref);
      expect(new Set(fin.orden)).toEqual(new Set(ref.flatMap((x, i) => (x === null ? [] : [i]))));
      for (const p of pasos) {
        const niveles = p.cola.map((v) => p.nivel[v] ?? -1);
        for (let i = 1; i < niveles.length; i++) {
          expect(niveles[i]).toBeGreaterThanOrEqual(niveles[i - 1] ?? 0);
        }
        if (niveles.length > 0)
          expect((niveles.at(-1) ?? 0) - (niveles[0] ?? 0)).toBeLessThanOrEqual(1);
      }
      fin.padre.forEach((p, v) => {
        if (p !== null) expect(fin.nivel[v]).toBe((fin.nivel[p] ?? 0) + 1);
      });
    }
  });

  it('DFS: la pila son los grises; d < f anidados; retroceso si y solo si hay ciclo', () => {
    for (const { g, origen } of AZAR) {
      const G = comprobarGrafo(g);
      const pasos = pasosDfs(g, origen);
      for (const p of pasos) {
        const grises = Object.entries(p.vertices)
          .filter(([, e]) => e !== 'terminado')
          .map(([k]) => Number(k))
          .filter((v) => p.d[v] !== null && p.f[v] === null);
        expect([...p.pila].sort((a, b) => a - b)).toEqual(grises.sort((a, b) => a - b));
        // La pila, en orden de descubrimiento.
        for (let i = 1; i < p.pila.length; i++) {
          expect(p.d[p.pila[i] ?? 0] ?? 0).toBeGreaterThan(p.d[p.pila[i - 1] ?? 0] ?? 0);
        }
      }
      const fin = ultimo(pasos);
      expect(new Set(fin.orden).size).toBe(G.vertices.length);
      const n = G.vertices.length;
      for (let u = 0; u < n; u++) {
        const du = fin.d[u] ?? 0;
        const fu = fin.f[u] ?? 0;
        expect(du).toBeLessThan(fu);
        for (let v = 0; v < n; v++) {
          const dv = fin.d[v] ?? 0;
          const fv = fin.f[v] ?? 0;
          // Paréntesis: o están anidados o no se tocan.
          const anidados = (du < dv && fv < fu) || (dv < du && fu < fv);
          const aparte = fu < dv || fv < du;
          if (u !== v) expect(anidados || aparte).toBe(true);
        }
      }
      expect(Object.values(fin.tipos).includes('retroceso')).toBe(tieneCiclo(G));
      if (!G.dirigido) {
        expect(Object.values(fin.tipos).every((t) => t === 'arbol' || t === 'retroceso')).toBe(
          true,
        );
      }
    }
  });

  it('Dijkstra: d final = referencia; d nunca sube; S no se pierde; π cierra cada d', () => {
    for (const { g, origen } of AZAR) {
      const G = comprobarGrafo(g);
      const s = G.vertices.indexOf(origen);
      const pasos = pasosDijkstra(g, origen);
      const fin = ultimo(pasos);
      expect(fin.d).toEqual(distancias(G, s, false));
      for (let i = 1; i < pasos.length; i++) {
        const a = pasos[i - 1];
        const b = pasos[i];
        if (!a || !b) continue;
        b.d.forEach((x, v) => {
          const y = a.d[v] ?? null;
          if (y !== null) expect(x).not.toBeNull();
          if (y !== null && x !== null) expect(x).toBeLessThanOrEqual(y);
        });
        a.definitivo.forEach((x, v) => {
          if (x) expect(b.definitivo[v]).toBe(true);
        });
      }
      fin.pi.forEach((p, v) => {
        if (p === null) return;
        const w = Math.min(
          ...G.aristas
            .filter(
              (a) =>
                (a.desde === p && a.hacia === v) || (!G.dirigido && a.desde === v && a.hacia === p),
            )
            .map((a) => a.peso),
        );
        expect(fin.d[v]).toBe((fin.d[p] ?? 0) + w);
        expect(caminoMinimo(fin.pi, fin.d, v)[0]).toBe(s);
      });
      const alcanzados = fin.d.filter((x) => x !== null).length;
      expect(fin.tabla).toHaveLength(alcanzados + 1);
      expect(Object.values(fin.aristas).filter((e) => e === 'arbol')).toHaveLength(alcanzados - 1);
    }
  });

  it('bipartito: coincide con la fuerza bruta; sí = toda arista une grupos; no = ciclo impar real', () => {
    for (const { g } of AZAR) {
      const G = comprobarGrafo(g);
      const fin = ultimo(pasosBipartito(g));
      expect(fin.bipartito).toBe(bipartitoBruto(G));
      if (fin.bipartito) {
        for (const a of G.aristas) expect(fin.grupo[a.desde]).not.toBe(fin.grupo[a.hacia]);
        continue;
      }
      const c = fin.conflicto;
      if (!c) throw new Error('sin conflicto');
      expect(c.ciclo.length % 2).toBe(1);
      expect(new Set(c.ciclo).size).toBe(c.ciclo.length);
      expect(c.aristasCiclo).toHaveLength(c.ciclo.length);
      const unidos = (x: number, y: number, k: number) => {
        const a = G.aristas[k];
        return !!a && ((a.desde === x && a.hacia === y) || (a.desde === y && a.hacia === x));
      };
      const cerrado = [...c.ciclo, c.ciclo[0] ?? 0];
      for (let i = 0; i < c.ciclo.length; i++) {
        const x = cerrado[i] ?? 0;
        const y = cerrado[i + 1] ?? 0;
        expect(c.aristasCiclo.some((k) => unidos(x, y, k))).toBe(true);
      }
      const [u, v] = [c.ciclo[0] ?? 0, c.ciclo.at(-1) ?? 0];
      expect(fin.grupo[u]).toBe(fin.grupo[v]);
    }
  });

  it('DFS: el tipo de cada arista coincide con sus tiempos d/f', () => {
    for (const { g, origen } of AZAR) {
      const G = comprobarGrafo(g);
      const fin = ultimo(pasosDfs(g, origen));
      G.aristas.forEach((a, k) => {
        const t = fin.tipos[k];
        expect(t).toBeDefined();
        // En un no dirigido la arista se mira desde el extremo que se descubrió primero.
        const [u, v] =
          G.dirigido || (fin.d[a.desde] ?? 0) < (fin.d[a.hacia] ?? 0)
            ? [a.desde, a.hacia]
            : [a.hacia, a.desde];
        const [du, fu, dv, fv] = [fin.d[u] ?? 0, fin.f[u] ?? 0, fin.d[v] ?? 0, fin.f[v] ?? 0];
        if (!G.dirigido && t === 'retroceso') {
          // u (el antepasado, descubierto antes) contiene a v en sus tiempos.
          expect(du < dv && fv < fu).toBe(true);
          return;
        }
        if (t === 'arbol') expect(fin.padre[v]).toBe(u);
        else if (t === 'retroceso') expect(dv <= du && fu <= fv).toBe(true);
        else if (t === 'avance') expect(du < dv && fv < fu && fin.padre[v] !== u).toBe(true);
        else expect(fv < du).toBe(true);
      });
    }
  });

  it('las cifras que dice cada mensaje son las del paso', () => {
    for (const { g, origen } of AZAR) {
      const N = comprobarGrafo(g).vertices;
      const idx = (p: { variables: Readonly<Record<string, number | string>> }, k: string) =>
        N.indexOf(String(p.variables[k]));
      for (const p of pasosBfs(g, origen)) {
        if (p.linea !== 'bfs.encolaVecino') continue;
        const v = idx(p, 'v');
        const nu = p.nivel[v] ?? -1;
        expect(nu).toBe((p.nivel[idx(p, 'u')] ?? 0) + 1);
        expect(p.mensaje).toContain(`+ 1 = ${String(nu)}`);
      }
      for (const p of pasosDfs(g, origen)) {
        const u = idx(p, 'u');
        if (p.linea === 'dfsVisitar.descubre') {
          expect(p.mensaje).toContain(`d[${N[u] ?? ''}] = ${String(p.d[u])}`);
        }
        if (p.linea === 'dfsVisitar.termina') {
          expect(p.mensaje).toContain(`f[${N[u] ?? ''}] = ${String(p.f[u])}`);
        }
      }
      for (const p of pasosDijkstra(g, origen)) {
        if (p.linea !== 'dijkstra.relaja' && p.linea !== 'dijkstra.noMejora') continue;
        const du = Number(p.variables[`d[${String(p.variables['u'])}]`]);
        const w = Number(p.variables['w']);
        expect(p.mensaje).toContain(`${String(du)} + ${String(w)} = ${String(du + w)}`);
        if (p.linea === 'dijkstra.relaja') expect(p.d[idx(p, 'v')]).toBe(du + w);
        else expect(p.d[idx(p, 'v')]).toBeLessThanOrEqual(du + w);
      }
      const fin = ultimo(pasosBipartito(g));
      if (fin.conflicto) {
        expect(fin.mensaje).toContain(`tiene ${String(fin.conflicto.aristasCiclo.length)} aristas`);
      }
    }
  });

  it('cada paso: mensaje de texto plano, línea de su tabla, todas las líneas se usan, y < tope', () => {
    const tablas = {
      rep: nombresLinea(LINEAS_REPRESENTACION),
      rec: nombresLinea(LINEAS_RECORRIDOS),
      dij: nombresLinea(LINEAS_DIJKSTRA),
      bip: nombresLinea(LINEAS_BIPARTITO),
    };
    const usadas = { rep: new Set(), rec: new Set(), dij: new Set(), bip: new Set() };
    let mayor = 0;
    const casos = [
      ...AZAR,
      ...[...EJEMPLOS_RECORRIDOS, ...EJEMPLOS_DIJKSTRA, ...EJEMPLOS_BIPARTITO].map((e) => ({
        g: e.grafo,
        origen: e.origen,
      })),
    ];
    for (const { g, origen } of casos) {
      const grupos = [
        ['rep', pasosRepresentacion(g)],
        ['rec', [...pasosBfs(g, origen), ...pasosDfs(g, origen)]],
        ['dij', pasosDijkstra(g, origen)],
        ['bip', pasosBipartito(g)],
      ] as const;
      for (const [clave, pasos] of grupos) {
        mayor = Math.max(mayor, pasos.length);
        for (const p of pasos) {
          expect(p.mensaje.length).toBeGreaterThan(20);
          expect(p.mensaje).not.toMatch(SIN_HTML);
          if (p.linea !== null) {
            expect(tablas[clave].has(p.linea)).toBe(true);
            usadas[clave].add(p.linea);
          }
        }
      }
    }
    for (const k of ['rep', 'rec', 'dij', 'bip'] as const) expect(usadas[k]).toEqual(tablas[k]);
    expect(mayor).toBeLessThan(MAX_PASOS_GRAFO / 3);
  });
});

describe('el porqué en los mensajes', () => {
  it('BFS: se marca al encolar y un visto no vuelve a la cola', () => {
    const pasos = pasosBfs(EJEMPLO_CLASE.grafo, 'A');
    expect(pasos[0]?.mensaje).toContain('Se marca al encolar y no al sacar');
    const visto = pasos.find((p) => p.linea === 'bfs.yaVisto');
    expect(visto?.mensaje).toContain('no se encola otra vez: saldría dos veces');
  });

  it('DFS: blanco baja, gris cierra un ciclo, negro no se vuelve a entrar', () => {
    const pasos = pasosDfs(
      ejemplo(EJEMPLOS_RECORRIDOS, 'Dirigido: los cuatro tipos de arista').grafo,
      'A',
    );
    const textos = pasos.map((p) => p.mensaje).join('\n');
    expect(textos).toContain('es blanco (nunca descubierto)');
    expect(textos).toContain('es gris, sigue en la pila');
    expect(textos).toContain('cierra un ciclo');
    expect(textos).toContain('es negro, ya terminó');
    expect(textos).toContain('arista de avance');
    expect(textos).toContain('arista de cruce');
  });

  it('la arista por la que se llegó se dice, no solo se descarta', () => {
    const bfs = pasosBfs(EJEMPLO_CLASE.grafo, 'A');
    expect(bfs.find((p) => p.mensaje.startsWith('B–A: es la arista'))?.mensaje).toContain(
      'es la arista por la que B entró a la cola (A es su padre',
    );
    const dij = pasosDijkstra(EJEMPLO_CLASE.grafo, 'A');
    expect(dij.some((p) => p.mensaje.includes('(es la arista por la que se llegó a B)'))).toBe(
      true,
    );
    const bip = pasosBipartito(ejemplo(EJEMPLOS_BIPARTITO, 'Ciclo de 4 (sí)').grafo);
    expect(
      bip.some((p) => p.mensaje.includes('(es la arista por la que B recibió su grupo)')),
    ).toBe(true);
  });

  it('Dijkstra elige solo entre los de d finita y lo dice', () => {
    const primero = pasosDijkstra(EJEMPLO_CLASE.grafo, 'A').find(
      (p) => p.linea === 'dijkstra.elige',
    );
    expect(primero?.mensaje).toContain('entre los no definitivos con d finita {A = 0}');
    expect(primero?.mensaje).toContain('los que siguen en ∞ no cuentan');
  });

  it('Dijkstra: por qué la elegida es definitiva y por qué se relaja', () => {
    const pasos = pasosDijkstra(EJEMPLO_CLASE.grafo, 'A');
    expect(pasos.find((p) => p.linea === 'dijkstra.elige')?.mensaje).toContain(
      'los pesos (de 1 en adelante) solo suman',
    );
    const relaja = pasos.find((p) => p.mensaje.startsWith('Relajo C–F'));
    expect(relaja?.mensaje).toContain('9 + 2 = 11, menor que d[F] = 14');
    expect(relaja?.mensaje).toContain('π[F] = C');
  });
});

describe('entradas que el motor no admite', () => {
  const base: EntradaGrafo = {
    vertices: ['A', 'B', 'C'],
    aristas: [{ desde: 'A', hacia: 'B', peso: 5 }],
    dirigido: false,
    ponderado: true,
  };
  const con = (cambio: Record<string, unknown>): unknown => ({ ...base, ...cambio });
  const arista = (a: Record<string, unknown>): unknown => con({ aristas: [a] });
  const LETRAS = 'ABCDEFGHIJ'.split('');

  it.each([
    ['sin vértices', con({ vertices: [] })],
    ['nueve vértices', con({ vertices: LETRAS.slice(0, 9) })],
    ['minúscula', con({ vertices: ['a', 'B'] })],
    ['cuatro letras', con({ vertices: ['ABCD'] })],
    ['vacía', con({ vertices: [''] })],
    ['con tilde', con({ vertices: ['Á'] })],
    ['con espacio', con({ vertices: ['A '] })],
    ['cifra', con({ vertices: ['1'] })],
    ['HTML', con({ vertices: ['<b>'] })],
    ['no texto', con({ vertices: [65] })],
    ['repetido', con({ vertices: ['A', 'A'] })],
    ['lazo', arista({ desde: 'A', hacia: 'A', peso: 1 })],
    ['vértice que no existe', arista({ desde: 'A', hacia: 'Z', peso: 1 })],
    ['extremo no texto', arista({ desde: 0, hacia: 'B', peso: 1 })],
    ['peso 0', arista({ desde: 'A', hacia: 'B', peso: 0 })],
    ['peso 100', arista({ desde: 'A', hacia: 'B', peso: 100 })],
    ['peso negativo', arista({ desde: 'A', hacia: 'B', peso: -2 })],
    ['peso decimal', arista({ desde: 'A', hacia: 'B', peso: 1.5 })],
    ['peso texto', arista({ desde: 'A', hacia: 'B', peso: '7' })],
    ['peso NaN', arista({ desde: 'A', hacia: 'B', peso: NaN })],
    ['peso infinito', arista({ desde: 'A', hacia: 'B', peso: Infinity })],
    ['sin peso con pesos', arista({ desde: 'A', hacia: 'B' })],
    ['peso sin pesos', con({ ponderado: false })],
    [
      'repetida al revés (no dirigido)',
      con({
        aristas: [
          { desde: 'A', hacia: 'B', peso: 1 },
          { desde: 'B', hacia: 'A', peso: 2 },
        ],
      }),
    ],
    [
      '21 aristas',
      con({
        vertices: LETRAS.slice(0, 8),
        aristas: Array(21).fill({ desde: 'A', hacia: 'B', peso: 1 }),
      }),
    ],
    ['dirigido no booleano', con({ dirigido: 'true' })],
    ['ponderado ausente', { vertices: ['A'], aristas: [], dirigido: false }],
    ['aristas no lista', con({ aristas: { 0: { desde: 'A', hacia: 'B', peso: 1 }, length: 1 } })],
    ['vértices no lista', con({ vertices: 'ABC' })],
    ['arista no objeto', con({ aristas: [['A', 'B', 1]] })],
    ['grafo nulo', null],
    ['grafo lista', []],
    [
      'grafo de una clase',
      new (class {
        vertices = ['A'];
        aristas = [];
        dirigido = false;
        ponderado = false;
      })(),
    ],
    ['lista enorme de vértices', con({ vertices: new Array(1e9) })],
    ['lista enorme de aristas', con({ aristas: new Array(1e9) })],
    ['hueco en la lista', con({ vertices: ['A', , 'C'] })],
  ])('%s', (_caso, entrada) => {
    expect(() => pasosBfs(entrada, 'A')).toThrow(ErrorGrafo);
    expect(() => pasosDfs(entrada, 'A')).toThrow(ErrorGrafo);
    expect(() => pasosDijkstra(entrada, 'A')).toThrow(ErrorGrafo);
    expect(() => pasosBipartito(entrada)).toThrow(ErrorGrafo);
    expect(() => pasosRepresentacion(entrada)).toThrow(ErrorGrafo);
    expect(() => representar(entrada)).toThrow(ErrorGrafo);
  });

  it('una posición con getter no se ejecuta; un peso heredado o con getter sin pesos se rechaza', () => {
    let leido = false;
    const vertices = ['A', 'B'];
    Object.defineProperty(vertices, 1, {
      enumerable: true,
      get: () => {
        leido = true;
        return 'B';
      },
    });
    expect(() => representar(con({ vertices, aristas: [] }))).toThrow(ErrorGrafo);
    expect(leido).toBe(false);
    const heredado: unknown = Object.assign(Object.create({ peso: 3 }) as object, {
      desde: 'A',
      hacia: 'B',
    });
    expect(() => representar(con({ ponderado: false, aristas: [heredado] }))).toThrow(ErrorGrafo);
    const conGetter = { desde: 'A', hacia: 'B' };
    Object.defineProperty(conGetter, 'peso', { enumerable: true, get: () => 3 });
    expect(() => representar(con({ ponderado: false, aristas: [conGetter] }))).toThrow(ErrorGrafo);
  });

  it('en un dirigido, A→B y B→A son dos aristas distintas', () => {
    const g = con({
      dirigido: true,
      aristas: [
        { desde: 'A', hacia: 'B', peso: 1 },
        { desde: 'B', hacia: 'A', peso: 2 },
      ],
    });
    expect(representar(g).matriz[1]?.[0]).toBe(2);
    expect(() =>
      representar(
        con({
          dirigido: true,
          aristas: [
            { desde: 'A', hacia: 'B', peso: 1 },
            { desde: 'A', hacia: 'B', peso: 2 },
          ],
        }),
      ),
    ).toThrow(ErrorGrafo);
  });

  it('origen que no es un vértice', () => {
    for (const o of ['Z', 'a', 0, null, undefined, { toString: () => 'A' }]) {
      expect(() => pasosBfs(base, o)).toThrow(ErrorGrafo);
      expect(() => pasosDfs(base, o)).toThrow(ErrorGrafo);
      expect(() => pasosDijkstra(base, o)).toThrow(ErrorGrafo);
    }
  });

  it('solo propiedades propias de datos: ni heredadas, ni getters, ni __proto__ de JSON', () => {
    const heredado: unknown = Object.assign(Object.create({ dirigido: false }) as object, {
      vertices: ['A'],
      aristas: [],
      ponderado: false,
    });
    expect(() => representar(heredado)).toThrow(ErrorGrafo);
    let leido = false;
    const getter = { ...base };
    Object.defineProperty(getter, 'dirigido', {
      enumerable: true,
      get: () => {
        leido = true;
        return false;
      },
    });
    expect(() => representar(getter)).toThrow(ErrorGrafo);
    expect(leido).toBe(false);
    const json: unknown = JSON.parse(
      '{"vertices":["A"],"aristas":[],"ponderado":false,"__proto__":{"dirigido":false}}',
    );
    expect(() => representar(json)).toThrow(ErrorGrafo);
    const arista: unknown = Object.create({ desde: 'A', hacia: 'B', peso: 1 });
    expect(() => representar(con({ aristas: [arista] }))).toThrow(ErrorGrafo);
  });

  it('un arreglo con iterador propio infinito no cuelga el motor', () => {
    const vertices = ['A', 'B'];
    Object.defineProperty(vertices, Symbol.iterator, {
      value: function* infinito() {
        for (;;) yield 'A';
      },
    });
    expect(representar(con({ vertices, aristas: [] })).matriz).toHaveLength(2);
  });

  it('los topes justos sí: 1 vértice; 8 vértices con 20 aristas de peso 1 y 99', () => {
    const uno = pasosDijkstra(
      { vertices: ['A'], aristas: [], dirigido: false, ponderado: true },
      'A',
    );
    expect(uno.at(-1)?.d).toEqual([0]);
    const V = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const aristas: EntradaArista[] = [];
    for (let i = 0; i < 8 && aristas.length < 20; i++)
      for (let j = i + 1; j < 8 && aristas.length < 20; j++)
        aristas.push({ desde: V[i] ?? 'A', hacia: V[j] ?? 'A', peso: (i + j) % 2 ? 99 : 1 });
    const g = { vertices: V, aristas, dirigido: false, ponderado: true };
    expect(comprobarGrafo(g).aristas).toHaveLength(20);
    for (const p of [
      pasosBfs(g, 'H'),
      pasosDfs(g, 'H'),
      pasosDijkstra(g, 'H'),
      pasosBipartito(g),
    ]) {
      expect(p.length).toBeLessThan(MAX_PASOS_GRAFO);
    }
    expect(
      comprobarGrafo({
        vertices: ['ZZZ', 'AB', 'B'],
        aristas: [],
        dirigido: true,
        ponderado: false,
      }).vertices,
    ).toEqual(['AB', 'B', 'ZZZ']);
  });
});

describe('aliasing', () => {
  /** Cambia en profundidad todo lo que hay en x: cada arreglo, objeto y valor. */
  function mutar(x: unknown): void {
    if (Array.isArray(x)) {
      const l: unknown[] = x;
      l.forEach((y, k) => {
        if (y !== null && typeof y === 'object') mutar(y);
        else l[k] = -7;
      });
      l.push(-7);
      return;
    }
    if (x !== null && typeof x === 'object') {
      const o = x as Record<string, unknown>;
      for (const k of Object.keys(o)) {
        const v = o[k];
        if (v !== null && typeof v === 'object') mutar(v);
        else o[k] = -7;
      }
      o['mutado'] = true;
    }
  }

  const MOTORES: readonly [string, (g: EntradaGrafo, o: string) => readonly unknown[]][] = [
    ['representación', (g) => pasosRepresentacion(g)],
    ['BFS', pasosBfs],
    ['DFS', pasosDfs],
    ['Dijkstra', pasosDijkstra],
    ['bipartito', (g) => pasosBipartito(g)],
  ];
  const GRAFOS = [
    { g: EJEMPLO_CLASE.grafo, origen: 'A' },
    { g: EJEMPLO_CLASE_DIRIGIDO.grafo, origen: 'A' },
    { g: ejemplo(EJEMPLOS_DIJKSTRA, 'Hay vértices inalcanzables (dirigido)').grafo, origen: 'A' },
    { g: ejemplo(EJEMPLOS_BIPARTITO, 'K₃,₃ (sí)').grafo, origen: 'A' },
    ...AZAR.slice(0, 12),
  ];

  it.each(MOTORES)('%s: mutar en profundidad un paso no cambia ningún otro', (_m, motor) => {
    for (const { g, origen } of GRAFOS) {
      const original = motor(g, origen).map((p) => JSON.stringify(p));
      for (let i = 0; i < original.length; i++) {
        const pasos = motor(g, origen);
        mutar(pasos[i]);
        pasos.forEach((p, j) => {
          if (j !== i) expect(JSON.stringify(p)).toBe(original[j]);
        });
      }
    }
  });

  it('los ejemplos están congelados en profundidad', () => {
    const todos = [
      ...EJEMPLOS_REPRESENTACION,
      ...EJEMPLOS_RECORRIDOS,
      ...EJEMPLOS_DIJKSTRA,
      ...EJEMPLOS_BIPARTITO,
    ];
    for (const lista of [EJEMPLOS_REPRESENTACION, EJEMPLOS_RECORRIDOS, EJEMPLOS_DIJKSTRA]) {
      expect(Object.isFrozen(lista)).toBe(true);
    }
    for (const e of todos) {
      expect(Object.isFrozen(e)).toBe(true);
      expect(Object.isFrozen(e.grafo)).toBe(true);
      expect(Object.isFrozen(e.grafo.vertices)).toBe(true);
      expect(Object.isFrozen(e.grafo.aristas)).toBe(true);
      for (const a of e.grafo.aristas) expect(Object.isFrozen(a)).toBe(true);
    }
  });

  it('la entrada no se toca ni se retiene', () => {
    const g = {
      vertices: ['C', 'A', 'B'],
      aristas: [{ desde: 'C', hacia: 'A', peso: 3 }],
      dirigido: false,
      ponderado: true,
    };
    const antes = JSON.stringify(g);
    const pasos = pasosDijkstra(g, 'A');
    const r = representar(g);
    expect(JSON.stringify(g)).toBe(antes);
    g.vertices.push('D');
    g.aristas[0] = { desde: 'A', hacia: 'B', peso: 9 };
    expect(pasos.at(-1)?.d).toEqual([0, null, 3]);
    expect(r.matriz).toEqual([
      [0, 0, 3],
      [0, 0, 0],
      [3, 0, 0],
    ]);
    // Una entrada congelada sirve igual (el motor no escribe en ella).
    const congelado = Object.freeze({
      ...g,
      vertices: Object.freeze(['A', 'B']),
      aristas: Object.freeze([Object.freeze({ desde: 'A', hacia: 'B', peso: 1 })]),
    });
    expect(pasosBfs(congelado, 'A').at(-1)?.orden).toEqual([0, 1]);
  });
});
