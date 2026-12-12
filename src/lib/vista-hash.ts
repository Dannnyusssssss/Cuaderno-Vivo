// Qué se dibuja en un paso de la tabla hash (DESIGN.md §5, «Tabla hash»; 2.3).
// Lógica pura compartida por el build (CasillasHash.astro, EscenaHash.astro) y la
// isla (islands/hash.ts), para que los dos codifiquen igual cada estado. Nada
// depende solo del color: la casilla del paso lleva filete grueso; la ya probada
// (sondeo lineal), filete discontinuo y la prueba escrita a la derecha («1.ª
// prueba · ocupada»); el nodo o la clave del paso, resaltador, filete y negrita;
// la encontrada, contorno grueso y «✓ encontrado» escrito. La línea de variables
// trae el factor de carga α = n / m.

import {
  EJEMPLO_HASH,
  TAMANOS_TABLA,
  TOPES_HASH,
  type LineaHash,
  type MetodoHash,
  type PasoHash,
  type TamanoTabla,
} from '../engines/hash.ts';
import { validarEnteroConSigno, validarListaEnteros, validarTamanoTabla } from './validation.ts';

/** Los estados de la casilla en el CSS (styles/ordenacion.css). */
export type EstadoCasilla = 'normal' | 'activa' | 'probada';

export interface NodoVista {
  readonly valor: number;
  /** 'paso': el nodo o la clave de este paso; 'encontrado': la clave buscada. */
  readonly marca: 'paso' | 'encontrado' | null;
}

export interface CasillaVista {
  readonly numero: number;
  readonly estado: EstadoCasilla;
  /** Encadenamiento: los nodos de la cabeza al final. Sondeo: la clave, o ninguno si está libre. */
  readonly nodos: readonly NodoVista[];
  /** A la derecha de la caja: «2.ª prueba · ocupada», «✓ encontrado» o nada. */
  readonly nota: string | null;
}

export interface VistaHash {
  readonly metodo: MetodoHash;
  readonly casillas: readonly CasillaVista[];
  /** «n = 6 · m = 7 · α = n / m = 6 / 7 ≈ 0,86». */
  readonly variables: string;
  /** Texto de la tabla para el lector de pantalla (el aria-label de la lista). */
  readonly descripcion: string;
}

export const LEYENDA_HASH: Readonly<Record<MetodoHash, readonly string[]>> = {
  encadenamiento: [
    'filete grueso: la casilla de este paso',
    'resaltador: el nodo de este paso',
    'contorno grueso y «✓ encontrado»: el nodo encontrado',
    'cada nodo nuevo entra por la cabeza (queda primero)',
  ],
  sondeo: [
    'filete grueso: la casilla de este paso',
    'filete discontinuo: casilla ya probada (la prueba va escrita)',
    'resaltador: la clave de este paso',
    'contorno grueso y «✓ encontrado»: la clave encontrada',
  ],
};

export interface EjemploHash {
  readonly nombre: string;
  readonly m: TamanoTabla;
  readonly claves: readonly number[];
  readonly buscada: number;
}

/**
 * Pastillas de «Ejemplos:». La primera es el ejemplo de clase del motor; «No
 * está» termina sin encontrarla. Encadenamiento: «12 en una casilla» (m = 11, doce
 * múltiplos de 11 de tres cifras: una sola cadena larga). Sondeo lineal: «Tabla
 * llena», el escenario de error (seis claves para cinco casillas).
 */
export const EJEMPLOS_HASH: Readonly<Record<MetodoHash, readonly EjemploHash[]>> = {
  encadenamiento: [
    { nombre: 'Ejemplo de clase', ...EJEMPLO_HASH },
    { nombre: 'No está', m: 7, claves: EJEMPLO_HASH.claves, buscada: 29 },
    {
      nombre: '12 en una casilla',
      m: 11,
      claves: [121, 242, 363, 484, 605, 726, 847, 968, 132, 253, 374, 495],
      buscada: 121,
    },
  ],
  sondeo: [
    { nombre: 'Ejemplo de clase', ...EJEMPLO_HASH },
    { nombre: 'No está', m: 7, claves: EJEMPLO_HASH.claves, buscada: 29 },
    { nombre: 'Tabla llena', m: 5, claves: [0, 5, 10, 15, 20, 25], buscada: 3 },
  ],
};

export interface DatosHash {
  readonly claves: readonly number[];
  readonly m: TamanoTabla;
  readonly x: number;
}

/** Qué campo de «Tus datos» falló: es el que la isla marca con aria-invalid. */
export type CampoHash = 'claves' | 'tamano' | 'buscada';

export type ResultadoDatosHash =
  | { readonly ok: true; readonly valor: DatosHash }
  | { readonly ok: false; readonly error: string; readonly campo: CampoHash };

/**
 * Valida los tres campos en el orden en que se ven: las claves (TOPES_HASH), el
 * tamaño m (solo los de la lista blanca, aunque el selector se haya manipulado) y
 * la clave que se busca. Devuelve el primer error y de qué campo es.
 */
export function validarDatosHash(
  claves: unknown,
  tamano: unknown,
  buscada: unknown,
): ResultadoDatosHash {
  const lista = validarListaEnteros(claves, TOPES_HASH);
  if (!lista.ok) return { ok: false, error: lista.error, campo: 'claves' };
  const m = validarTamanoTabla(tamano, TAMANOS_TABLA);
  if (!m.ok) return { ok: false, error: `Tamaño m: ${m.error}`, campo: 'tamano' };
  const x = validarEnteroConSigno(buscada, TOPES_HASH.min, TOPES_HASH.max);
  if (!x.ok) return { ok: false, error: `Buscar x: ${x.error}`, campo: 'buscada' };
  return { ok: true, valor: { claves: lista.valor, m: m.valor, x: x.valor } };
}

/** Con sondeo lineal y más claves que casillas, las que sobran no entran: se avisa. */
export function avisoHash(metodo: MetodoHash, m: number, claves: readonly number[]): string {
  if (metodo !== 'sondeo' || claves.length <= m) return '';
  const sobran = claves.length - m;
  return `Hay ${String(claves.length)} claves y m = ${String(m)} casillas: con sondeo lineal la tabla se llena y ${sobran === 1 ? 'la última no entra' : `las últimas ${String(sobran)} no entran`}.`;
}

/** Los pasos de la búsqueda (las pruebas son «no es», no «ocupada»). */
const DE_BUSQUEDA: ReadonlySet<LineaHash> = new Set(['busca', 'salta', 'vacio', 'ret', 'fin']);

/** «α = n / m = 6 / 7 ≈ 0,86»; con «=» si el cociente es exacto con dos decimales. */
export function factorDeCarga(n: number, m: number): string {
  const redondo = Math.round((n / m) * 100) / 100;
  const exacto = Math.round(redondo * m * 100) === n * 100;
  const texto = String(redondo).replace('.', ',');
  return `α = n / m = ${String(n)} / ${String(m)} ${exacto ? '=' : '≈'} ${texto}`;
}

/** Lo que se dibuja en un paso de la tabla hash de `m` casillas. */
export function vistaHash(metodo: MetodoHash, paso: PasoHash, m: number): VistaHash {
  const busqueda = DE_BUSQUEDA.has(paso.linea);
  const marcaDe = (k: number, i: number): NodoVista['marca'] => {
    if (k !== paso.activa || i !== paso.nodo) return null;
    return paso.encontrada === k ? 'encontrado' : 'paso';
  };
  const casillas = Array.from({ length: m }, (_, k): CasillaVista => {
    const prueba = paso.probadas.indexOf(k);
    const estado: EstadoCasilla =
      k === paso.activa ? 'activa' : prueba !== -1 ? 'probada' : 'normal';
    const valores =
      metodo === 'encadenamiento'
        ? (paso.listas[k] ?? [])
        : [paso.casillas[k] ?? null].filter((v): v is number => v !== null);
    const nota =
      paso.encontrada === k
        ? '✓ encontrado'
        : prueba !== -1
          ? `${String(prueba + 1)}.ª prueba · ${busqueda ? 'no es' : 'ocupada'}`
          : null;
    return {
      numero: k,
      estado,
      nodos: valores.map((valor, i) => ({ valor, marca: marcaDe(k, i) })),
      nota,
    };
  });

  const n = casillas.reduce((total, c) => total + c.nodos.length, 0);
  const variables = `n = ${String(n)} · m = ${String(m)} · ${factorDeCarga(n, m)}`;

  const partes = [
    `Tabla de ${String(m)} casillas por ${metodo === 'encadenamiento' ? 'encadenamiento' : 'sondeo lineal'}, con ${String(n)} ${n === 1 ? 'clave' : 'claves'}.`,
  ];
  if (paso.encontrada !== null) {
    partes.push(`Encontrada en la casilla ${String(paso.encontrada)}.`);
  } else if (paso.activa !== null) {
    partes.push(`Casilla de este paso: ${String(paso.activa)}.`);
  }
  if (paso.probadas.length > 0) {
    partes.push(`Ya probadas: ${paso.probadas.join(', ')}.`);
  }
  return { metodo, casillas, variables, descripcion: partes.join(' ') };
}
