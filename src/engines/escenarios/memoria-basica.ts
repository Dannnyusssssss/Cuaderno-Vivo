// Escenarios del simulador de memoria para el ejercicio «memoria-basica» (Unidad 0):
// - «memoria-basica»: main.cpp línea por línea (x en la pila, un int suelto en el
//   heap con new, escribir a través de p, delete y NULL, new[] con basura, el
//   ciclo que lo llena, delete[]).
// - «aritmetica»: mostrarArreglo de Memoria.cpp, que recorre v + i; cada vuelta lee
//   un elemento y dice su dirección. Mover la barra del simulador es mover i.
//
// Las líneas son las de los archivos; un test comprueba que cada una contiene lo
// que se espera y que lo que «imprimen» está en la salida esperada del ejercicio.

import { DIRECCIONES, type Escenario, type Operacion } from '../memoria.ts';

export const EJERCICIO_MEMORIA_BASICA = 'estructura-de-datos/00-bases/memoria-basica';

export const CODIGO_MEMORIA_BASICA = {
  ejercicio: EJERCICIO_MEMORIA_BASICA,
  archivo: 'main.cpp',
  /** int main() … } */
  desde: 28,
  hasta: 62,
  relleno: [{ desde: 30, hasta: 39, resumen: 'lee x hasta que esté entre -1000 y 1000' }],
} as const;

export const CODIGO_ARITMETICA = {
  ejercicio: EJERCICIO_MEMORIA_BASICA,
  archivo: 'Memoria.cpp',
  /** void mostrarArreglo(int* v, int n) { … } */
  desde: 6,
  hasta: 12,
} as const;

/** «Tus datos»: x (como en el programa, de -1000 a 1000). */
export const DATOS_MEMORIA_BASICA = {
  cantidad: 1,
  min: -1000,
  max: 1000,
  porDefecto: [5] as const,
} as const;

/** Cuántos enteros pide main con new[] (TAM en main.cpp). */
export const TAM = 4;

export const LINEAS_MEMORIA_BASICA: Readonly<Record<number, string>> = {
  28: 'int main() {',
  29: 'int x = 0;',
  31: 'leerEntero("Valor de x (-1000 a 1000): ", x)',
  35: 'if (x >= -MAX_ABS && x <= MAX_ABS) {',
  43: 'int* p = new int(x);',
  44: 'cout << "*p = " << *p << endl;',
  46: '*p = *p * 2;',
  47: 'cout << "x = " << x << ", *p = " << *p << endl;',
  49: 'delete p;',
  50: 'p = NULL;',
  53: 'int* v = new int[TAM];',
  54: 'for (int i = 0; i < TAM; i++) {',
  55: '*(v + i) = x + i;',
  57: 'mostrarArreglo(v, TAM);',
  59: 'delete[] v;',
  60: 'v = NULL;',
  61: 'return 0;',
  62: '}',
};

export const LINEAS_ARITMETICA: Readonly<Record<number, string>> = {
  6: 'void mostrarArreglo(int* v, int n) {',
  7: 'for (int i = 0; i < n; i++) {',
  9: 'cout << "v + " << i << ": " << *(v + i);',
  10: 'cout << "  (" << i * sizeof(int) << " bytes despues de v)" << endl;',
  12: '}',
};

/** Lo que debe contener cada línea de main.cpp que cita la nota de «aritmetica». */
export const LINEAS_MAIN_ARITMETICA: Readonly<Record<number, string>> = {
  53: 'int* v = new int[TAM];',
  56: '}',
  57: 'mostrarArreglo(v, TAM);',
  59: 'delete[] v;',
};

const leerX = (datos: readonly number[], quien: string): number => {
  const [x] = datos;
  if (datos.length !== DATOS_MEMORIA_BASICA.cantidad || x === undefined) {
    throw new Error(`${quien}: hace falta exactamente un dato.`);
  }
  return x;
};

/** El ciclo `for (int i = 0; i < n; i++)`: i nace en la primera vuelta y muere al salir. */
const vueltas = (
  linea: number,
  cuerpo: (i: number) => Operacion[],
  cierre: string,
): Operacion[] => {
  const ops: Operacion[] = [];
  for (let i = 0; i < TAM; i++) {
    ops.push(
      i === 0
        ? { op: 'declarar', linea, nombre: 'i', tipo: 'int', valor: { entero: 0 } }
        : { op: 'asignar', linea, nombre: 'i', valor: { entero: i } },
      ...cuerpo(i),
    );
  }
  ops.push(
    { op: 'asignar', linea, nombre: 'i', valor: { entero: TAM }, agrupar: true },
    { op: 'fuera', linea, nombre: 'i', agrupar: true },
    {
      op: 'nota',
      linea,
      mensaje: `i llega a ${String(TAM)}: ¿${String(TAM)} < ${String(TAM)}? No. ${cierre}`,
    },
  );
  return ops;
};

const valoresDe = (x: number): number[] => Array.from({ length: TAM }, (_, i) => x + i);

/** «5, 6, 7 y 8». */
const enumerar = (valores: readonly number[]): string => {
  const textos = valores.map(String);
  const ultimo = textos.pop();
  return textos.length === 0 ? (ultimo ?? '') : `${textos.join(', ')} y ${ultimo ?? ''}`;
};

/** main.cpp con x ya validado. */
export function escenarioMemoriaBasica(datos: readonly number[]): Escenario {
  const x = leerX(datos, 'escenarioMemoriaBasica');
  const ops: Operacion[] = [
    { op: 'declarar', linea: 29, nombre: 'x', tipo: 'int', valor: { entero: 0 } },
    { op: 'asignar', linea: 31, nombre: 'x', valor: { entero: x } },
    {
      op: 'nota',
      linea: 35,
      mensaje: `¿${String(x)} está entre ${String(DATOS_MEMORIA_BASICA.min)} y ${String(DATOS_MEMORIA_BASICA.max)}? Sí: sale del ciclo con x = ${String(x)}.`,
    },
    { op: 'nuevoEntero', linea: 43, nombre: 'p', valor: { variable: 'x' } },
    { op: 'leer', linea: 44, puntero: 'p' },
    { op: 'escribir', linea: 46, puntero: 'p', valor: x * 2 },
    {
      op: 'nota',
      linea: 47,
      mensaje: `Imprime «x = ${String(x)}, *p = ${String(x * 2)}»: x sigue igual; solo cambió el int del heap.`,
    },
    { op: 'liberar', linea: 49, puntero: 'p', arreglo: false },
    { op: 'asignar', linea: 50, nombre: 'p', valor: { nulo: true } },
    {
      op: 'nuevoArreglo',
      linea: 53,
      nombre: 'v',
      valores: Array.from({ length: TAM }, () => null),
      agrupar: true,
    },
    {
      op: 'nota',
      linea: 53,
      mensaje: `new[] reserva ${String(TAM)} int seguidos en el heap y v guarda la dirección del primero. new[] no los limpia: tienen basura (?) hasta que el ciclo los llena.`,
    },
    ...vueltas(
      54,
      (i) => [{ op: 'escribir', linea: 55, puntero: 'v', indice: i, valor: x + i }],
      'El ciclo termina e i deja de existir.',
    ),
    {
      op: 'nota',
      linea: 57,
      mensaje: `mostrarArreglo(v, TAM) recorre v + 0 … v + ${String(TAM - 1)} e imprime ${enumerar(valoresDe(x))}, cada uno con sus bytes desde v.`,
    },
    { op: 'liberar', linea: 59, puntero: 'v', arreglo: true },
    { op: 'asignar', linea: 60, nombre: 'v', valor: { nulo: true } },
    {
      op: 'nota',
      linea: 61,
      mensaje:
        'return 0: cada new tuvo su delete y cada new[] su delete[]; no queda memoria pendiente.',
    },
    { op: 'volver', linea: 62 },
  ];
  return { lineas: CODIGO_MEMORIA_BASICA.hasta, funcion: 'main', operaciones: ops };
}

/** mostrarArreglo de Memoria.cpp, con el v de main ya lleno. */
export function escenarioAritmetica(datos: readonly number[]): Escenario {
  const x = leerX(datos, 'escenarioAritmetica');
  const valores = valoresDe(x);
  const ops: Operacion[] = [
    // Estado de main antes de la llamada: se muestra junto, en un solo paso.
    { op: 'nuevoArreglo', linea: 6, nombre: 'v', valores, agrupar: true },
    {
      op: 'nota',
      linea: 6,
      mensaje: `main ya tiene v, que apunta a ${String(TAM)} int seguidos en el heap con ${enumerar(valores)} (main.cpp, líneas 53 a 56), y en la línea 57 llama a mostrarArreglo(v, TAM).`,
    },
    {
      op: 'llamar',
      linea: 6,
      funcion: 'mostrarArreglo',
      parametros: [
        { nombre: 'v', tipo: 'int*', valor: { variable: 'v' } },
        { nombre: 'n', tipo: 'int', valor: { entero: TAM } },
      ],
    },
    ...vueltas(
      7,
      (i) => [
        { op: 'leer', linea: 9, puntero: 'v', indice: i },
        {
          op: 'nota',
          linea: 10,
          mensaje: `Imprime «v + ${String(i)}: ${String(x + i)}  (${String(i * DIRECCIONES.bytesEntero)} bytes despues de v)».`,
        },
      ],
      'El recorrido termina.',
    ),
    { op: 'volver', linea: 12 },
    {
      op: 'nota',
      linea: 12,
      mensaje:
        'De vuelta en main: v sigue apuntando al arreglo; main lo libera con delete[] en la línea 59.',
    },
  ];
  return { lineas: CODIGO_ARITMETICA.hasta, funcion: 'main', operaciones: ops };
}
