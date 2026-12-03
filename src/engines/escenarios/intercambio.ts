// Escenarios del simulador de memoria para el ejercicio «intercambio» (Unidad 0):
// las tres funciones de Intercambio.cpp (por valor, por referencia y por puntero).
// Cada variante muestra solo su función; las variables de main que se pasan (xv e
// yv, xr e yr, xp e yp, como en main.cpp) ya están en la pila al empezar, y una
// nota lo dice. Al volver, otra nota compara lo que quedó en main.
//
// Las líneas son las del archivo; un test comprueba que cada una contiene lo que
// se espera (y que las líneas de main.cpp citadas en las notas son las de la llamada).

import type { Escenario, Operacion } from '../memoria.ts';

export const EJERCICIO_INTERCAMBIO = 'estructura-de-datos/00-bases/intercambio';

export type FormaIntercambio = 'valor' | 'referencia' | 'puntero';

/** «Tus datos»: x e y. */
export const DATOS_INTERCAMBIO = {
  cantidad: 2,
  min: -999,
  max: 999,
  porDefecto: [3, 8] as const,
} as const;

interface Forma {
  readonly funcion: string;
  /** Tramo de Intercambio.cpp que se muestra (la función entera). */
  readonly desde: number;
  readonly hasta: number;
  /** Nombres en main.cpp y las líneas donde se declaran y se llama. */
  readonly x: string;
  readonly y: string;
  readonly lineasMain: readonly [number, number, number];
}

export const FORMAS_INTERCAMBIO: Readonly<Record<FormaIntercambio, Forma>> = {
  valor: {
    funcion: 'intercambiarValor',
    desde: 4,
    hasta: 10,
    x: 'xv',
    y: 'yv',
    lineasMain: [39, 40, 41],
  },
  referencia: {
    funcion: 'intercambiarReferencia',
    desde: 12,
    hasta: 17,
    x: 'xr',
    y: 'yr',
    lineasMain: [45, 46, 47],
  },
  puntero: {
    funcion: 'intercambiarPuntero',
    desde: 19,
    hasta: 29,
    x: 'xp',
    y: 'yp',
    lineasMain: [51, 52, 53],
  },
};

/** Lo que debe contener cada línea de Intercambio.cpp que usan los escenarios. */
export const LINEAS_INTERCAMBIO: Readonly<Record<number, string>> = {
  4: 'void intercambiarValor(int a, int b) {',
  7: 'int aux = a;',
  8: 'a = b;',
  9: 'b = aux;',
  10: '}',
  12: 'void intercambiarReferencia(int& a, int& b) {',
  14: 'int aux = a;',
  15: 'a = b;',
  16: 'b = aux;',
  17: '}',
  19: 'void intercambiarPuntero(int* a, int* b) {',
  21: 'if (a == NULL || b == NULL) {',
  26: 'int aux = *a;',
  27: '*a = *b;',
  28: '*b = aux;',
  29: '}',
};

/** Lo que debe contener cada línea de main.cpp que citan las notas. */
export const LINEAS_MAIN_INTERCAMBIO: Readonly<Record<number, string>> = {
  39: 'int xv = x;',
  40: 'int yv = y;',
  41: 'intercambiarValor(xv, yv);',
  45: 'int xr = x;',
  46: 'int yr = y;',
  47: 'intercambiarReferencia(xr, yr);',
  51: 'int xp = x;',
  52: 'int yp = y;',
  53: 'intercambiarPuntero(&xp, &yp);',
};

/** Una de las tres funciones con dos datos ya validados. */
export function escenarioIntercambio(forma: FormaIntercambio, datos: readonly number[]): Escenario {
  const [x, y] = datos;
  if (datos.length !== DATOS_INTERCAMBIO.cantidad || x === undefined || y === undefined) {
    throw new Error('escenarioIntercambio: hacen falta exactamente dos datos.');
  }
  const f = FORMAS_INTERCAMBIO[forma];
  const [lx, ly, llamada] = f.lineasMain;
  const entrada = f.desde;
  const tipo = forma === 'valor' ? 'int' : forma === 'referencia' ? 'int&' : 'int*';
  const argumento = (nombre: string) =>
    forma === 'puntero' ? { direccionDe: nombre } : { variable: nombre };
  const args = forma === 'puntero' ? `&${f.x}, &${f.y}` : `${f.x}, ${f.y}`;

  const ops: Operacion[] = [
    // Estado de main antes de la llamada: se muestra junto, en un solo paso.
    {
      op: 'declarar',
      linea: entrada,
      nombre: f.x,
      tipo: 'int',
      valor: { entero: x },
      agrupar: true,
    },
    {
      op: 'declarar',
      linea: entrada,
      nombre: f.y,
      tipo: 'int',
      valor: { entero: y },
      agrupar: true,
    },
    {
      op: 'nota',
      linea: entrada,
      mensaje: `main ya guarda ${f.x} = ${String(x)} e ${f.y} = ${String(y)} (main.cpp, líneas ${String(lx)} y ${String(ly)}) y en la línea ${String(llamada)} llama a ${f.funcion}(${args}).`,
    },
    {
      op: 'llamar',
      linea: entrada,
      funcion: f.funcion,
      parametros: [
        { nombre: 'a', tipo, valor: argumento(f.x) },
        { nombre: 'b', tipo, valor: argumento(f.y) },
      ],
    },
  ];

  if (forma === 'puntero') {
    ops.push(
      {
        op: 'nota',
        linea: 21,
        mensaje: `¿a == NULL o b == NULL? No: a guarda la dirección de ${f.x} y b la de ${f.y}, así que sigue.`,
      },
      { op: 'declarar', linea: 26, nombre: 'aux', tipo: 'int', valor: { apuntado: 'a' } },
      { op: 'escribir', linea: 27, puntero: 'a', valor: y },
      { op: 'escribir', linea: 28, puntero: 'b', valor: x },
      { op: 'volver', linea: 29 },
      {
        op: 'nota',
        linea: 29,
        mensaje: `De vuelta en main: ${f.x} vale ${String(y)} e ${f.y} vale ${String(x)}. La función cambió lo que había en esas direcciones.`,
      },
    );
  } else {
    const l = f.desde + (forma === 'valor' ? 3 : 2);
    ops.push(
      { op: 'declarar', linea: l, nombre: 'aux', tipo: 'int', valor: { variable: 'a' } },
      { op: 'asignar', linea: l + 1, nombre: 'a', valor: { variable: 'b' } },
      { op: 'asignar', linea: l + 2, nombre: 'b', valor: { variable: 'aux' } },
      { op: 'volver', linea: f.hasta },
      {
        op: 'nota',
        linea: f.hasta,
        mensaje:
          forma === 'valor'
            ? `De vuelta en main: ${f.x} sigue en ${String(x)} e ${f.y} en ${String(y)}. El intercambio se hizo sobre las copias a y b, que ya no existen.`
            : `De vuelta en main: ${f.x} vale ${String(y)} e ${f.y} vale ${String(x)}. a y b eran otros nombres de ${f.x} e ${f.y}.`,
      },
    );
  }
  return { lineas: f.hasta, funcion: 'main', operaciones: ops };
}
