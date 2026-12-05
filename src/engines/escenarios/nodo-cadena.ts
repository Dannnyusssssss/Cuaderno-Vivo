// Escenarios del simulador de memoria para el ejercicio «nodo-cadena» (Unidad 0):
// el programa real (main.cpp, el mismo que compila check-cpp) y dos trampas para
// «¿Y si me equivoco?»: olvidar el delete y liberar dos veces.
//
// Las líneas del escenario correcto son las del archivo; un test comprueba que
// cada una contiene lo que se espera, así el escenario no se desfasa del código.

import type { Escenario, Operacion } from '../memoria.ts';

/** Ejercicio y archivo cuyo código muestra el escenario correcto. */
export const CODIGO_NODO_CADENA = {
  ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
  archivo: 'main.cpp',
  /** Tramo del archivo que se muestra (int main() … }). */
  desde: 33,
  hasta: 68,
  relleno: [
    { desde: 37, hasta: 42, resumen: 'lee a, b y c (si faltan datos, termina sin crear nodos)' },
  ],
} as const;

/** «Tus datos»: los tres enteros que se leen. */
export const DATOS_NODO_CADENA = {
  cantidad: 3,
  min: 0,
  max: 999,
  porDefecto: [5, 8, 3] as const,
} as const;

/**
 * Lo que debe contener cada línea usada por el escenario correcto (lo comprueba
 * un test contra el archivo real).
 */
export const LINEAS_NODO_CADENA: Readonly<Record<number, string>> = {
  34: 'int a = 0;',
  35: 'int b = 0;',
  36: 'int c = 0;',
  37: 'leerEntero("Dato del primer nodo',
  38: 'leerEntero("Dato del tercer nodo',
  45: 'Nodo* primero = new Nodo(a);',
  46: 'Nodo* segundo = new Nodo(b);',
  47: 'Nodo* tercero = new Nodo(c);',
  50: 'primero->setSig(segundo);',
  51: 'segundo->setSig(tercero);',
  54: 'mostrarCadena(primero);',
  57: 'Nodo* aux = primero;',
  58: 'while (aux != NULL)',
  59: 'Nodo* siguiente = aux->getSig();',
  60: 'delete aux;',
  61: 'aux = siguiente;',
  62: '}',
  63: 'primero = NULL;',
  64: 'segundo = NULL;',
  65: 'tercero = NULL;',
  67: 'return 0;',
  68: '}',
};

const nodo = (linea: number, nombre: string, dato: string): Operacion => ({
  op: 'nuevo',
  linea,
  nombre,
  tipo: 'Nodo',
  campos: [
    { nombre: 'dato', valor: { variable: dato } },
    { nombre: 'sig', valor: { nulo: true } },
  ],
});

/** El programa correcto con tres datos ya validados. */
export function escenarioNodoCadena(datos: readonly number[]): Escenario {
  const [a, b, c] = datos;
  if (
    datos.length !== DATOS_NODO_CADENA.cantidad ||
    a === undefined ||
    b === undefined ||
    c === undefined
  ) {
    throw new Error('escenarioNodoCadena: hacen falta exactamente tres datos.');
  }
  const ops: Operacion[] = [
    { op: 'declarar', linea: 34, nombre: 'a', tipo: 'int', valor: { entero: 0 } },
    { op: 'declarar', linea: 35, nombre: 'b', tipo: 'int', valor: { entero: 0 } },
    { op: 'declarar', linea: 36, nombre: 'c', tipo: 'int', valor: { entero: 0 } },
    { op: 'asignar', linea: 37, nombre: 'a', valor: { entero: a } },
    { op: 'asignar', linea: 37, nombre: 'b', valor: { entero: b } },
    { op: 'asignar', linea: 38, nombre: 'c', valor: { entero: c } },
    nodo(45, 'primero', 'a'),
    nodo(46, 'segundo', 'b'),
    nodo(47, 'tercero', 'c'),
    { op: 'campo', linea: 50, puntero: 'primero', campo: 'sig', valor: { variable: 'segundo' } },
    { op: 'campo', linea: 51, puntero: 'segundo', campo: 'sig', valor: { variable: 'tercero' } },
    {
      op: 'nota',
      linea: 54,
      mensaje: `mostrarCadena recorre los nodos desde primero e imprime ${String(a)} -> ${String(b)} -> ${String(c)} -> NULL.`,
    },
    { op: 'declarar', linea: 57, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'primero' } },
  ];
  // El ciclo de liberación, desenrollado: una vuelta por nodo.
  const datosDeNodos = [a, b, c];
  datosDeNodos.forEach((dato, i) => {
    ops.push(
      {
        op: 'nota',
        linea: 58,
        mensaje: `¿aux != NULL? Sí: aux apunta al nodo con dato ${String(dato)}.`,
      },
      {
        op: 'declarar',
        linea: 59,
        nombre: 'siguiente',
        tipo: 'Nodo*',
        valor: { campo: 'sig', de: 'aux' },
      },
      { op: 'liberar', linea: 60, puntero: 'aux', arreglo: false },
      { op: 'asignar', linea: 61, nombre: 'aux', valor: { variable: 'siguiente' } },
      { op: 'fuera', linea: 62, nombre: 'siguiente' },
    );
    if (i === datosDeNodos.length - 1) {
      ops.push({
        op: 'nota',
        linea: 58,
        mensaje: '¿aux != NULL? No: aux vale NULL y el ciclo termina.',
      });
    }
  });
  ops.push(
    { op: 'asignar', linea: 63, nombre: 'primero', valor: { nulo: true } },
    { op: 'asignar', linea: 64, nombre: 'segundo', valor: { nulo: true } },
    { op: 'asignar', linea: 65, nombre: 'tercero', valor: { nulo: true } },
    {
      op: 'nota',
      linea: 67,
      mensaje: 'return 0: main termina sin errores y sin memoria pendiente.',
    },
    { op: 'volver', linea: 68 },
  );
  return { lineas: 68, funcion: 'main', operaciones: ops };
}

/** Trampa 1: falta el ciclo que libera los nodos (código propio de la trampa). */
export const CODIGO_SIN_DELETE = [
  'Nodo* primero = new Nodo(5);',
  'Nodo* segundo = new Nodo(8);',
  'primero->setSig(segundo);',
  '// Falta el ciclo que libera los nodos con delete.',
  'primero = NULL;',
  'segundo = NULL;',
  'return 0;',
] as const;

export function escenarioSinDelete(): Escenario {
  const nuevo = (linea: number, nombre: string, dato: number): Operacion => ({
    op: 'nuevo',
    linea,
    nombre,
    tipo: 'Nodo',
    campos: [
      { nombre: 'dato', valor: { entero: dato } },
      { nombre: 'sig', valor: { nulo: true } },
    ],
  });
  return {
    lineas: CODIGO_SIN_DELETE.length,
    funcion: 'main',
    operaciones: [
      nuevo(1, 'primero', 5),
      nuevo(2, 'segundo', 8),
      { op: 'campo', linea: 3, puntero: 'primero', campo: 'sig', valor: { variable: 'segundo' } },
      {
        op: 'nota',
        linea: 4,
        mensaje: 'Aquí debería ir el ciclo que hace delete de cada nodo, y no está.',
      },
      { op: 'asignar', linea: 5, nombre: 'primero', valor: { nulo: true } },
      { op: 'asignar', linea: 6, nombre: 'segundo', valor: { nulo: true } },
      {
        op: 'nota',
        linea: 7,
        mensaje: 'main termina con dos bloques en el heap que nadie puede liberar.',
      },
    ],
  };
}

/** Trampa 2: dos punteros al mismo nodo y delete por los dos. */
export const CODIGO_DOBLE_DELETE = [
  'Nodo* p = new Nodo(5);',
  'Nodo* q = p;     // q apunta al mismo nodo',
  'delete p;',
  'delete q;        // otra vez el mismo bloque',
  'return 0;',
] as const;

export function escenarioDobleDelete(): Escenario {
  return {
    lineas: CODIGO_DOBLE_DELETE.length,
    funcion: 'main',
    operaciones: [
      {
        op: 'nuevo',
        linea: 1,
        nombre: 'p',
        tipo: 'Nodo',
        campos: [
          { nombre: 'dato', valor: { entero: 5 } },
          { nombre: 'sig', valor: { nulo: true } },
        ],
      },
      { op: 'declarar', linea: 2, nombre: 'q', tipo: 'Nodo*', valor: { variable: 'p' } },
      { op: 'liberar', linea: 3, puntero: 'p', arreglo: false },
      { op: 'liberar', linea: 4, puntero: 'q', arreglo: false },
      {
        op: 'nota',
        linea: 5,
        mensaje: 'En un programa real, esto puede romper el heap o cerrar el programa.',
      },
    ],
  };
}
