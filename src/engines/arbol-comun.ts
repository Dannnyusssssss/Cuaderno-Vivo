// Piezas comunes de los motores de árboles (Hito 7, Unidad 2.4): ABB, AVL,
// árbol B y árbol B+, portados del «MOTOR DE ÁRBOLES» del HTML «Ordenamientos a
// lápiz y papel» (DOMAIN.md §13). Aquí viven los topes (DESIGN.md §5, filas
// «Árbol binario» y «Árbol B y B+»: hasta 12 claves de 0 a 99), las operaciones
// que se piden tras construir el árbol, el error propio y los estados de un nodo.
//
// Lógica pura: sin DOM, sin azar, sin reloj. El texto que escribe el lector se
// valida antes en src/lib/validation.ts; esto protege al motor de un uso
// indebido desde el código.

import { comprobarEntero, comprobarLista, type TopesLista } from './lista-numeros.ts';

export class ErrorArbol extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorArbol';
  }
}

/**
 * Hasta 12 claves de 0 a 99 (decisiones T1 y T5 del Hito 7: con 3 cifras el nodo
 * crece y 12 ya no caben a 320 px). El HTML admitía 24 claves de 0 a 999.
 */
export const TOPES_ARBOL: TopesLista = { min: 0, max: 99, maxCantidad: 12, minCantidad: 1 };

/** Operaciones que se encadenan tras construir el árbol (los ejemplos del HTML usan hasta 4). */
export const MAX_OPERACIONES_ARBOL = 4;

/** Tope defensivo de pasos (con 12 claves y 4 operaciones, el peor caso no llega a 250). */
export const MAX_PASOS_ARBOL = 1000;

export const TIPOS_OPERACION = ['insertar', 'buscar', 'eliminar'] as const;
export type TipoOperacion = (typeof TIPOS_OPERACION)[number];

export const RECORRIDOS = ['preorden', 'inorden', 'postorden', 'niveles'] as const;
export type Recorrido = (typeof RECORRIDOS)[number];

export interface OperacionClave {
  readonly tipo: TipoOperacion;
  readonly clave: number;
}

export interface OperacionRecorrido {
  readonly tipo: 'recorrido';
  readonly orden: Recorrido;
}

/** Lo que se puede pedir en un árbol binario (ABB y AVL): con clave o un recorrido. */
export type OperacionBinaria = OperacionClave | OperacionRecorrido;

/**
 * Estado de un nodo en un paso (DESIGN.md §5; nunca solo color: el mensaje lo dice).
 * - `paso`: el nodo que se mira ahora (al bajar, al visitar en un recorrido).
 * - `nuevo`: el nodo recién creado, o la hoja que acaba de recibir la clave.
 * - `problema`: el que se va a eliminar, el desequilibrado (AVL), el desbordado
 *   o en subdesborde (B y B+).
 * - `mueve`: el sucesor que reemplaza, los nodos que rotan o se dividen, el
 *   hermano que presta y el padre por el que pasa la clave.
 * - `encontrado`: solo en una búsqueda que acierta («✓ encontrado»).
 * - `resultado`: cómo queda tras el cambio (el hijo que sube, la raíz del
 *   subárbol rotado, el padre que recibe la clave, el nodo fusionado).
 * - `visto`: ya escrito en un recorrido.
 */
export type EstadoNodo =
  'paso' | 'nuevo' | 'problema' | 'mueve' | 'encontrado' | 'resultado' | 'visto';

/** Estado de cada nodo marcado en un paso, por su id (los demás, sin estado). */
export type Estados = Readonly<Record<number, EstadoNodo>>;

export type Variables = Readonly<Record<string, number | string>>;

/**
 * Nombres de línea «función.nombre» («insertar.menor», «balancear.rotDer»): la
 * unidad los traduce a la línea real del .cpp (en el Hito 7, B). Agrupar por
 * función evita que «menor» de insertar se confunda con «menor» de eliminar.
 */
export type NombresLinea<T extends Readonly<Record<string, readonly string[]>>> = {
  [F in keyof T & string]: `${F}.${T[F][number]}`;
}[keyof T & string];

const error = (mensaje: string) => new ErrorArbol(mensaje);

/** Copia de las claves si cumplen los topes; si no, lanza ErrorArbol. */
export function comprobarClaves(entrada: unknown): number[] {
  return comprobarLista(entrada, TOPES_ARBOL, error);
}

/** Una clave suelta (la de una operación), de 0 a 99. */
export function comprobarClave(entrada: unknown): number {
  return comprobarEntero(entrada, TOPES_ARBOL.min, TOPES_ARBOL.max, error);
}

export function esObjetoPlano(v: unknown): v is Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/**
 * Lee una propiedad propia y de datos: nunca la heredada de un prototipo
 * manipulado ni un getter (que ejecutaría código ajeno al leerla).
 */
export function propia(o: Record<string, unknown>, nombre: string): unknown {
  const d = Object.getOwnPropertyDescriptor(o, nombre);
  return d && 'value' in d ? (d.value as unknown) : undefined;
}

/**
 * Copia limpia de la lista de operaciones. Solo los tipos de la lista blanca;
 * los recorridos, solo si el árbol los admite (`conRecorridos`).
 */
export function comprobarOperaciones(entrada: unknown, conRecorridos: true): OperacionBinaria[];
export function comprobarOperaciones(entrada: unknown, conRecorridos: false): OperacionClave[];
export function comprobarOperaciones(entrada: unknown, conRecorridos: boolean): OperacionBinaria[] {
  if (!Array.isArray(entrada)) throw error('Las operaciones deben ser una lista.');
  const lista: unknown[] = entrada;
  if (lista.length > MAX_OPERACIONES_ARBOL) {
    throw error(`Se admiten hasta ${String(MAX_OPERACIONES_ARBOL)} operaciones.`);
  }
  const copia: OperacionBinaria[] = [];
  // Se leen las posiciones 0 … largo − 1 (no el iterador, que un arreglo con
  // Symbol.iterator propio podría hacer infinito); un hueco llega como undefined.
  const largo = lista.length;
  for (let i = 0; i < largo; i++) {
    const op = lista[i];
    if (!esObjetoPlano(op)) throw error('Cada operación debe ser un objeto.');
    const tipo = propia(op, 'tipo');
    if (conRecorridos && tipo === 'recorrido') {
      const orden = propia(op, 'orden');
      const elegido = RECORRIDOS.find((r) => r === orden);
      if (elegido === undefined) throw error('Recorrido desconocido.');
      copia.push({ tipo: 'recorrido', orden: elegido });
      continue;
    }
    const t = TIPOS_OPERACION.find((x) => x === tipo);
    if (t === undefined) {
      throw error(
        tipo === 'recorrido'
          ? 'El árbol B y el B+ no tienen recorridos.'
          : 'Operación desconocida.',
      );
    }
    copia.push({ tipo: t, clave: comprobarClave(propia(op, 'clave')) });
  }
  return copia;
}

const NOMBRE_RECORRIDO: Readonly<Record<Recorrido, string>> = {
  preorden: 'Preorden',
  inorden: 'Inorden',
  postorden: 'Postorden',
  niveles: 'Por niveles',
};

const VERBO: Readonly<Record<TipoOperacion, string>> = {
  insertar: 'Insertar',
  buscar: 'Buscar',
  eliminar: 'Eliminar',
};

/** «Insertar 50», «Eliminar 20», «Preorden». */
export function etiquetaOperacion(op: OperacionBinaria): string {
  return op.tipo === 'recorrido'
    ? NOMBRE_RECORRIDO[op.orden]
    : `${VERBO[op.tipo]} ${String(op.clave)}`;
}

/** «[10, 20]». */
export const lista = (claves: readonly number[]): string => `[${claves.join(', ')}]`;

/** Un número con su signo, con el menos tipográfico: «+2», «0», «−1». */
export const conSigno = (n: number): string =>
  n > 0 ? `+${String(n)}` : n < 0 ? `−${String(-n)}` : '0';

/** «1 clave», «2 claves». */
export const cuentaClaves = (n: number): string => `${String(n)} ${n === 1 ? 'clave' : 'claves'}`;
