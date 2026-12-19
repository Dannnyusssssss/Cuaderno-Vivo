// Vista de los bloques de grafos de la 2.5 (Hito 7; DESIGN.md §5, filas
// «Grafo», «Representación de un grafo», «Recorridos (BFS y DFS)», «Dijkstra»
// y «Tu grafo»): a partir de los pasos de los motores (C0), arma la escena de
// cada paso como datos (src/lib/html-datos.ts y svg-datos.ts) para que el build
// y la isla pinten exactamente lo mismo.
//
// - El dibujo: posiciones fijas (las de cada ejemplo; en círculo si el grafo
//   tiene un vértice que el ejemplo no colocó), sin arrastrar. Los pesos se
//   colocan una vez por corrida: primero a lo largo de la arista y, si pisan un
//   vértice, otro peso o la insignia de un vértice, apartados a un lado.
// - Al lado (debajo en celular): la matriz, la cola o la pila, la tabla de
//   estado de Dijkstra o los grupos del bipartito; a todo el ancho, la lista de
//   adyacencia o la tabla a mano de Dijkstra.
//
// Lógica pura: sin DOM, sin azar, sin reloj.

import { pasosBipartito, type PasoBipartito } from '../engines/bipartito.ts';
import { pasosDijkstra, type MarcaCelda, type PasoDijkstra } from '../engines/dijkstra.ts';
import {
  EJEMPLOS_BIPARTITO,
  EJEMPLOS_DIJKSTRA,
  EJEMPLOS_RECORRIDOS,
  EJEMPLOS_REPRESENTACION,
  comprobarGrafo,
  type EjemploGrafo,
  type EstadoArista,
  type EstadoVertice,
  type Grafo,
  type Variables,
} from '../engines/grafo-comun.ts';
import { pasosBfs, pasosDfs, type PasoBfs, type PasoDfs } from '../engines/recorridos-grafo.ts';
import { pasosRepresentacion, type PasoRepresentacion } from '../engines/representacion-grafo.ts';
import { html, type ElementoHtml, type HijoHtml } from './html-datos.ts';
import { TIPOS_GRAFO, type TipoGrafo } from './nombres-grafo.ts';
import { num, svg, type ElementoSvg } from './svg-datos.ts';

export { TIPOS_GRAFO, type TipoGrafo };

/** La etiqueta de la cabecera de cada bloque («Experimenta · …»). */
export const ETIQUETA_GRAFO: Readonly<Record<TipoGrafo, string>> = {
  representacion: 'Representación de un grafo',
  bfs: 'Recorridos',
  dfs: 'Recorridos',
  dijkstra: 'Dijkstra',
  bipartito: 'Grafo bipartito',
};

/** Los bloques que piden «Origen» (la representación y el bipartito no lo usan). */
export const CON_ORIGEN: Readonly<Record<TipoGrafo, boolean>> = {
  representacion: false,
  bfs: true,
  dfs: true,
  dijkstra: true,
  bipartito: false,
};

export const EJEMPLOS_GRAFO: Readonly<Record<TipoGrafo, readonly EjemploGrafo[]>> = {
  representacion: EJEMPLOS_REPRESENTACION,
  bfs: EJEMPLOS_RECORRIDOS,
  dfs: EJEMPLOS_RECORRIDOS,
  dijkstra: EJEMPLOS_DIJKSTRA,
  bipartito: EJEMPLOS_BIPARTITO,
};

// ---------------------------------------------------------------------------
// Posiciones fijas

/** Posición de cada vértice por su nombre, en fracciones del área de dibujo (0 a 1). */
export type Posiciones = Readonly<Record<string, readonly [number, number]>>;

/** El grafo de clase del HTML «Grafos a lápiz y papel» (POS6). */
const POS6: Posiciones = {
  A: [0.05, 0.52],
  B: [0.3, 0.08],
  C: [0.4, 0.55],
  D: [0.7, 0.15],
  E: [0.92, 0.66],
  F: [0.3, 0.94],
};

/**
 * Las posiciones de cada ejemplo, por su nombre: las del HTML cuando las tiene
 * (el de clase, el de los cuatro tipos de arista y el árbol) y, si no, unas
 * elegidas para que ninguna arista pase por un vértice ni un peso pise nada.
 */
export const POSICIONES_EJEMPLO: Readonly<Record<string, Posiciones>> = {
  'Ejemplo de clase': POS6,
  'Ejemplo de clase, dirigido': POS6,
  'Ejemplo de clase (no)': POS6,
  'Dirigido sin pesos': { A: [0.08, 0.1], B: [0.92, 0.1], C: [0.92, 0.9], D: [0.08, 0.9] },
  'No dirigido sin pesos': {
    A: [0.04, 0.5],
    B: [0.36, 0.08],
    C: [0.36, 0.92],
    D: [0.68, 0.5],
    E: [0.96, 0.5],
  },
  'Dirigido: los cuatro tipos de arista': {
    A: [0.08, 0.5],
    B: [0.42, 0.12],
    C: [0.42, 0.88],
    D: [0.9, 0.5],
  },
  'Árbol (7 vértices)': {
    A: [0.5, 0.08],
    B: [0.25, 0.45],
    C: [0.75, 0.45],
    D: [0.12, 0.9],
    E: [0.38, 0.9],
    F: [0.62, 0.9],
    G: [0.88, 0.9],
  },
  'Dos componentes (no conexo)': {
    A: [0.04, 0.5],
    B: [0.36, 0.08],
    C: [0.36, 0.92],
    D: [0.7, 0.2],
    E: [0.96, 0.8],
  },
  'Hay vértices inalcanzables (dirigido)': {
    A: [0.04, 0.12],
    B: [0.44, 0.12],
    C: [0.92, 0.3],
    D: [0.62, 0.9],
    E: [0.12, 0.9],
  },
  'Ejemplo de 7 vértices': {
    A: [0.02, 0.5],
    B: [0.26, 0.06],
    C: [0.26, 0.94],
    D: [0.6, 0.06],
    E: [0.6, 0.94],
    F: [0.96, 0.18],
    G: [0.98, 0.82],
  },
  'Atajos que mejoran': { A: [0.04, 0.5], B: [0.5, 0.06], C: [0.5, 0.94], D: [0.96, 0.5] },
  'Ciclo de 4 (sí)': { A: [0.1, 0.1], B: [0.9, 0.1], C: [0.9, 0.9], D: [0.1, 0.9] },
  'K₃,₃ (sí)': {
    A: [0.1, 0.04],
    B: [0.1, 0.5],
    C: [0.1, 0.96],
    X: [0.9, 0.04],
    Y: [0.9, 0.5],
    Z: [0.9, 0.96],
  },
};

/** Las posiciones del ejemplo por su nombre, o null si no tiene (va en círculo). */
export const posicionesDe = (nombre: string): Posiciones | null =>
  Object.hasOwn(POSICIONES_EJEMPLO, nombre) ? (POSICIONES_EJEMPLO[nombre] ?? null) : null;

/** n puntos en círculo, el primero arriba, en el sentido del reloj (el de «Tu grafo»). */
export function enCirculo(n: number): [number, number][] {
  if (n === 1) return [[0.5, 0.5]];
  return Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)];
  });
}

/** Medidas del dibujo (DESIGN.md §5, fila «Grafo»): 272 × 220, vértices de radio 16. */
export const MEDIDAS_GRAFO = {
  ancho: 272,
  alto: 220,
  radio: 16,
  lado: 22,
  /** Arriba hay sitio para la insignia de un vértice de la primera fila. */
  arriba: 38,
  abajo: 22,
} as const;

/**
 * El centro de cada vértice en px. Con las posiciones del ejemplo si las tiene
 * para todos los vértices; si no (el lector agregó uno), todos en círculo.
 */
export function colocar(vertices: readonly string[], pos: Posiciones | null): [number, number][] {
  const M = MEDIDAS_GRAFO;
  const todas = pos !== null && vertices.every((v) => Object.hasOwn(pos, v));
  const fracciones = todas ? vertices.map((v) => pos[v] ?? [0.5, 0.5]) : enCirculo(vertices.length);
  return fracciones.map(([fx, fy]) => [
    M.lado + fx * (M.ancho - 2 * M.lado),
    M.arriba + fy * (M.alto - M.arriba - M.abajo),
  ]);
}

// ---------------------------------------------------------------------------
// Trazado: aristas, pesos e insignias (una vez por corrida)

export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Rotulo extends Caja {
  readonly cx: number;
  readonly cy: number;
  readonly texto: string;
}

export interface Trazado {
  readonly puntos: readonly (readonly [number, number])[];
  /** El camino de cada arista (recta, o curva si van y vienen) y su peso (null sin pesos). */
  readonly aristas: readonly { readonly d: string; readonly peso: Rotulo | null }[];
  /** El sitio de la insignia de cada vértice (vacío si el bloque no las usa). */
  readonly insignias: readonly Caja[];
  /** Pesos que no encontraron sitio libre (los tests piden 0 en los ejemplos). */
  readonly choques: number;
}

/** Cifras que reserva la insignia de cada bloque: d de Dijkstra (hasta 3) o el grupo (1). */
export const CIFRAS_INSIGNIA: Readonly<Record<TipoGrafo, number>> = {
  representacion: 0,
  bfs: 0,
  dfs: 0,
  dijkstra: 3,
  bipartito: 1,
};

const ANCHO_CIFRA = 7.2;
const ALTO_INSIGNIA = 17;
const ALTO_PESO = 16;

const pisa = (a: Caja, b: Caja): boolean =>
  a.x < b.x + b.w + 1 && b.x < a.x + a.w + 1 && a.y < b.y + b.h + 1 && b.y < a.y + a.h + 1;

const anchoInsignia = (cifras: number) => cifras * ANCHO_CIFRA + 10;

/**
 * Dónde va cada arista, su peso y las insignias. Los pesos se buscan a lo largo
 * de la arista (del medio hacia los extremos) y luego a un lado, sin pisar un
 * vértice, otro peso ni el sitio de una insignia; si no hay hueco, en el medio.
 */
export function trazar(g: Grafo, puntos: readonly (readonly [number, number])[], cifras: number) {
  const M = MEDIDAS_GRAFO;
  const R = M.radio;
  const P = (i: number): readonly [number, number] => {
    const p = puntos[i];
    if (p === undefined) throw new Error(`Grafo: el vértice ${String(i)} no tiene posición.`);
    return p;
  };
  const ocupado: Caja[] = g.vertices.map((_, i) => {
    const [x, y] = P(i);
    return { x: x - R - 2, y: y - R - 2, w: 2 * R + 4, h: 2 * R + 4 };
  });
  const insignias: Caja[] =
    cifras === 0
      ? []
      : g.vertices.map((_, i) => {
          const [x, y] = P(i);
          const w = anchoInsignia(cifras);
          return { x: x - w / 2, y: y - R - 20, w, h: ALTO_INSIGNIA };
        });
  ocupado.push(...insignias);
  // Los pares que van y vienen (solo en un dirigido): dos curvas, una a cada lado.
  const grupos = new Map<string, number[]>();
  const claveDe = (u: number, v: number) => `${String(Math.min(u, v))}-${String(Math.max(u, v))}`;
  g.aristas.forEach((a, k) => {
    const c = claveDe(a.desde, a.hacia);
    grupos.set(c, [...(grupos.get(c) ?? []), k]);
  });
  let choques = 0;
  const aristas = g.aristas.map((a, k) => {
    const pa = P(a.desde);
    const pb = P(a.hacia);
    const lo = P(Math.min(a.desde, a.hacia));
    const hi = P(Math.max(a.desde, a.hacia));
    const grupo = grupos.get(claveDe(a.desde, a.hacia)) ?? [k];
    const desvio = grupo.length > 1 ? (grupo.indexOf(k) === 0 ? -1 : 1) * 16 : 0;
    const dx = hi[0] - lo[0];
    const dy = hi[1] - lo[1];
    const L = Math.hypot(dx, dy) || 1;
    const c: [number, number] = [
      (pa[0] + pb[0]) / 2 + (-dy / L) * desvio * 2,
      (pa[1] + pb[1]) / 2 + (dx / L) * desvio * 2,
    ];
    const t0: [number, number] = [c[0] - pa[0], c[1] - pa[1]];
    const l0 = Math.hypot(...t0) || 1;
    const t1: [number, number] = [pb[0] - c[0], pb[1] - c[1]];
    const l1 = Math.hypot(...t1) || 1;
    // La flecha llega al borde del vértice.
    const fin = R + (g.dirigido ? 1 : 0);
    const s0: [number, number] = [pa[0] + (t0[0] / l0) * R, pa[1] + (t0[1] / l0) * R];
    const s1: [number, number] = [pb[0] - (t1[0] / l1) * fin, pb[1] - (t1[1] / l1) * fin];
    const d =
      desvio === 0
        ? `M${num(s0[0])},${num(s0[1])} L${num(s1[0])},${num(s1[1])}`
        : `M${num(s0[0])},${num(s0[1])} Q${num(c[0])},${num(c[1])} ${num(s1[0])},${num(s1[1])}`;
    if (!g.ponderado) return { d, peso: null };
    const enT = (t: number): [number, number] => [
      (1 - t) ** 2 * s0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * s1[0],
      (1 - t) ** 2 * s0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * s1[1],
    ];
    const texto = String(a.peso);
    const w = texto.length * ANCHO_CIFRA + 8;
    const h = ALTO_PESO;
    let elegido: Rotulo | undefined;
    buscar: for (const lado of [0, 10, -10, 17, -17]) {
      for (const t of [0.5, 0.4, 0.6, 0.32, 0.68, 0.25, 0.75, 0.18, 0.82]) {
        const [px, py] = enT(t);
        const tx = 2 * (1 - t) * (c[0] - s0[0]) + 2 * t * (s1[0] - c[0]);
        const ty = 2 * (1 - t) * (c[1] - s0[1]) + 2 * t * (s1[1] - c[1]);
        const lt = Math.hypot(tx, ty) || 1;
        const x = px + (-ty / lt) * lado;
        const y = py + (tx / lt) * lado;
        const r = { x: x - w / 2, y: y - h / 2, w, h, cx: x, cy: y, texto };
        const dentro = r.x >= 0 && r.y >= 0 && r.x + w <= M.ancho && r.y + h <= M.alto;
        if (dentro && !ocupado.some((o) => pisa(r, o))) {
          elegido = r;
          break buscar;
        }
      }
    }
    if (elegido === undefined) {
      choques += 1;
      const [x, y] = enT(0.5);
      elegido = { x: x - w / 2, y: y - h / 2, w, h, cx: x, cy: y, texto };
    }
    ocupado.push(elegido);
    return { d, peso: elegido };
  });
  return { puntos, aristas, insignias, choques } satisfies Trazado;
}

// ---------------------------------------------------------------------------
// Estados del dibujo

/**
 * Estado de un vértice en el dibujo: los del motor y, en el bipartito, el
 * grupo (DESIGN.md §5, fila «Grafo»; el bipartito, propuesta de A0 para C2).
 */
export type EstadoVerticeDibujo = EstadoVertice | 'grupo1' | 'grupo2';

/**
 * Estado de una arista en el dibujo: los del motor; `elegida` (la que se agrega
 * en la representación); en el bipartito, `choque` (la que une dos del mismo
 * grupo) y `ciclo` (las demás del ciclo impar).
 */
export type EstadoAristaDibujo =
  Exclude<EstadoArista, 'conflicto'> | 'elegida' | 'choque' | 'ciclo';

export interface EscenaGrafo {
  readonly grafo: Grafo;
  readonly trazado: Trazado;
  readonly vertices: Readonly<Record<number, EstadoVerticeDibujo>>;
  readonly aristas: Readonly<Record<number, EstadoAristaDibujo>>;
  /** El texto de la insignia de cada vértice (d en Dijkstra, el grupo en el bipartito). */
  readonly insignias: Readonly<Record<number, string>>;
}

const NOMBRE_VERTICE: Readonly<Record<EstadoVerticeDibujo, string>> = {
  actual: 'el del paso',
  frontera: 'descubiertos, en espera',
  terminado: 'terminados',
  grupo1: 'grupo 1',
  grupo2: 'grupo 2',
};

const NOMBRE_ARISTA: Readonly<Record<EstadoAristaDibujo, string>> = {
  arbol: 'del árbol',
  mira: 'la que se mira',
  elegida: 'la que se agrega',
  descartada: 'mirada sin efecto',
  retroceso: 'de retroceso',
  avance: 'de avance',
  cruce: 'de cruce',
  choque: 'la que une dos del mismo grupo',
  ciclo: 'del ciclo impar',
};

const etiqueta = (g: Grafo, i: number): string => {
  const v = g.vertices[i];
  if (v === undefined) throw new Error(`Grafo: vértice ${String(i)} fuera del grafo.`);
  return v;
};

const flechaDe = (g: Grafo) => (g.dirigido ? '→' : '–');

/** «A–B», «A→B». */
const nombreArista = (g: Grafo, k: number): string => {
  const a = g.aristas[k];
  if (a === undefined) throw new Error(`Grafo: arista ${String(k)} fuera del grafo.`);
  return `${etiqueta(g, a.desde)}${flechaDe(g)}${etiqueta(g, a.hacia)}`;
};

/** Agrupa las claves de un registro por su valor, en el orden de `orden`. */
function porEstado<E extends string>(
  registro: Readonly<Record<number, E>>,
  orden: readonly E[],
): [E, number[]][] {
  const grupos: [E, number[]][] = [];
  for (const e of orden) {
    const ids = Object.entries(registro)
      .filter(([, x]) => x === e)
      .map(([k]) => Number(k))
      .sort((a, b) => a - b);
    if (ids.length > 0) grupos.push([e, ids]);
  }
  return grupos;
}

/** Texto del dibujo para el lector de pantalla (el aria-label del SVG). */
export function describirGrafo(e: EscenaGrafo): string {
  const g = e.grafo;
  const tipo = `Grafo ${g.dirigido ? 'dirigido' : 'no dirigido'}${g.ponderado ? ' con pesos' : ''}`;
  const lista = g.aristas
    .map((a, k) => (g.ponderado ? `${nombreArista(g, k)} (${String(a.peso)})` : nombreArista(g, k)))
    .join(', ');
  const partes = [
    `${tipo}, vértices ${g.vertices.join(', ')}; ${g.aristas.length === 0 ? 'sin aristas' : `aristas ${lista}`}.`,
  ];
  const vs = porEstado(e.vertices, Object.keys(NOMBRE_VERTICE) as EstadoVerticeDibujo[]);
  for (const [estado, ids] of vs) {
    const rotulo = NOMBRE_VERTICE[estado];
    partes.push(
      `${rotulo.charAt(0).toUpperCase()}${rotulo.slice(1)}: ${ids.map((i) => etiqueta(g, i)).join(', ')}.`,
    );
  }
  const as = porEstado(e.aristas, Object.keys(NOMBRE_ARISTA) as EstadoAristaDibujo[]);
  for (const [estado, ids] of as) {
    partes.push(
      `Arista${ids.length > 1 ? 's' : ''} ${NOMBRE_ARISTA[estado]}: ${ids.map((k) => nombreArista(g, k)).join(', ')}.`,
    );
  }
  const insignias = Object.entries(e.insignias);
  if (insignias.length > 0) {
    partes.push(
      `Sobre cada vértice: ${insignias.map(([i, t]) => `${etiqueta(g, Number(i))} ${t}`).join(', ')}.`,
    );
  }
  return partes.join(' ');
}

/** La punta de flecha de cada estado de arista (en un dirigido). */
const PUNTA: Readonly<Record<EstadoAristaDibujo | 'normal', 'normal' | 'materia' | 'error'>> = {
  normal: 'normal',
  descartada: 'normal',
  retroceso: 'normal',
  avance: 'normal',
  cruce: 'normal',
  arbol: 'materia',
  mira: 'materia',
  elegida: 'materia',
  choque: 'error',
  ciclo: 'error',
};

/** Los pesos que se resaltan: el de la arista que se mira o se agrega. */
const PESO_RESALTADO: ReadonlySet<EstadoAristaDibujo> = new Set(['mira', 'elegida']);

/**
 * El dibujo SVG del paso. `idBase` da ids únicos a las puntas de flecha (uno
 * por lienzo: la cara viva y la estática llevan el suyo).
 */
export function svgGrafo(e: EscenaGrafo, idBase: string): ElementoSvg {
  const M = MEDIDAS_GRAFO;
  const g = e.grafo;
  const t = e.trazado;
  const punta = (estado: EstadoAristaDibujo | undefined) =>
    `url(#${idBase}-punta-${PUNTA[estado ?? 'normal']})`;
  const defs = g.dirigido
    ? [
        svg(
          'defs',
          {},
          (['normal', 'materia', 'error'] as const).map((tipo) =>
            svg(
              'marker',
              {
                id: `${idBase}-punta-${tipo}`,
                class: `grafos__punta grafos__punta--${tipo}`,
                viewBox: '0 0 10 10',
                refX: '9',
                refY: '5',
                markerWidth: '9',
                markerHeight: '9',
                markerUnits: 'userSpaceOnUse',
                orient: 'auto',
              },
              [svg('path', { d: 'M0,0 L10,5 L0,10 z' })],
            ),
          ),
        ),
      ]
    : [];
  const caminos = t.aristas.map((a, k) =>
    svg('path', {
      class: 'grafos__arista',
      'data-estado': e.aristas[k],
      d: a.d,
      'marker-end': g.dirigido ? punta(e.aristas[k]) : undefined,
    }),
  );
  const caja = (r: Caja, rx: string, clase?: string) =>
    svg('rect', {
      class: clase,
      x: num(r.x),
      y: num(r.y),
      width: num(r.w),
      height: num(r.h),
      rx,
    });
  const pesos = t.aristas.flatMap((a, k) => {
    if (a.peso === null) return [];
    const estado = e.aristas[k];
    return [
      svg(
        'g',
        {
          class: 'grafos__peso',
          'data-estado': estado,
          'data-marcada': estado !== undefined && PESO_RESALTADO.has(estado) ? '' : undefined,
        },
        [
          caja(a.peso, '5', 'grafos__fondo'),
          caja(a.peso, '5', 'grafos__forma'),
          svg(
            'text',
            { x: num(a.peso.cx), y: num(a.peso.cy), 'dominant-baseline': 'central' },
            [],
            a.peso.texto,
          ),
        ],
      ),
    ];
  });
  const vertices = g.vertices.map((nombre, i) => {
    const p = t.puntos[i];
    if (p === undefined) throw new Error(`Grafo: el vértice ${nombre} no tiene posición.`);
    const [x, y] = p;
    return svg('g', { class: 'grafos__vertice', 'data-estado': e.vertices[i] }, [
      svg('circle', { class: 'grafos__fondo', cx: num(x), cy: num(y), r: String(M.radio) }),
      svg('circle', { class: 'grafos__forma', cx: num(x), cy: num(y), r: String(M.radio) }),
      svg('text', { x: num(x), y: num(y), 'dominant-baseline': 'central' }, [], nombre),
    ]);
  });
  const insignias = Object.entries(e.insignias).flatMap(([i, texto]) => {
    const r = t.insignias[Number(i)];
    if (r === undefined) return [];
    return [
      svg('g', { class: 'grafos__insignia' }, [
        caja(r, '5'),
        svg(
          'text',
          { x: num(r.x + r.w / 2), y: num(r.y + r.h / 2), 'dominant-baseline': 'central' },
          [],
          texto,
        ),
      ]),
    ];
  });
  return svg(
    'svg',
    {
      class: 'grafos__dibujo',
      viewBox: `0 0 ${String(M.ancho)} ${String(M.alto)}`,
      width: String(M.ancho),
      height: String(M.alto),
      role: 'img',
      'aria-label': describirGrafo(e),
    },
    [...defs, ...caminos, ...pesos, ...vertices, ...insignias],
  );
}

// ---------------------------------------------------------------------------
// Paneles

const subrotulo = (texto: string, id?: string) =>
  html('p', { class: 'grafos__subrotulo', id }, [], texto);

const panel = (hijos: readonly (HijoHtml | null)[], modo?: 'dibujo' | 'ancho') =>
  html('div', { class: modo ? `grafos__panel grafos__panel--${modo}` : 'grafos__panel' }, hijos);

/** La matriz de adyacencia, con las celdas que se escriben en este paso resaltadas. */
function matriz(
  g: Grafo,
  m: readonly (readonly number[])[],
  elegidas: readonly (readonly [number, number])[],
): ElementoHtml {
  const marcada = (u: number, v: number) => elegidas.some(([a, b]) => a === u && b === v);
  return html('table', { class: 'grafos__tabla grafos__matriz' }, [
    html('caption', {}, [], 'Matriz de adyacencia (fila = desde, columna = hacia; 0 = sin arista)'),
    html('thead', {}, [
      html('tr', {}, [
        html('td', {}),
        ...g.vertices.map((v) => html('th', { scope: 'col' }, [], v)),
      ]),
    ]),
    html(
      'tbody',
      {},
      m.map((fila, u) =>
        html('tr', {}, [
          html('th', { scope: 'row' }, [], etiqueta(g, u)),
          ...fila.map((w, v) =>
            html(
              'td',
              {
                'data-cero': w === 0 ? '' : undefined,
                'data-elegida': marcada(u, v) ? '' : undefined,
              },
              [],
              String(w),
            ),
          ),
        ]),
      ),
    ),
  ]);
}

/** La lista de adyacencia: una fila por vértice, sus vecinos en orden y «NULL» al final. */
function lista(
  g: Grafo,
  listas: PasoRepresentacion['listas'],
  nuevos: readonly (readonly [number, number])[],
): ElementoHtml {
  const marcado = (u: number, v: number) => nuevos.some(([a, b]) => a === u && b === v);
  return html('div', {}, [
    subrotulo(
      g.ponderado
        ? `Lista de adyacencia (vecino y peso${g.dirigido ? '; solo las que salen' : ''})`
        : `Lista de adyacencia (vecinos${g.dirigido ? '; solo las que salen' : ''})`,
    ),
    html(
      'ol',
      { class: 'grafos__lista' },
      listas.map((vecinos, u) =>
        html('li', { class: 'grafos__lista-fila' }, [
          html('span', { class: 'grafos__lista-vertice' }, [], etiqueta(g, u)),
          html('span', { class: 'grafos__lista-cadena' }, [
            ...vecinos.flatMap((x) => [
              html(
                'span',
                {
                  class: 'grafos__ady',
                  'data-elegida': marcado(u, x.vertice) ? '' : undefined,
                },
                [
                  html('b', {}, [], etiqueta(g, x.vertice)),
                  g.ponderado ? html('i', {}, [], String(x.peso)) : null,
                ],
              ),
              html('span', { class: 'grafos__flechita', 'aria-hidden': 'true' }, [], '→'),
            ]),
            html('span', { class: 'grafos__null' }, [], 'NULL'),
          ]),
        ]),
      ),
    ),
  ]);
}

/** La cola (BFS, bipartito) o la pila de llamadas (DFS) como tira de celdas. */
function tira(
  g: Grafo,
  tipo: 'cola' | 'pila',
  celdas: readonly number[],
  nuevo: number | null,
): ElementoHtml[] {
  const titulo =
    tipo === 'cola'
      ? 'Cola (sale por el frente, entra por el fin)'
      : 'Pila de llamadas (la cima es la llamada que corre)';
  if (celdas.length === 0) {
    return [
      subrotulo(titulo),
      html(
        'p',
        { class: 'grafos__vacia' },
        [],
        tipo === 'cola' ? 'vacía' : 'vacía: ninguna llamada',
      ),
    ];
  }
  const ultima = celdas.length - 1;
  const marca = (i: number): string => {
    if (tipo === 'pila') return i === ultima ? '↑ cima' : '';
    if (i === 0 && i === ultima) return '↑ frente y fin';
    return i === 0 ? '↑ frente' : i === ultima ? '↑ fin' : '';
  };
  const nombres = celdas.map((v) => etiqueta(g, v));
  return [
    subrotulo(titulo),
    html(
      'ol',
      {
        class: 'grafos__tira',
        'aria-label': `${tipo === 'cola' ? 'Cola, del frente al fin' : 'Pila, del fondo a la cima'}: ${nombres.join(', ')}`,
      },
      celdas.map((v, i) =>
        html('li', { class: 'grafos__celda', 'data-estado': i === nuevo ? 'nuevo' : undefined }, [
          html('b', {}, [], etiqueta(g, v)),
          html('i', { 'aria-hidden': 'true' }, [], marca(i)),
        ]),
      ),
    ),
  ];
}

const orden = (g: Grafo, titulo: string, ids: readonly number[]): ElementoHtml[] => [
  subrotulo(titulo),
  html(
    'p',
    { class: 'grafos__orden' },
    [],
    ids.length === 0 ? '—' : ids.map((i) => etiqueta(g, i)).join(' '),
  ),
];

const inf = (x: number | null | undefined): string =>
  x === null || x === undefined ? '∞' : String(x);

/** La tabla de estado de Dijkstra: Vértice | d | π | Definitiva. */
function tablaEstado(g: Grafo, p: PasoDijkstra): ElementoHtml {
  return html('table', { class: 'grafos__tabla grafos__estado' }, [
    html('caption', {}, [], 'Estado (d = distancia, π = viene de)'),
    html('thead', {}, [
      html(
        'tr',
        {},
        ['Vértice', 'd', 'π', 'Definitiva'].map((t) => html('th', { scope: 'col' }, [], t)),
      ),
    ]),
    html(
      'tbody',
      {},
      g.vertices.map((v, i) => {
        const pi = p.pi[i];
        return html(
          'tr',
          {
            'data-actual': p.elegido === i ? '' : undefined,
            'data-cambio': p.bajaron.includes(i) ? '' : undefined,
          },
          [
            html('th', { scope: 'row' }, [], v),
            html('td', {}, [], inf(p.d[i])),
            html('td', {}, [], pi === null || pi === undefined ? '—' : etiqueta(g, pi)),
            html('td', {}, [], p.definitivo[i] === true ? '✓ sí' : 'no'),
          ],
        );
      }),
    ),
  ]);
}

const MARCA_CELDA: Readonly<Record<MarcaCelda, string | undefined>> = {
  igual: undefined,
  bajo: 'bajo',
  definitiva: 'definitiva',
  yaDefinitiva: 'ya',
};

/** La tabla a mano de Dijkstra: una fila por vértice elegido, d arriba y π debajo. */
function tablaAMano(g: Grafo, p: PasoDijkstra, idBase: string): ElementoHtml {
  const idRotulo = `${idBase}-mano`;
  return html('div', { class: 'grafos__mano-bloque' }, [
    subrotulo('A mano: una fila por cada vértice elegido (d arriba, π debajo)', idRotulo),
    html(
      'div',
      {
        class: 'grafos__mano-caja',
        id: `${idBase}-mano-caja`,
        tabindex: '0',
        role: 'region',
        'aria-labelledby': idRotulo,
      },
      [
        html('table', { class: 'grafos__tabla grafos__mano' }, [
          html('thead', {}, [
            html('tr', {}, [
              html('th', { scope: 'col' }, [], 'elige'),
              ...g.vertices.map((v) => html('th', { scope: 'col' }, [], v)),
            ]),
          ]),
          html(
            'tbody',
            {},
            p.tabla.map((fila) =>
              html('tr', {}, [
                html(
                  'th',
                  { scope: 'row' },
                  [],
                  fila.elige === null ? 'inicio' : etiqueta(g, fila.elige),
                ),
                ...fila.celdas.map((c) => {
                  const ya = c.marca === 'yaDefinitiva';
                  return html('td', { 'data-marca': MARCA_CELDA[c.marca] }, [
                    html('span', { class: 'grafos__d' }, [], ya ? '—' : inf(c.d)),
                    html(
                      'span',
                      { class: 'grafos__pi' },
                      [],
                      ya || c.pi === null ? '' : etiqueta(g, c.pi),
                    ),
                  ]);
                }),
              ]),
            ),
          ),
        ]),
      ],
    ),
  ]);
}

// ---------------------------------------------------------------------------
// Corrida: los pasos del motor y la escena de cada uno

/** «x = 50 · r = NULL», con espacios de no separación dentro de cada «nombre = valor». */
export const textoVariables = (v: Variables): string =>
  Object.entries(v)
    .map(([k, x]) => `${k} = ${String(x)}`)
    .join(' · ');

/** Lo que el bloque muestra de cada paso fuera de la escena. */
export interface PasoGrafo {
  readonly mensaje: string;
  /** El nombre de la línea del programa («bfs.desencola»), o null en un resumen. */
  readonly linea: string | null;
  readonly variables: string;
}

export interface CorridaGrafo {
  readonly tipo: TipoGrafo;
  readonly grafo: Grafo;
  readonly trazado: Trazado;
  /** El último paso (los pasos van de 0 a total). */
  readonly total: number;
  readonly paso: (k: number) => PasoGrafo;
  /** La escena entera del paso k (el dibujo y los paneles); `idBase`, único por cara. */
  readonly escena: (k: number, idBase: string) => ElementoHtml;
}

const enRango = <T>(lista: readonly T[], k: number, que: string): T => {
  const x = lista[k];
  if (x === undefined) throw new Error(`${que}: no hay paso ${String(k)}.`);
  return x;
};

/** Los estados del motor como registro de números (las claves de un objeto son texto). */
const entradas = <E>(r: Readonly<Record<number, E>>): [number, E][] =>
  Object.entries(r).map(([k, x]) => [Number(k), x]);

function aristasDelMotor(
  r: Readonly<Record<number, EstadoArista>>,
): Record<number, EstadoAristaDibujo> {
  const fuera: Record<number, EstadoAristaDibujo> = {};
  for (const [k, e] of entradas(r)) fuera[k] = e === 'conflicto' ? 'choque' : e;
  return fuera;
}

function escenaDe(
  grafo: Grafo,
  trazado: Trazado,
  vertices: Readonly<Record<number, EstadoVerticeDibujo>>,
  aristas: Readonly<Record<number, EstadoAristaDibujo>>,
  insignias: Readonly<Record<number, string>> = {},
): EscenaGrafo {
  return { grafo, trazado, vertices, aristas, insignias };
}

/** El dibujo y los paneles en su rejilla (DESIGN.md §5: lado a lado desde 48rem). */
function montar(
  escena: EscenaGrafo,
  idBase: string,
  lado: readonly HijoHtml[],
  ancho: readonly HijoHtml[] = [],
): ElementoHtml {
  return html('div', { class: 'grafos__escena' }, [
    panel([{ svg: svgGrafo(escena, idBase) }], 'dibujo'),
    panel(lado),
    ancho.length === 0 ? null : panel(ancho, 'ancho'),
  ]);
}

/**
 * Corre el motor del bloque con el grafo (validado antes en el borde; el motor
 * lo vuelve a comprobar y lanza si no lo cumple) y prepara la escena de cada
 * paso. `pos`: las posiciones del ejemplo cargado (null: en círculo).
 */
export function correrGrafo(
  tipo: TipoGrafo,
  entrada: unknown,
  origen: unknown,
  pos: Posiciones | null,
): CorridaGrafo {
  const grafo = comprobarGrafo(entrada);
  const trazado = trazar(grafo, colocar(grafo.vertices, pos), CIFRAS_INSIGNIA[tipo]);
  const comun = <P extends { mensaje: string; linea: string | null; variables: Variables }>(
    pasos: readonly P[],
    escena: (p: P, k: number, idBase: string) => ElementoHtml,
  ): CorridaGrafo => ({
    tipo,
    grafo,
    trazado,
    total: pasos.length - 1,
    paso: (k) => {
      const p = enRango(pasos, k, 'Grafo');
      return { mensaje: p.mensaje, linea: p.linea, variables: textoVariables(p.variables) };
    },
    escena: (k, idBase) => escena(enRango(pasos, k, 'Grafo'), k, idBase),
  });

  switch (tipo) {
    case 'representacion':
      return comun(pasosRepresentacion(entrada), (p, _k, idBase) => {
        const vs: Record<number, EstadoVerticeDibujo> = {};
        const as: Record<number, EstadoAristaDibujo> = {};
        const a = p.arista === null ? undefined : grafo.aristas[p.arista];
        if (p.arista !== null && a !== undefined) {
          as[p.arista] = 'elegida';
          vs[a.desde] = 'actual';
          vs[a.hacia] = 'actual';
        }
        const e = escenaDe(grafo, trazado, vs, as);
        return montar(
          e,
          idBase,
          [matriz(grafo, p.matriz, p.celdas)],
          [lista(grafo, p.listas, p.nodos)],
        );
      });
    case 'bfs':
      return comun(pasosBfs(entrada, origen), (p: PasoBfs, _k, idBase) => {
        const e = escenaDe(grafo, trazado, p.vertices, aristasDelMotor(p.aristas));
        return montar(e, idBase, [
          ...tira(grafo, 'cola', p.cola, p.entra === null ? null : p.cola.indexOf(p.entra)),
          ...orden(grafo, 'Visitados: en orden', p.orden),
        ]);
      });
    case 'dfs': {
      const pasos = pasosDfs(entrada, origen);
      return comun(pasos, (p: PasoDfs, k, idBase) => {
        const antes = k > 0 ? pasos[k - 1] : undefined;
        // La llamada que acaba de entrar: la pila creció en este paso.
        const nuevo =
          antes !== undefined && p.pila.length > antes.pila.length ? p.pila.length - 1 : null;
        const e = escenaDe(grafo, trazado, p.vertices, aristasDelMotor(p.aristas));
        return montar(e, idBase, [
          ...tira(grafo, 'pila', p.pila, nuevo),
          ...orden(grafo, 'Descubiertos: en orden', p.orden),
        ]);
      });
    }
    case 'dijkstra':
      return comun(pasosDijkstra(entrada, origen), (p: PasoDijkstra, _k, idBase) => {
        const insignias: Record<number, string> = {};
        grafo.vertices.forEach((_, i) => {
          insignias[i] = inf(p.d[i]);
        });
        const e = escenaDe(grafo, trazado, p.vertices, aristasDelMotor(p.aristas), insignias);
        return montar(e, idBase, [tablaEstado(grafo, p)], [tablaAMano(grafo, p, idBase)]);
      });
    case 'bipartito':
      return comun(pasosBipartito(entrada), (p: PasoBipartito, _k, idBase) => {
        const vs: Record<number, EstadoVerticeDibujo> = {};
        const insignias: Record<number, string> = {};
        p.grupo.forEach((gr, i) => {
          if (gr === null) return;
          vs[i] = gr === 0 ? 'grupo1' : 'grupo2';
          insignias[i] = gr === 0 ? '1' : '2';
        });
        for (const [i, estado] of entradas(p.vertices)) if (estado === 'actual') vs[i] = 'actual';
        const as = aristasDelMotor(p.aristas);
        if (p.conflicto !== null) {
          for (const k of p.conflicto.aristasCiclo) as[k] = 'ciclo';
          as[p.conflicto.arista] = 'choque';
        }
        const grupo = (cual: 0 | 1) =>
          grafo.vertices.filter((_, i) => p.grupo[i] === cual).join(', ') || '—';
        const e = escenaDe(grafo, trazado, vs, as, insignias);
        return montar(e, idBase, [
          ...tira(grafo, 'cola', p.cola, p.entra === null ? null : p.cola.indexOf(p.entra)),
          subrotulo('Grupos'),
          html('p', { class: 'grafos__orden' }, [], `1: ${grupo(0)} · 2: ${grupo(1)}`),
        ]);
      });
  }
}

/** La corrida del ejemplo: su grafo, su origen y sus posiciones. */
export const correrEjemplo = (tipo: TipoGrafo, ejemplo: EjemploGrafo): CorridaGrafo =>
  correrGrafo(tipo, ejemplo.grafo, ejemplo.origen, posicionesDe(ejemplo.nombre));

const QUE_HACE: Readonly<Record<TipoGrafo, (origen: string) => string>> = {
  representacion: () => 'la matriz y la lista completas',
  bfs: (o) => `BFS desde ${o}: el orden de visita y el árbol del recorrido`,
  dfs: (o) => `DFS desde ${o}: el orden de descubrimiento y el árbol del recorrido`,
  dijkstra: (o) => `Dijkstra desde ${o}: las dos tablas terminadas y el árbol de caminos`,
  bipartito: () => 'el reparto en dos grupos (o el ciclo impar que lo impide)',
};

/** El rótulo de la cara estática: «Ejemplo de clase · BFS desde A: … (paso 31)». */
export const rotuloFinal = (tipo: TipoGrafo, ejemplo: EjemploGrafo, total: number): string =>
  `${ejemplo.nombre} · ${QUE_HACE[tipo](ejemplo.origen)} (paso ${String(total)})`;

export const LEYENDA_GRAFO: Readonly<Record<TipoGrafo, readonly string[]>> = {
  representacion: [
    'resaltador y borde de color: la arista que se agrega, en las tres vistas a la vez',
    '0 en gris: no hay arista',
    'la lista sigue el orden alfabético: así la recorren BFS y DFS',
  ],
  bfs: [
    'relleno de color: ya salió de la cola (terminado)',
    'borde discontinuo: descubierto, espera en la cola',
    'resaltador y borde grueso: el de este paso',
    'arista gruesa de color: del árbol del recorrido',
    'arista discontinua de color: la que se mira',
    'arista punteada gris: lleva a uno ya descubierto',
  ],
  dfs: [
    'relleno de color: su llamada terminó',
    'borde discontinuo: descubierto, su llamada sigue en la pila',
    'resaltador y borde grueso: el de este paso',
    'arista gruesa de color: del árbol del recorrido',
    'arista discontinua de color: la que se mira',
    'arista punteada gris: lleva a uno ya descubierto (el mensaje dice su tipo)',
  ],
  dijkstra: [
    'número sobre el vértice: su distancia d ahora',
    'relleno de color: d definitiva (en S)',
    'borde discontinuo: tiene distancia, aún no definitiva',
    'aristas gruesas de color: de dónde viene cada uno (π)',
    'tabla a mano: resaltador = bajó en esta ronda; recuadro = se volvió definitiva; — = ya lo era',
  ],
  bipartito: [
    'número sobre el vértice: su grupo (1 o 2)',
    'relleno de color: grupo 1; borde de color: grupo 2',
    'resaltador y borde grueso: el que sale de la cola',
    'arista gruesa de color: por donde llegó el grupo',
    'arista gruesa discontinua: une dos del mismo grupo (el choque)',
    'arista de raya y punto: el resto del ciclo impar que cierra',
  ],
};
