// Piezas comunes de los motores de grafos (Hito 7, Unidad 2.5), portados del
// HTML «Grafos a lápiz y papel» (DOMAIN.md §13): el grafo normalizado, los topes
// del editor (DESIGN.md §5, fila «Tu grafo»: 1 a 8 vértices de 1 a 3 letras,
// hasta 20 aristas, pesos enteros de 1 a 99, sin lazos ni aristas repetidas), la
// comprobación defensiva de la entrada, los vecinos en orden y los ejemplos.
//
// Lógica pura: sin DOM, sin azar, sin reloj. Lo que escribe el lector se valida
// antes en el borde (src/lib/validation.ts, en C1); esto protege al motor de un
// uso indebido desde el código.

import { esObjetoPlano, propia } from './arbol-comun.ts';

export class ErrorGrafo extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorGrafo';
  }
}

/** Topes del editor (decisión (7) del plan del Hito 7). */
export const TOPES_GRAFO = {
  minVertices: 1,
  maxVertices: 8,
  maxAristas: 20,
  pesoMin: 1,
  pesoMax: 99,
} as const;

/** Etiqueta de un vértice: de 1 a 3 letras mayúsculas A–Z (decisión (6) del plan). */
export const ETIQUETA_VERTICE = /^[A-Z]{1,3}$/;

/** Tope defensivo de pasos (con 8 vértices y 20 aristas ningún motor pasa de 70). */
export const MAX_PASOS_GRAFO = 300;

/** Arista normalizada: extremos por índice (posición en `vertices`). */
export interface Arista {
  readonly desde: number;
  readonly hacia: number;
  /** De 1 a 99; 1 en un grafo sin pesos. */
  readonly peso: number;
}

/**
 * Grafo normalizado. Los vértices van en orden alfabético (como en el HTML):
 * su índice es su posición, y con él se rompen los empates («en orden
 * alfabético», la regla de la tabla a mano). Las aristas, en el orden dado.
 */
export interface Grafo {
  readonly vertices: readonly string[];
  readonly aristas: readonly Arista[];
  readonly dirigido: boolean;
  readonly ponderado: boolean;
}

/** Un vecino en la lista de adyacencia de u: el vértice, el peso y qué arista es. */
export interface Vecino {
  readonly vertice: number;
  readonly peso: number;
  readonly arista: number;
}

/** Estado de un vértice en un paso (DESIGN.md §5, fila «Grafo»; el mensaje lo dice). */
export type EstadoVertice =
  /** El del paso: el que sale de la cola, el que se descubre, el elegido. */
  | 'actual'
  /** Descubierto sin terminar: en la cola (BFS), en la pila (DFS), con d finita (Dijkstra). */
  | 'frontera'
  /** Terminado: salió de la cola, terminó su llamada, d definitiva. */
  | 'terminado';

/** Estado de una arista en un paso. */
export type EstadoArista =
  /** Del árbol del recorrido, de π (Dijkstra) o de la coloración (bipartito). */
  | 'arbol'
  /** La que se mira ahora. */
  | 'mira'
  /** Mirada sin efecto: lleva a uno ya visto, ya definitivo, o no mejora. */
  | 'descartada'
  /** DFS: lleva a un vértice gris (sigue en la pila): cierra un ciclo. */
  | 'retroceso'
  /** DFS dirigido: lleva a un descendiente ya terminado. */
  | 'avance'
  /** DFS dirigido: lleva a otra rama ya terminada. */
  | 'cruce'
  /** Bipartito: une dos vértices del mismo grupo. */
  | 'conflicto';

export type EstadosVertices = Readonly<Record<number, EstadoVertice>>;
export type EstadosAristas = Readonly<Record<number, EstadoArista>>;
export type Variables = Readonly<Record<string, number | string>>;

const error = (mensaje: string) => new ErrorGrafo(mensaje);

/** Comparación de etiquetas: la del HTML (`natCmp`) para nombres que no son números. */
const compararEtiquetas = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Copia de la lista, leída por posición tras comprobar el largo (no el
 * iterador, que un arreglo con Symbol.iterator propio haría infinito). Cada
 * posición debe ser propia y de datos: un getter ejecutaría código ajeno.
 */
function leerLista(entrada: unknown, que: string, min: number, max: number): unknown[] {
  if (!Array.isArray(entrada)) throw error(`${que} deben ser una lista.`);
  const lista: unknown[] = entrada;
  const largo = lista.length;
  if (largo < min || largo > max) {
    throw error(`Se admiten de ${String(min)} a ${String(max)} ${que.toLowerCase()}.`);
  }
  const copia: unknown[] = [];
  for (let i = 0; i < largo; i++) {
    const d = Object.getOwnPropertyDescriptor(lista, i);
    if (!d || !('value' in d)) throw error(`${que}: cada elemento debe ser un valor escrito.`);
    copia.push(d.value);
  }
  return copia;
}

function leerBooleano(o: Record<string, unknown>, nombre: string): boolean {
  const v = propia(o, nombre);
  if (typeof v !== 'boolean') throw error(`«${nombre}» debe ser verdadero o falso.`);
  return v;
}

/**
 * Copia normalizada del grafo si cumple los topes; si no, lanza ErrorGrafo.
 * Entrada: `{ vertices: ['A', 'B'], aristas: [{ desde: 'A', hacia: 'B', peso: 7 }],
 * dirigido, ponderado }`. Sin pesos, las aristas no llevan `peso` y pesan 1.
 * Solo se leen propiedades propias de datos (ni heredadas ni getters).
 */
export function comprobarGrafo(entrada: unknown): Grafo {
  if (!esObjetoPlano(entrada)) throw error('El grafo debe ser un objeto.');
  const dirigido = leerBooleano(entrada, 'dirigido');
  const ponderado = leerBooleano(entrada, 'ponderado');

  const crudos = leerLista(
    propia(entrada, 'vertices'),
    'Vértices',
    TOPES_GRAFO.minVertices,
    TOPES_GRAFO.maxVertices,
  );
  const etiquetas: string[] = [];
  for (const v of crudos) {
    if (typeof v !== 'string' || !ETIQUETA_VERTICE.test(v)) {
      throw error('Cada vértice es una etiqueta de 1 a 3 letras de la A a la Z.');
    }
    if (etiquetas.includes(v)) throw error(`El vértice ${v} está repetido.`);
    etiquetas.push(v);
  }
  const vertices = [...etiquetas].sort(compararEtiquetas);
  const indice = new Map(vertices.map((v, i) => [v, i]));

  const crudas = leerLista(propia(entrada, 'aristas'), 'Aristas', 0, TOPES_GRAFO.maxAristas);
  const aristas: Arista[] = [];
  const vistas = new Set<string>();
  for (const a of crudas) {
    if (!esObjetoPlano(a)) throw error('Cada arista debe ser un objeto.');
    const de = propia(a, 'desde');
    const a2 = propia(a, 'hacia');
    const u = typeof de === 'string' ? indice.get(de) : undefined;
    const v = typeof a2 === 'string' ? indice.get(a2) : undefined;
    if (u === undefined || v === undefined) {
      throw error('Cada arista une dos vértices que existen.');
    }
    if (u === v) throw error(`Sin lazos: la arista de ${String(de)} a sí mismo no se admite.`);
    const p = propia(a, 'peso');
    let peso = 1;
    if (ponderado) {
      if (
        typeof p !== 'number' ||
        !Number.isSafeInteger(p) ||
        p < TOPES_GRAFO.pesoMin ||
        p > TOPES_GRAFO.pesoMax
      ) {
        throw error(
          `Cada peso es un entero de ${String(TOPES_GRAFO.pesoMin)} a ${String(TOPES_GRAFO.pesoMax)}.`,
        );
      }
      peso = p;
    } else if ('peso' in a) {
      throw error('Un grafo sin pesos no lleva peso en sus aristas.');
    }
    // En un no dirigido, A–B y B–A son la misma arista; en un dirigido, no.
    const clave = dirigido || u < v ? `${String(u)}>${String(v)}` : `${String(v)}>${String(u)}`;
    if (vistas.has(clave)) {
      throw error(`La arista ${nombreArista(vertices, dirigido, u, v)} está repetida.`);
    }
    vistas.add(clave);
    aristas.push({ desde: u, hacia: v, peso });
  }
  return { vertices, aristas, dirigido, ponderado };
}

/** El origen de un recorrido o de Dijkstra: la etiqueta de un vértice del grafo. */
export function comprobarOrigen(g: Grafo, entrada: unknown): number {
  const i = typeof entrada === 'string' ? g.vertices.indexOf(entrada) : -1;
  if (i < 0) throw error('El origen debe ser un vértice del grafo.');
  return i;
}

/** «A–B» (no dirigido) o «A→B» (dirigido). */
export function nombreArista(vertices: readonly string[], dirigido: boolean, u: number, v: number) {
  return `${nombre(vertices, u)}${dirigido ? '→' : '–'}${nombre(vertices, v)}`;
}

/** La etiqueta del vértice i (falla en voz alta si no existe). */
export function nombre(vertices: readonly string[], i: number): string {
  const v = vertices[i];
  if (v === undefined) throw new Error(`Vértice ${String(i)} fuera del grafo.`);
  return v;
}

/** «A, B, C». */
export const nombres = (vertices: readonly string[], ids: readonly number[]): string =>
  ids.map((i) => nombre(vertices, i)).join(', ');

/**
 * Vecinos de cada vértice, en orden alfabético (`adjOut` del HTML): las aristas
 * que salen de u; en un no dirigido, también las que llegan (se cruzan en los
 * dos sentidos). `sinDireccion` mira el dirigido como si no lo fuera (bipartito).
 */
export function vecinos(g: Grafo, sinDireccion = false): Vecino[][] {
  const lista: Vecino[][] = g.vertices.map(() => []);
  const de = (i: number): Vecino[] => {
    const l = lista[i];
    if (!l) throw new Error(`Vértice ${String(i)} fuera del grafo.`);
    return l;
  };
  g.aristas.forEach((a, k) => {
    de(a.desde).push({ vertice: a.hacia, peso: a.peso, arista: k });
    if (!g.dirigido || sinDireccion)
      de(a.hacia).push({ vertice: a.desde, peso: a.peso, arista: k });
  });
  for (const l of lista) l.sort((x, y) => x.vertice - y.vertice || x.arista - y.arista);
  return lista;
}

/** Cuenta defensiva de pasos. */
export function comprobarTope(cantidad: number): void {
  if (cantidad >= MAX_PASOS_GRAFO) throw error('Demasiados pasos para mostrar.');
}

/** Copia de un registro de estados (el paso no comparte nada con el siguiente). */
export const copiar = <T>(r: Readonly<Record<number, T>>): Record<number, T> => ({ ...r });

// ---------------------------------------------------------------------------
// Ejemplos (los del HTML; «Ejemplo del documento» → «Ejemplo de clase»)

export interface EntradaArista {
  readonly desde: string;
  readonly hacia: string;
  readonly peso?: number;
}

export interface EntradaGrafo {
  readonly vertices: readonly string[];
  readonly aristas: readonly EntradaArista[];
  readonly dirigido: boolean;
  readonly ponderado: boolean;
}

export interface EjemploGrafo {
  readonly nombre: string;
  readonly grafo: EntradaGrafo;
  /** El vértice desde el que se recorre o se calcula Dijkstra. */
  readonly origen: string;
}

/** «A B 7\nA C 9» → aristas (el formato de los ejemplos del HTML). */
function aristasDe(texto: string): EntradaArista[] {
  return texto.split('\n').map((linea) => {
    const [desde = '', hacia = '', peso] = linea.split(' ');
    return peso === undefined ? { desde, hacia } : { desde, hacia, peso: Number(peso) };
  });
}

/** Ejemplo congelado en profundidad: un módulo que lo comparte no puede cambiarlo. */
function ejemplo(nombreEj: string, texto: string, dirigido: boolean, origen = 'A'): EjemploGrafo {
  const aristas = aristasDe(texto).map((a) => Object.freeze(a));
  const vertices = [...new Set(aristas.flatMap((a) => [a.desde, a.hacia]))].sort(compararEtiquetas);
  const ponderado = aristas.some((a) => a.peso !== undefined);
  const grafo = Object.freeze({
    vertices: Object.freeze(vertices),
    aristas: Object.freeze(aristas),
    dirigido,
    ponderado,
  });
  return Object.freeze({ nombre: nombreEj, grafo, origen });
}

const CLASE = 'A B 7\nA C 9\nA F 14\nB C 10\nB D 15\nC D 11\nC F 2\nD E 6\nE F 9';
const CLASE_DIRIGIDO = 'A B 7\nA C 9\nA F 14\nB C 10\nB D 15\nC D 11\nF C 2\nD E 6\nF E 9';

/** Ejemplo de clase (A–F, no dirigido y con pesos): el de todas las secciones del HTML. */
export const EJEMPLO_CLASE = ejemplo('Ejemplo de clase', CLASE, false);
/** El mismo dibujo con flechas (C–F pasa a F→C y E–F a F→E). */
export const EJEMPLO_CLASE_DIRIGIDO = ejemplo('Ejemplo de clase, dirigido', CLASE_DIRIGIDO, true);

/** «Cómo se guarda un grafo» del HTML (sin el multigrafo: aquí no hay lazos ni paralelas). */
export const EJEMPLOS_REPRESENTACION: readonly EjemploGrafo[] = Object.freeze([
  EJEMPLO_CLASE,
  EJEMPLO_CLASE_DIRIGIDO,
  ejemplo('Dirigido sin pesos', 'A B\nA C\nB C\nC D\nD A', true),
  ejemplo('No dirigido sin pesos', 'A B\nA C\nB C\nB D\nC D\nD E', false),
]);

/** Laboratorio de recorridos del HTML. */
export const EJEMPLOS_RECORRIDOS: readonly EjemploGrafo[] = Object.freeze([
  EJEMPLO_CLASE,
  ejemplo('Dirigido: los cuatro tipos de arista', 'A B\nA C\nA D\nB D\nC B\nD A', true),
  ejemplo('Árbol (7 vértices)', 'A B\nA C\nB D\nB E\nC F\nC G', false),
  ejemplo('Dos componentes (no conexo)', 'A B\nB C\nA C\nD E', false),
  ejemplo('Ciclo de 5 vértices', 'A B\nB C\nC D\nD E\nE A', false),
]);

/** Laboratorio de Dijkstra del HTML (sin el de pesos negativos: aquí van de 1 a 99). */
export const EJEMPLOS_DIJKSTRA: readonly EjemploGrafo[] = Object.freeze([
  EJEMPLO_CLASE,
  EJEMPLO_CLASE_DIRIGIDO,
  ejemplo('Hay vértices inalcanzables (dirigido)', 'A B 4\nB C 2\nD C 1\nD E 3', true),
  ejemplo(
    'Ejemplo de 7 vértices',
    'A B 2\nA C 5\nB C 1\nB D 4\nC D 2\nC E 6\nD F 3\nE F 1\nE G 4\nF G 2',
    false,
  ),
  ejemplo('Atajos que mejoran', 'A B 4\nA C 1\nC B 2\nB D 1\nC D 5', false),
]);

/** Bipartito: dos que sí y dos que no (K₃,₃ del HTML con letras mayúsculas). */
export const EJEMPLOS_BIPARTITO: readonly EjemploGrafo[] = Object.freeze([
  ejemplo('Ciclo de 4 (sí)', 'A B\nB C\nC D\nD A', false),
  ejemplo('K₃,₃ (sí)', 'A X\nA Y\nA Z\nB X\nB Y\nB Z\nC X\nC Y\nC Z', false),
  ejemplo('Ciclo de 5 (no)', 'A B\nB C\nC D\nD E\nE A', false),
  Object.freeze({ ...EJEMPLO_CLASE, nombre: 'Ejemplo de clase (no)' }),
]);
