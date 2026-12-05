// Escenarios del simulador de memoria para el ejercicio «arreglo-copia» (Unidad 0):
// el programa real (main.cpp) con el objeto en la pila y sus enteros en el heap,
// el constructor de copia (copia profunda), operator=, la referencia «mismo» y los
// tres destructores al terminar; y la trampa de la copia superficial (sin
// constructor de copia propio, los dos objetos comparten el bloque y al final se
// libera dos veces).
//
// Las líneas del programa correcto son las del archivo; un test comprueba que
// cada una contiene lo que se espera.

import type { Escenario, Operacion } from '../memoria.ts';

export const CODIGO_ARREGLO_COPIA = {
  ejercicio: 'estructura-de-datos/00-bases/arreglo-copia',
  archivo: 'main.cpp',
  /** Tramo del archivo que se muestra (int main() … }). */
  desde: 25,
  hasta: 95,
  relleno: [
    { desde: 27, hasta: 36, resumen: 'lee n hasta que esté entre 1 y 10' },
    { desde: 42, hasta: 46, resumen: 'lee valor (si no hay más datos, termina)' },
    { desde: 56, hasta: 65, resumen: 'lee posicion hasta que sea válida en la copia' },
    { desde: 67, hasta: 70, resumen: 'lee nuevo (si no hay más datos, termina)' },
  ],
} as const;

/** «Tus datos»: los valores del arreglo (el tamaño es su cantidad). */
export const DATOS_ARREGLO_COPIA = {
  cantidad: 4,
  min: -999,
  max: 999,
  porDefecto: [5, 8, 3, 1] as const,
} as const;

/** La posición que se cambia en la copia y su valor nuevo (los del primer caso de prueba). */
export const CAMBIO_EN_COPIA = { posicion: 2, nuevo: 9 } as const;

/** Lo que debe contener cada línea usada por el programa correcto. */
export const LINEAS_ARREGLO_COPIA: Readonly<Record<number, string>> = {
  26: 'int n = 0;',
  28: 'leerEntero("Tamano del arreglo (1 a 10): ", n)',
  32: 'if (n >= 1 && n <= MAX_TAM) {',
  39: 'Arreglo original(n);',
  40: 'for (int i = 0; i < n; i++) {',
  41: 'int valor = 0;',
  42: 'leerEntero("Valor: ", valor)',
  47: 'original.asignar(i, valor);',
  48: '}',
  50: 'original.mostrar();',
  53: 'Arreglo copia = original;',
  54: 'int posicion = 0;',
  55: 'int nuevo = 0;',
  57: 'leerEntero("Posicion a cambiar en la copia: ", posicion)',
  61: 'if (copia.indiceValido(posicion)) {',
  66: 'copia.obtener(posicion)',
  67: 'leerEntero("Nuevo valor: ", nuevo)',
  71: 'copia.asignar(posicion, nuevo);',
  73: 'copia.mostrar();',
  75: 'original.mostrar();',
  77: 'original.intercambiar(0, n - 1);',
  79: 'original.mostrar();',
  82: 'Arreglo otro(1);',
  83: 'otro = copia;',
  85: 'otro.mostrar();',
  88: 'Arreglo& mismo = otro;',
  89: 'otro = mismo;',
  91: 'otro.mostrar();',
  94: 'return 0;',
  95: '}',
};

const lista = (valores: readonly number[]): string => valores.map(String).join(' ');

/** «5, 8, 3 y 1». */
const enumerar = (valores: readonly number[]): string => {
  const textos = valores.map(String);
  const ultimo = textos.pop();
  return textos.length === 0 ? (ultimo ?? '') : `${textos.join(', ')} y ${ultimo ?? ''}`;
};

/**
 * Un Arreglo con su bloque y el destructor que lo libera con delete[]. Los valores
 * se copian: el motor los lee al generar los pasos, después de que el escenario
 * siga cambiando sus propias listas.
 */
const arreglo = (
  linea: number,
  nombre: string,
  valores: readonly number[],
  agrupar: boolean,
): Operacion => ({
  op: 'objeto',
  linea,
  nombre,
  tipo: 'Arreglo',
  campos: [
    { nombre: 'datos', tipo: 'int*', nuevoArreglo: [...valores] },
    { nombre: 'tam', tipo: 'int', valor: { entero: valores.length } },
  ],
  destructor: { libera: 'datos', arreglo: true },
  agrupar,
});

/** El programa correcto con los valores ya validados. */
export function escenarioArregloCopia(datos: readonly number[]): Escenario {
  if (datos.length !== DATOS_ARREGLO_COPIA.cantidad) {
    throw new Error('escenarioArregloCopia: hacen falta exactamente cuatro valores.');
  }
  const n = datos.length;
  const { posicion, nuevo } = CAMBIO_EN_COPIA;
  const original = [...datos];
  const copia = [...datos];
  const ops: Operacion[] = [
    { op: 'declarar', linea: 26, nombre: 'n', tipo: 'int', valor: { entero: 0 } },
    { op: 'asignar', linea: 28, nombre: 'n', valor: { entero: n } },
    {
      op: 'nota',
      linea: 32,
      mensaje: `¿${String(n)} está entre 1 y 10? Sí: sale del ciclo con n = ${String(n)}.`,
    },
    arreglo(
      39,
      'original',
      Array.from({ length: n }, () => 0),
      true,
    ),
    {
      op: 'nota',
      linea: 39,
      mensaje: `original vive en la pila. Su constructor pone tam = ${String(n)}, pide ${String(n)} int al heap con new[] y los pone en 0; original.datos guarda la dirección del bloque.`,
    },
  ];
  original.forEach((valor, i) => {
    ops.push(
      i === 0
        ? { op: 'declarar', linea: 40, nombre: 'i', tipo: 'int', valor: { entero: 0 } }
        : { op: 'asignar', linea: 40, nombre: 'i', valor: { entero: i } },
      { op: 'declarar', linea: 41, nombre: 'valor', tipo: 'int', valor: { entero: 0 } },
      { op: 'asignar', linea: 42, nombre: 'valor', valor: { entero: valor } },
      { op: 'escribir', linea: 47, puntero: 'original.datos', indice: i, valor },
      { op: 'fuera', linea: 48, nombre: 'valor' },
    );
  });
  ops.push(
    { op: 'asignar', linea: 40, nombre: 'i', valor: { entero: n }, agrupar: true },
    { op: 'fuera', linea: 40, nombre: 'i', agrupar: true },
    {
      op: 'nota',
      linea: 40,
      mensaje: `i llega a ${String(n)}: ¿${String(n)} < ${String(n)}? No. El ciclo termina e i deja de existir.`,
    },
    { op: 'nota', linea: 50, mensaje: `Imprime «Original: ${lista(original)}».` },
    arreglo(53, 'copia', copia, true),
    {
      op: 'nota',
      linea: 53,
      mensaje: `Constructor de copia: copia pide su propio bloque y copia ${enumerar(copia)} uno por uno. original y copia ya no comparten nada.`,
    },
    { op: 'declarar', linea: 54, nombre: 'posicion', tipo: 'int', valor: { entero: 0 } },
    { op: 'declarar', linea: 55, nombre: 'nuevo', tipo: 'int', valor: { entero: 0 } },
    { op: 'asignar', linea: 57, nombre: 'posicion', valor: { entero: posicion } },
    {
      op: 'nota',
      linea: 61,
      mensaje: `¿${String(posicion)} es una posición válida de copia (0 a ${String(n - 1)})? Sí: sale del ciclo.`,
    },
    {
      op: 'nota',
      linea: 66,
      mensaje: `Imprime «Valor actual en la copia: ${String(copia[posicion])}».`,
    },
    { op: 'asignar', linea: 67, nombre: 'nuevo', valor: { entero: nuevo } },
    { op: 'escribir', linea: 71, puntero: 'copia.datos', indice: posicion, valor: nuevo },
  );
  copia[posicion] = nuevo;
  const primero = original[0] ?? 0;
  const ultimo = original[n - 1] ?? 0;
  ops.push(
    { op: 'nota', linea: 73, mensaje: `Imprime «Copia cambiada: ${lista(copia)}».` },
    {
      op: 'nota',
      linea: 75,
      mensaje: `Imprime «Original igual: ${lista(original)}»: el bloque de original no se tocó.`,
    },
    {
      op: 'escribir',
      linea: 77,
      puntero: 'original.datos',
      indice: 0,
      valor: ultimo,
      agrupar: true,
    },
    {
      op: 'escribir',
      linea: 77,
      puntero: 'original.datos',
      indice: n - 1,
      valor: primero,
      agrupar: true,
    },
    {
      op: 'nota',
      linea: 77,
      mensaje: `intercambiar(0, ${String(n - 1)}): aux guarda ${String(primero)}, el primero recibe ${String(ultimo)} y el último recibe ${String(primero)}.`,
    },
  );
  original[0] = ultimo;
  original[n - 1] = primero;
  ops.push(
    {
      op: 'nota',
      linea: 79,
      mensaje: `Imprime «Original con el primero y el ultimo intercambiados: ${lista(original)}».`,
    },
    arreglo(82, 'otro', [0], false),
    // operator=: Arreglo.cpp pide el bloque nuevo, copia y después libera el viejo. Aquí
    // se libera primero porque el campo es el único que guarda la dirección vieja; el
    // grupo solo muestra el estado final (el heap no reutiliza direcciones, así que el
    // bloque nuevo tiene la misma dirección en los dos órdenes) y la nota cuenta el orden real.
    { op: 'liberar', linea: 83, puntero: 'otro.datos', arreglo: true, agrupar: true },
    { op: 'nuevoArreglo', linea: 83, nombre: 'otro.datos', valores: [...copia], agrupar: true },
    {
      op: 'asignar',
      linea: 83,
      nombre: 'otro.tam',
      valor: { variable: 'copia.tam' },
      agrupar: true,
    },
    {
      op: 'nota',
      linea: 83,
      mensaje: `otro ya existe, así que se usa operator=: pide un bloque nuevo, copia ${enumerar(copia)}, libera con delete[] el bloque viejo de otro y guarda en otro.datos la dirección nueva.`,
    },
    { op: 'nota', linea: 85, mensaje: `Imprime «Otro despues de otro = copia: ${lista(copia)}».` },
    { op: 'declarar', linea: 88, nombre: 'mismo', tipo: 'Arreglo&', valor: { variable: 'otro' } },
    {
      op: 'nota',
      linea: 89,
      mensaje:
        'otro = mismo: mismo es otro, así que dentro de operator= this == &otro y no se copia nada.',
    },
    {
      op: 'nota',
      linea: 91,
      mensaje: `Imprime «Otro despues de asignarse a si mismo: ${lista(copia)}».`,
    },
    {
      op: 'nota',
      linea: 94,
      mensaje:
        'return 0: main termina. Al cerrar la llave corren los destructores, en orden inverso.',
    },
    { op: 'volver', linea: 95 },
  );
  return { lineas: CODIGO_ARREGLO_COPIA.hasta, funcion: 'main', operaciones: ops };
}

/** Trampa: la clase sin constructor de copia propio (código propio de la trampa). */
export const CODIGO_COPIA_SUPERFICIAL = [
  '// Arreglo SIN constructor de copia ni operator= propios',
  'Arreglo original(3);',
  'original.asignar(0, 5);',
  'Arreglo copia = original;    // copia campo a campo: el mismo bloque',
  'copia.asignar(0, 1);         // cambia también el de original',
  'return 0;                    // dos destructores, un solo bloque',
  '}',
] as const;

export function escenarioCopiaSuperficial(): Escenario {
  return {
    lineas: CODIGO_COPIA_SUPERFICIAL.length,
    funcion: 'main',
    operaciones: [
      {
        op: 'nota',
        linea: 1,
        mensaje: 'Sin constructor de copia propio, C++ pone uno que copia cada campo tal cual.',
      },
      arreglo(2, 'original', [0, 0, 0], false),
      { op: 'escribir', linea: 3, puntero: 'original.datos', indice: 0, valor: 5 },
      {
        op: 'declarar',
        linea: 4,
        nombre: 'copia',
        tipo: 'Arreglo',
        valor: { variable: 'original' },
      },
      { op: 'escribir', linea: 5, puntero: 'copia.datos', indice: 0, valor: 1 },
      {
        op: 'nota',
        linea: 5,
        mensaje: 'original.datos apunta al mismo bloque: original también ve el 1.',
      },
      {
        op: 'nota',
        linea: 6,
        mensaje: 'main termina: cada objeto corre su destructor sobre el mismo bloque.',
      },
      { op: 'volver', linea: 7 },
    ],
  };
}
