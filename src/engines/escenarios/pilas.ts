// Escenarios del simulador de memoria de la Unidad 1.4 (pilas; DOMAIN.md §3 y §6):
// - «pila-estatica»: apilar y desapilar de PilaEstatica.cpp (el arreglo datos
//   dentro del objeto, con tope y las celdas que quedan fuera), y la trampa de
//   apilar sin mirar si está llena (desbordamiento).
// - «pila-dinamica»: apilar y desapilar de PilaDinamica.cpp (nodos en el heap), y
//   la trampa de mover tope antes de guardar aux (se libera el nodo equivocado:
//   tope queda colgante y la cima, en fuga).
// - «factorial-pila»: factorialRecursivo (un marco por llamada) junto a
//   factorialConPila (la misma cuenta con una PilaEstatica explícita), de
//   Factorial.cpp.
//
// El objeto pila vive en el marco de main y el método recibe this con su
// dirección: dentro del método, datos, tope y cantidad son los campos de ese
// objeto. desapilar recibe valor por referencia a la x de main. La pila de
// partida se arma antes de la llamada, agrupada en el paso de la llamada (no es
// código que se muestre). Las líneas son las del archivo real; un test comprueba
// que cada una contiene lo que se espera. Los textos con números salen de los
// datos (y del modelo de pila), nunca a mano.
//
// Fuera de los escenarios, a propósito: la pila vacía al desapilar y la llena al
// apilar en el programa correcto (las ramas `return false`), porque «tus datos»
// siempre arman 3 datos para que el dibujo muestre la cima con vecinos. Esos
// bordes se ven en los Estudios de cada .cpp y los prueban los casos del C++
// (pila-estatica caso 2 y 3, pila-dinamica caso 2); la pila llena es la trampa.

import { ErrorEscenario, type Escenario, type Operacion } from '../memoria.ts';
import {
  apilarDinamica,
  apilarEstatica,
  contenidoEstatica,
  desapilarDinamica,
  desapilarEstatica,
  pilaEstaticaVacia,
  type PilaEstatica,
} from '../estructuras/pila.ts';
import type { DatosVariante, PausaPrediccion } from './index.ts';

export const EJERCICIO_PILA_ESTATICA = 'estructura-de-datos/1-4-pilas/pila-estatica';
export const EJERCICIO_PILA_DINAMICA = 'estructura-de-datos/1-4-pilas/pila-dinamica';
export const EJERCICIO_FACTORIAL_PILA = 'estructura-de-datos/1-4-pilas/factorial-pila';

/** MAX_PILA de PilaEstatica.h (un test lo compara con el archivo). */
export const CAPACIDAD_PILA = 5;
/** MAX_N de Factorial.h: con 5 lugares se apilan n, n - 1, ..., 2. */
export const MAX_N_FACTORIAL = CAPACIDAD_PILA + 1;

/** Rango de los datos en «tus datos» (cortos para que las celdas quepan a 320 px). */
export const TOPES_PILAS = { min: -99, max: 99 } as const;

const rango = (nombre: string) => ({ nombre, min: TOPES_PILAS.min, max: TOPES_PILAS.max });
/** Lo que se apiló antes, del fondo a la cima. */
const TRES_DATOS = [rango('fondo'), rango('medio'), rango('cima')] as const;

/** Tres datos apilados (del fondo a la cima) y el valor que se apila. */
export const DATOS_PILA_APILAR: DatosVariante = {
  cantidad: 4,
  min: TOPES_PILAS.min,
  max: TOPES_PILAS.max,
  porDefecto: [5, 8, 3, 7],
  porValor: [...TRES_DATOS, rango('valor')],
};

/** Tres datos apilados (del fondo a la cima): desapilar saca la cima. */
export const DATOS_PILA_DESAPILAR: DatosVariante = {
  cantidad: 3,
  min: TOPES_PILAS.min,
  max: TOPES_PILAS.max,
  porDefecto: [5, 8, 3],
  porValor: [...TRES_DATOS],
};

/** n de 0 a MAX_N (6). */
export const DATOS_FACTORIAL_PILA: DatosVariante = {
  cantidad: 1,
  min: 0,
  max: MAX_N_FACTORIAL,
  porDefecto: [4],
  porValor: [{ nombre: 'n', min: 0, max: MAX_N_FACTORIAL }],
};

/** Tramos de los archivos que muestra cada variante (el método o la función entera). */
export const CODIGO_APILAR_ESTATICA = {
  ejercicio: EJERCICIO_PILA_ESTATICA,
  archivo: 'PilaEstatica.cpp',
  desde: 22,
  hasta: 29,
} as const;
export const CODIGO_DESAPILAR_ESTATICA = {
  ejercicio: EJERCICIO_PILA_ESTATICA,
  archivo: 'PilaEstatica.cpp',
  desde: 31,
  hasta: 39,
} as const;
export const CODIGO_APILAR_DINAMICA = {
  ejercicio: EJERCICIO_PILA_DINAMICA,
  archivo: 'PilaDinamica.cpp',
  desde: 24,
  hasta: 30,
} as const;
export const CODIGO_DESAPILAR_DINAMICA = {
  ejercicio: EJERCICIO_PILA_DINAMICA,
  archivo: 'PilaDinamica.cpp',
  desde: 32,
  hasta: 43,
} as const;
export const CODIGO_FACTORIAL_RECURSIVO = {
  ejercicio: EJERCICIO_FACTORIAL_PILA,
  archivo: 'Factorial.cpp',
  desde: 4,
  hasta: 14,
} as const;
export const CODIGO_FACTORIAL_CON_PILA = {
  ejercicio: EJERCICIO_FACTORIAL_PILA,
  archivo: 'Factorial.cpp',
  desde: 16,
  hasta: 34,
} as const;

/** Lo que debe contener cada línea usada (lo comprueba un test contra el archivo real). */
export const LINEAS_PILA_ESTATICA: Readonly<Record<number, string>> = {
  22: 'bool PilaEstatica::apilar(int valor) {',
  23: 'if (estaLlena()) {',
  26: 'tope++;',
  27: '*(datos + tope) = valor;                // datos[tope] = valor;',
  28: 'return true;',
  29: '}',
  31: 'bool PilaEstatica::desapilar(int& valor) {',
  32: 'if (estaVacia()) {',
  35: 'valor = *(datos + tope);                // valor = datos[tope];',
  37: 'tope--;',
  38: 'return true;',
  39: '}',
};

export const LINEAS_PILA_DINAMICA: Readonly<Record<number, string>> = {
  24: 'void PilaDinamica::apilar(int valor) {',
  25: 'Nodo* nuevo = new Nodo(valor);',
  27: 'nuevo->setSig(tope);',
  28: 'tope = nuevo;',
  29: 'cantidad++;',
  30: '}',
  32: 'bool PilaDinamica::desapilar(int& valor) {',
  33: 'if (estaVacia()) {',
  37: 'Nodo* aux = tope;',
  38: 'valor = aux->getDato();',
  39: 'tope = tope->getSig();',
  40: 'delete aux;',
  41: 'cantidad--;',
  42: 'return true;',
  43: '}',
};

export const LINEAS_FACTORIAL_PILA: Readonly<Record<number, string>> = {
  4: 'int factorialRecursivo(int n) {',
  5: 'if (n < 0 || n > MAX_N) {',
  9: 'if (n <= 1) {',
  10: 'return 1;',
  13: 'return n * factorialRecursivo(n - 1);',
  14: '}',
  16: 'int factorialConPila(int n) {',
  17: 'if (n < 0 || n > MAX_N) {',
  20: 'PilaEstatica pila;',
  23: 'while (n > 1) {',
  24: 'pila.apilar(n);',
  25: 'n--;',
  26: '}',
  28: 'int resultado = 1;',
  29: 'int valor = 0;',
  30: 'while (pila.desapilar(valor)) {',
  31: 'resultado = resultado * valor;',
  33: 'return resultado;',
  34: '}',
};

/** Línea de main.cpp de factorial-pila que llama a cada función (a donde vuelve). */
export const LLAMADAS_MAIN_FACTORIAL = { recursivo: 37, conPila: 38 } as const;

// ---------------------------------------------------------------------------
// Ayudas

/** Comprueba la cantidad y los rangos de «tus datos» (la isla ya los validó: defensa en profundidad). */
function comprobarDatos(datos: readonly number[], def: DatosVariante, quien: string): number[] {
  if (datos.length !== def.cantidad) {
    throw new ErrorEscenario(`${quien}: hacen falta ${String(def.cantidad)} datos.`);
  }
  return datos.map((d, i) => {
    const r = def.porValor?.[i] ?? { min: def.min, max: def.max };
    if (!Number.isSafeInteger(d) || d < r.min || d > r.max) {
      throw new ErrorEscenario(`${quien}: dato fuera de rango.`);
    }
    // -0 pasa los rangos; se guarda como 0 para que el dibujo y el texto digan lo mismo.
    return d === 0 ? 0 : d;
  });
}

/** El dato i, ya comprobado: si faltara (otra `cantidad`), el escenario falla en vez de inventar un 0. */
function dato(datos: readonly number[], i: number): number {
  const d = datos[i];
  if (d === undefined) throw new ErrorEscenario(`Falta el dato ${String(i + 1)} del escenario.`);
  return d;
}

/** «3 8 5» de la cima al fondo (como mostrar), o «(vacía)». */
export function textoPila(fondoACima: readonly number[]): string {
  return fondoACima.length === 0
    ? '(vacía)'
    : [...fondoACima]
        .reverse()
        .map((d) => String(d))
        .join(' ');
}

const agrupado = (op: Operacion): Operacion => ({ ...op, agrupar: true });

/** Una operación del modelo que tiene que salir bien (si no, el escenario está mal escrito). */
function estadoDe<T>(r: { readonly ok: boolean; readonly estado?: T }): T {
  if (!r.ok || r.estado === undefined)
    throw new ErrorEscenario('El modelo de pila no pudo hacer la operación.');
  return r.estado;
}

/** La PilaEstatica del modelo con estos datos apilados, del fondo a la cima. */
function estaticaCon(datos: readonly number[]): PilaEstatica {
  let p = pilaEstaticaVacia(CAPACIDAD_PILA);
  for (const d of datos) p = estadoDe(apilarEstatica(p, d));
  return p;
}

/** El objeto pila de main: PilaEstatica con estas celdas y este tope (antes de la llamada). */
function objetoEstatica(linea: number, p: PilaEstatica): Operacion {
  return agrupado({
    op: 'objeto',
    linea,
    nombre: 'pila',
    tipo: 'PilaEstatica',
    campos: [
      { nombre: 'datos', tipo: 'int', arreglo: CAPACIDAD_PILA, valores: p.datos, vista: 'pila' },
      { nombre: 'tope', tipo: 'int', valor: { entero: p.tope } },
    ],
  });
}

/** PilaDinamica pila; con estos datos apilados (del fondo a la cima), antes de la llamada. */
function prepararDinamica(linea: number, fondoACima: readonly number[]): Operacion[] {
  const ops: Operacion[] = [
    {
      op: 'objeto',
      linea,
      nombre: 'pila',
      tipo: 'PilaDinamica',
      campos: [
        { nombre: 'tope', tipo: 'Nodo*', valor: { nulo: true } },
        { nombre: 'cantidad', tipo: 'int', valor: { entero: 0 } },
      ],
    },
  ];
  // De la cima al fondo: la cima recibe la primera dirección del heap, así el
  // dibujo se lee de arriba abajo como mostrar (3, 8, 5) y las flechas bajan.
  [...fondoACima].reverse().forEach((d, i) => {
    ops.push({
      op: 'nuevo',
      linea,
      nombre: 'tmp',
      tipo: 'Nodo',
      campos: [
        { nombre: 'dato', valor: { entero: d } },
        { nombre: 'sig', valor: { nulo: true } },
      ],
    });
    if (i === 0) {
      ops.push(
        { op: 'asignar', linea, nombre: 'pila.tope', valor: { variable: 'tmp' } },
        { op: 'declarar', linea, nombre: 'fin', tipo: 'Nodo*', valor: { variable: 'tmp' } },
      );
    } else {
      ops.push(
        { op: 'campo', linea, puntero: 'fin', campo: 'sig', valor: { variable: 'tmp' } },
        { op: 'asignar', linea, nombre: 'fin', valor: { variable: 'tmp' } },
      );
    }
  });
  ops.push(
    { op: 'asignar', linea, nombre: 'pila.cantidad', valor: { entero: fondoACima.length } },
    { op: 'fuera', linea, nombre: 'tmp' },
    { op: 'fuera', linea, nombre: 'fin' },
  );
  return ops.map(agrupado);
}

/** int x = 0; en main: desapilar(x) la recibe por referencia como valor. */
const declararX = (linea: number): Operacion =>
  agrupado({ op: 'declarar', linea, nombre: 'x', tipo: 'int', valor: { entero: 0 } });

const llamada = (
  linea: number,
  funcion: string,
  tipoThis: string,
  parametro?: { nombre: 'valor'; porReferencia: boolean; valor: number },
): Operacion => ({
  op: 'llamar',
  linea,
  funcion,
  parametros: [
    { nombre: 'this', tipo: tipoThis, valor: { direccionDe: 'pila' } },
    ...(parametro === undefined
      ? []
      : [
          parametro.porReferencia
            ? { nombre: 'valor', tipo: 'int&', valor: { variable: 'x' } }
            : { nombre: 'valor', tipo: 'int', valor: { entero: parametro.valor } },
        ]),
  ],
});

// ---------------------------------------------------------------------------
// Pila estática

/** apilar(valor) con 3 datos apilados: tope sube y la celda nueva guarda el valor. */
export function escenarioApilarEstatica(entrada: readonly number[]): Escenario {
  const d = comprobarDatos(entrada, DATOS_PILA_APILAR, 'apilar');
  const datos = [dato(d, 0), dato(d, 1), dato(d, 2)];
  const v = dato(d, 3);
  const antes = estaticaCon(datos);
  const queda = estadoDe(apilarEstatica(antes, v));
  const ops: Operacion[] = [
    objetoEstatica(22, antes),
    llamada(22, 'apilar', 'PilaEstatica*', { nombre: 'valor', porReferencia: false, valor: v }),
    {
      op: 'nota',
      linea: 23,
      mensaje: `¿estaLlena()? tope es ${String(antes.tope)} y la última celda es la ${String(CAPACIDAD_PILA - 1)}: no, hay lugar.`,
    },
    { op: 'asignar', linea: 26, nombre: 'tope', valor: { entero: queda.tope } },
    { op: 'escribir', linea: 27, puntero: 'datos', indice: queda.tope, valor: v },
    {
      op: 'nota',
      linea: 28,
      mensaje: `return true: la pila queda ${textoPila(contenidoEstatica(queda))} (de la cima al fondo). Nada se movió: solo subió tope.`,
    },
    { op: 'volver', linea: 29 },
  ];
  return { lineas: CODIGO_APILAR_ESTATICA.hasta, funcion: 'main', operaciones: ops };
}

/** desapilar(x) con 3 datos apilados: valor recibe la cima y tope baja; la celda sigue escrita. */
export function escenarioDesapilarEstatica(entrada: readonly number[]): Escenario {
  const datos = comprobarDatos(entrada, DATOS_PILA_DESAPILAR, 'desapilar');
  const antes = estaticaCon(datos);
  const r = desapilarEstatica(antes);
  const queda = estadoDe(r);
  if (!r.ok) throw new ErrorEscenario('El modelo de pila no pudo desapilar.');
  const cima = r.valor;
  const ops: Operacion[] = [
    declararX(31),
    objetoEstatica(31, antes),
    llamada(31, 'desapilar', 'PilaEstatica*', { nombre: 'valor', porReferencia: true, valor: 0 }),
    {
      op: 'nota',
      linea: 32,
      mensaje: `¿estaVacia()? tope es ${String(antes.tope)}, no -1: hay algo que sacar.`,
    },
    {
      op: 'asignar',
      linea: 35,
      nombre: 'valor',
      valor: { apuntado: 'datos', indice: antes.tope },
    },
    { op: 'asignar', linea: 37, nombre: 'tope', valor: { entero: queda.tope } },
    {
      op: 'nota',
      linea: 38,
      mensaje: `return true: x de main vale ${String(cima)} y la pila queda ${textoPila(contenidoEstatica(queda))}. El ${String(cima)} sigue escrito en datos[${String(antes.tope)}], pero ya no cuenta: el próximo apilar lo pisa.`,
    },
    { op: 'volver', linea: 39 },
  ];
  return { lineas: CODIGO_DESAPILAR_ESTATICA.hasta, funcion: 'main', operaciones: ops };
}

/** La trampa: apilar sin preguntar si está llena. */
export const CODIGO_SIN_ESTA_LLENA: readonly string[] = [
  'bool PilaEstatica::apilar(int valor) {',
  '    // MAL: no pregunta si la pila esta llena.',
  '    tope++;',
  '    *(datos + tope) = valor;                // datos[tope] = valor;',
  '    return true;',
  '}',
];

/** Con la pila llena (5 datos), apilar(6) sin el if: tope pasa a 5 y datos[5] no existe. */
export function escenarioSinEstaLlena(): Escenario {
  const datos = [1, 2, 3, 4, 5];
  const llena = estaticaCon(datos);
  const ops: Operacion[] = [
    objetoEstatica(1, llena),
    llamada(1, 'apilar', 'PilaEstatica*', { nombre: 'valor', porReferencia: false, valor: 6 }),
    agrupado({ op: 'asignar', linea: 3, nombre: 'tope', valor: { entero: CAPACIDAD_PILA } }),
    {
      op: 'nota',
      linea: 3,
      mensaje: `tope++: tope pasa a ${String(CAPACIDAD_PILA)}. La pila ya estaba llena (tope era ${String(CAPACIDAD_PILA - 1)}, la última celda) y, sin el if, nadie lo revisó.`,
    },
    { op: 'escribir', linea: 4, puntero: 'datos', indice: CAPACIDAD_PILA, valor: 6 },
    {
      op: 'nota',
      linea: 5,
      mensaje: `return true dice que salió bien, pero el 6 se escribió fuera del arreglo, sobre memoria de otra cosa, y tope quedó en ${String(CAPACIDAD_PILA)}. Corrección: primero if (estaLlena()) return false;`,
    },
    { op: 'volver', linea: 6 },
  ];
  return { lineas: CODIGO_SIN_ESTA_LLENA.length, funcion: 'main', operaciones: ops };
}

/** Pausas de desapilar de la estática (antes de tomar la cima y antes de bajar tope). */
export const PAUSAS_DESAPILAR_ESTATICA: readonly PausaPrediccion[] = [
  {
    linea: 35,
    pregunta: '¿Qué valor recibe valor, que es la x de main?',
    opciones: [
      {
        texto: 'El de datos[tope], la cima: el último que entró',
        porque:
          'Correcto: tope es el índice de la cima. Y como valor es una referencia, escribir en valor es escribir en la x de main.',
      },
      {
        texto: 'El de datos[0], el primero que entró',
        porque:
          'datos[0] es el fondo. Una pila saca primero lo último que entró: la celda de tope.',
      },
      {
        texto: 'Ninguno: valor es una copia y main no ve el cambio',
        porque:
          'valor es int&, una referencia a la x de main: no es una copia. Lo que se escribe en valor llega a x.',
      },
    ],
    correcta: 0,
  },
  {
    linea: 37,
    pregunta: 'Después de tope--, ¿qué pasa con la celda de la cima?',
    opciones: [
      {
        texto: 'Se borra y queda en 0',
        porque:
          'Nadie escribe un 0: tope-- solo cambia el número de tope. El dato sigue escrito en su celda.',
      },
      {
        texto: 'Sigue escrita, pero queda fuera de la pila',
        porque:
          'Correcto: la pila es lo que va de datos[0] a datos[tope]. La celda vieja ya no cuenta y el próximo apilar la pisa.',
      },
      {
        texto: 'Los datos se corren un lugar hacia abajo',
        porque:
          'Nada se mueve: en una pila solo cambia tope. Correr los datos sería O(n), y apilar y desapilar son O(1).',
      },
    ],
    correcta: 1,
  },
];

// ---------------------------------------------------------------------------
// Pila dinámica

/** apilar(valor) con 3 nodos: el nuevo se engancha sobre la cima y pasa a ser la cima. */
export function escenarioApilarDinamica(entrada: readonly number[]): Escenario {
  const d = comprobarDatos(entrada, DATOS_PILA_APILAR, 'apilar');
  const datos = [dato(d, 0), dato(d, 1), dato(d, 2)];
  const v = dato(d, 3);
  const queda = estadoDe(apilarDinamica({ datos }, v)).datos;
  const ops: Operacion[] = [
    ...prepararDinamica(24, datos),
    llamada(24, 'apilar', 'PilaDinamica*', { nombre: 'valor', porReferencia: false, valor: v }),
    {
      op: 'nuevo',
      linea: 25,
      nombre: 'nuevo',
      tipo: 'Nodo',
      campos: [
        { nombre: 'dato', valor: { variable: 'valor' } },
        { nombre: 'sig', valor: { nulo: true } },
      ],
    },
    { op: 'campo', linea: 27, puntero: 'nuevo', campo: 'sig', valor: { variable: 'tope' } },
    { op: 'asignar', linea: 28, nombre: 'tope', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 29, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 30,
      mensaje: `La pila queda ${textoPila(queda)} (de la cima al fondo): el ${String(v)} entró arriba sin recorrer nada. Una pila con nodos no se llena: solo pide memoria al heap.`,
    },
    { op: 'volver', linea: 30 },
  ];
  return { lineas: CODIGO_APILAR_DINAMICA.hasta, funcion: 'main', operaciones: ops };
}

/** desapilar(x) con 3 nodos: aux guarda la cima, tope baja, se libera aux. */
export function escenarioDesapilarDinamica(entrada: readonly number[]): Escenario {
  const datos = comprobarDatos(entrada, DATOS_PILA_DESAPILAR, 'desapilar');
  const r = desapilarDinamica({ datos });
  const queda = estadoDe(r).datos;
  if (!r.ok) throw new ErrorEscenario('El modelo de pila no pudo desapilar.');
  const cima = r.valor;
  const ops: Operacion[] = [
    declararX(32),
    ...prepararDinamica(32, datos),
    llamada(32, 'desapilar', 'PilaDinamica*', { nombre: 'valor', porReferencia: true, valor: 0 }),
    { op: 'nota', linea: 33, mensaje: '¿estaVacia()? No: tope no es NULL.' },
    { op: 'declarar', linea: 37, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'tope' } },
    { op: 'asignar', linea: 38, nombre: 'valor', valor: { campo: 'dato', de: 'aux' } },
    { op: 'asignar', linea: 39, nombre: 'tope', valor: { campo: 'sig', de: 'tope' } },
    { op: 'liberar', linea: 40, puntero: 'aux', arreglo: false },
    { op: 'asignar', linea: 41, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 42,
      mensaje: `return true: x de main vale ${String(cima)} y la pila queda ${textoPila(queda)}. aux queda colgante, pero muere al salir.`,
    },
    { op: 'volver', linea: 43 },
  ];
  return { lineas: CODIGO_DESAPILAR_DINAMICA.hasta, funcion: 'main', operaciones: ops };
}

/** La trampa: mover tope antes de guardar la cima en aux. */
export const CODIGO_TOPE_ANTES_QUE_AUX: readonly string[] = [
  'bool PilaDinamica::desapilar(int& valor) {',
  '    if (estaVacia()) {',
  '        return false;',
  '    }',
  '    // MAL: tope baja antes de guardar la cima...',
  '    tope = tope->getSig();',
  '    // ...y aux ya no apunta a la cima, sino al de abajo.',
  '    Nodo* aux = tope;',
  '    valor = aux->getDato();',
  '    delete aux;',
  '    cantidad--;',
  '    return true;',
  '}',
];

/** Con la pila 3 8 5 (cima primero): se pierde el 3 y se libera el 8, que sigue en la pila. */
export function escenarioTopeAntesQueAux(): Escenario {
  const datos = [5, 8, 3];
  const ops: Operacion[] = [
    declararX(1),
    ...prepararDinamica(1, datos),
    llamada(1, 'desapilar', 'PilaDinamica*', { nombre: 'valor', porReferencia: true, valor: 0 }),
    { op: 'nota', linea: 2, mensaje: '¿estaVacia()? No: tope apunta al 3.' },
    agrupado({ op: 'asignar', linea: 6, nombre: 'tope', valor: { campo: 'sig', de: 'tope' } }),
    {
      op: 'nota',
      linea: 6,
      mensaje:
        'tope baja al 8. Era el único puntero que llegaba al 3: el 3 quedó sin nadie que lo apunte. Ya es una fuga.',
    },
    { op: 'declarar', linea: 8, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'tope' } },
    { op: 'asignar', linea: 9, nombre: 'valor', valor: { campo: 'dato', de: 'aux' } },
    agrupado({ op: 'liberar', linea: 10, puntero: 'aux', arreglo: false }),
    {
      op: 'nota',
      linea: 10,
      mensaje:
        'delete aux libera el 8, que seguía en la pila: tope apunta a un bloque liberado (colgante) y x recibió el 8 en vez del 3. El próximo mostrar o desapilar lee memoria que ya no es suya.',
    },
    { op: 'asignar', linea: 11, nombre: 'cantidad', valor: { entero: datos.length - 1 } },
    {
      op: 'nota',
      linea: 12,
      mensaje: `cantidad dice ${String(datos.length - 1)}, pero se perdió el 3 y el 8 está liberado. Corrección: primero Nodo* aux = tope; y después tope = tope->getSig();`,
    },
    { op: 'volver', linea: 13 },
  ];
  return { lineas: CODIGO_TOPE_ANTES_QUE_AUX.length, funcion: 'main', operaciones: ops };
}

/** Pausas de desapilar de la dinámica (antes de guardar aux y antes del delete). */
export const PAUSAS_DESAPILAR_DINAMICA: readonly PausaPrediccion[] = [
  {
    linea: 37,
    pregunta: '¿Por qué se guarda la cima en aux antes de mover tope?',
    opciones: [
      {
        texto: 'Porque después hay que liberarla y tope ya no la apuntará',
        porque:
          'Correcto: cuando tope baje al de abajo, aux será el único puntero a la cima. Sin aux, no habría cómo hacer el delete.',
      },
      {
        texto: 'Porque tope es const y no se puede cambiar',
        porque:
          'tope no es const: apilar y desapilar lo cambian. aux hace falta para no perder la dirección de la cima.',
      },
      {
        texto: 'Da lo mismo el orden: aux y tope son el mismo puntero',
        porque:
          'aux es otra variable con la misma dirección. Si tope se mueve primero, aux copiaría al de abajo y la cima quedaría en fuga.',
      },
    ],
    correcta: 0,
  },
  {
    linea: 40,
    pregunta: 'Después de delete aux, ¿qué hay en tope?',
    opciones: [
      {
        texto: 'NULL, porque delete limpia los punteros',
        porque:
          'delete no cambia ningún puntero: libera el bloque. tope ya había bajado al de abajo en la línea anterior.',
      },
      {
        texto: 'La dirección del nodo liberado: tope queda colgante',
        porque:
          'Ese es aux, no tope. tope bajó antes del delete, así que apunta a un nodo que sigue vivo.',
      },
      {
        texto: 'La dirección del nodo de abajo, que sigue vivo',
        porque:
          'Correcto: tope bajó antes del delete. Se liberó solo la cima vieja, a la que ya solo apuntaba aux.',
      },
    ],
    correcta: 2,
  },
];

// ---------------------------------------------------------------------------
// Factorial: la pila de llamadas junto a una pila explícita

function comprobarN(entrada: readonly number[]): number {
  return dato(comprobarDatos(entrada, DATOS_FACTORIAL_PILA, 'factorial'), 0);
}

/** factorialRecursivo(n): un marco por llamada, hasta el caso base; al volver, cada uno multiplica. */
export function escenarioFactorialRecursivo(entrada: readonly number[]): Escenario {
  const n = comprobarN(entrada);
  const ops: Operacion[] = [];
  for (let k = n; ; k--) {
    ops.push({
      op: 'llamar',
      linea: 4,
      funcion: 'factorialRecursivo',
      etiqueta: `factorialRecursivo(${String(k)})`,
      vuelveA: k === n ? LLAMADAS_MAIN_FACTORIAL.recursivo : 13,
      parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: k } }],
    });
    if (k === n) {
      ops.push({
        op: 'nota',
        linea: 5,
        mensaje: `¿n < 0 || n > MAX_N? No: ${String(n)} está entre 0 y ${String(MAX_N_FACTORIAL)}.`,
      });
    }
    const rangoYa = k === n ? '' : `n = ${String(k)} pasa la revisión de la línea 5. `;
    if (k <= 1) {
      ops.push({
        op: 'nota',
        linea: 9,
        mensaje: `${rangoYa}¿n <= 1? Sí: es el caso base. Aquí la pila de llamadas deja de crecer: hay ${String(n - k + 1)} ${n - k + 1 === 1 ? 'marco' : 'marcos'} encima de main.`,
      });
      break;
    }
    ops.push({
      op: 'nota',
      linea: 9,
      mensaje: `${rangoYa}¿n <= 1? No. Para ${String(k)} · factorialRecursivo(${String(k - 1)}) primero hay que llamar: este marco espera en la pila.`,
    });
  }
  let acumulado = 1;
  for (let k = Math.min(n, 1); k <= n; k++) {
    if (k <= 1) {
      ops.push({ op: 'devolver', linea: 10, valor: { entero: 1 } });
    } else {
      const recibido = acumulado;
      acumulado = k * recibido;
      ops.push({
        op: 'devolver',
        linea: 13,
        valor: { entero: acumulado },
        mensaje: `factorialRecursivo(${String(k)}) recibe ${String(recibido)} y hace ${String(k)} · ${String(recibido)} = ${String(acumulado)}. Lo devuelve.`,
      });
    }
    ops.push({ op: 'volver', linea: k <= 1 ? 10 : 13 });
  }
  ops.push({
    op: 'nota',
    linea: 14,
    mensaje: `main recibe ${String(acumulado)} y escribe factorialRecursivo(${String(n)}) = ${String(acumulado)}. Cada marco guardó su n mientras esperaba: esa es la pila que factorialConPila arma a mano.`,
  });
  return { lineas: CODIGO_FACTORIAL_RECURSIVO.hasta, funcion: 'main', operaciones: ops };
}

/** factorialConPila(n): apila n, n - 1, ..., 2 en una PilaEstatica y al desapilar multiplica. */
export function escenarioFactorialConPila(entrada: readonly number[]): Escenario {
  const n = comprobarN(entrada);
  let p = pilaEstaticaVacia(CAPACIDAD_PILA);
  const ops: Operacion[] = [
    {
      op: 'llamar',
      linea: 16,
      funcion: 'factorialConPila',
      parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: n } }],
    },
    {
      op: 'nota',
      linea: 17,
      mensaje: `¿n < 0 || n > MAX_N? No: ${String(n)} está entre 0 y ${String(MAX_N_FACTORIAL)}.`,
    },
    {
      op: 'objeto',
      linea: 20,
      nombre: 'pila',
      tipo: 'PilaEstatica',
      campos: [
        { nombre: 'datos', tipo: 'int', arreglo: CAPACIDAD_PILA, vista: 'pila' },
        { nombre: 'tope', tipo: 'int', valor: { entero: -1 } },
      ],
    },
  ];
  // Bajada: se apila cada k > 1, como cada llamada recursiva apila su marco.
  for (let k = n; k > 1; k--) {
    p = estadoDe(apilarEstatica(p, k));
    ops.push(
      { op: 'nota', linea: 23, mensaje: `¿n > 1? ${String(k)} > 1: sí, se apila.` },
      agrupado({ op: 'asignar', linea: 24, nombre: 'pila.tope', valor: { entero: p.tope } }),
      agrupado({ op: 'escribir', linea: 24, puntero: 'pila.datos', indice: p.tope, valor: k }),
      {
        op: 'nota',
        linea: 24,
        mensaje: `pila.apilar(${String(k)}): tope pasa a ${String(p.tope)} y datos[${String(p.tope)}] guarda ${String(k)}, como el marco de factorialRecursivo(${String(k)}).`,
      },
      { op: 'asignar', linea: 25, nombre: 'n', valor: { entero: k - 1 } },
    );
  }
  const apilados = contenidoEstatica(p);
  ops.push(
    {
      op: 'nota',
      linea: 23,
      mensaje:
        apilados.length === 0
          ? `¿n > 1? ${String(Math.min(n, 1))} > 1: no. No se apiló nada: ${String(n)}! vale 1.`
          : `¿n > 1? 1 > 1: no. Termina la bajada: en la pila, de la cima al fondo, ${textoPila(apilados)}.`,
    },
    { op: 'declarar', linea: 28, nombre: 'resultado', tipo: 'int', valor: { entero: 1 } },
    { op: 'declarar', linea: 29, nombre: 'valor', tipo: 'int', valor: { entero: 0 } },
  );
  // Subida: se desapila y se multiplica, como cada marco al volver.
  let resultado = 1;
  for (;;) {
    const r = desapilarEstatica(p);
    if (!r.ok) break;
    const indice = p.tope;
    p = r.estado;
    const anterior = resultado;
    resultado *= r.valor;
    ops.push(
      agrupado({
        op: 'asignar',
        linea: 30,
        nombre: 'valor',
        valor: { apuntado: 'pila.datos', indice },
      }),
      agrupado({ op: 'asignar', linea: 30, nombre: 'pila.tope', valor: { entero: p.tope } }),
      {
        op: 'nota',
        linea: 30,
        mensaje: `pila.desapilar(valor): sale el ${String(r.valor)}, la cima, y tope baja a ${String(p.tope)}. Sale primero el último que entró, como vuelve primero la última llamada.`,
      },
      agrupado({
        op: 'asignar',
        linea: 31,
        nombre: 'resultado',
        valor: { entero: resultado },
      }),
      {
        op: 'nota',
        linea: 31,
        mensaje: `resultado = ${String(anterior)} · ${String(r.valor)} = ${String(resultado)}.`,
      },
    );
  }
  ops.push(
    {
      op: 'nota',
      linea: 30,
      mensaje: 'pila.desapilar(valor) devuelve false: la pila está vacía. Termina la subida.',
    },
    // Sin devolver ni «vuelve a»: no es recursión (DESIGN.md §5, estados del simulador).
    {
      op: 'nota',
      linea: 33,
      mensaje: `return resultado: factorialConPila(${String(n)}) devuelve ${String(resultado)} a main, que lo escribe: lo mismo que factorialRecursivo(${String(n)}), con un solo marco.`,
    },
    { op: 'volver', linea: 34 },
  );
  return { lineas: CODIGO_FACTORIAL_CON_PILA.hasta, funcion: 'main', operaciones: ops };
}

/**
 * Pausas de factorialConPila: antes de iniciar resultado y antes del primer
 * desapilar. Las dos líneas se ejecutan con cualquier n (con 0 o 1 no se apila
 * nada, pero se pasa igual por ellas), y el texto no depende de n.
 */
export const PAUSAS_FACTORIAL_CON_PILA: readonly PausaPrediccion[] = [
  {
    linea: 28,
    pregunta: '¿Por qué resultado empieza en 1 y no en 0?',
    opciones: [
      {
        texto: 'Por costumbre: con 0 daría lo mismo',
        porque:
          'Con 0 todo producto da 0. resultado se multiplica, así que empieza en el neutro de la multiplicación.',
      },
      {
        texto: 'Porque 1 es el neutro: 1 * x = x, y 0! = 1! = 1',
        porque:
          'Correcto: así el primer número que sale queda tal cual, y si no se apiló nada (n de 0 o 1) el resultado ya es 1.',
      },
      {
        texto: 'Para contar cuántos números se desapilan',
        porque: 'resultado no cuenta: acumula el producto. Cuántos salen lo dice tope.',
      },
    ],
    correcta: 1,
  },
  {
    linea: 30,
    pregunta: '¿Cuándo termina el while de la subida?',
    opciones: [
      {
        texto: 'Cuando resultado llega a n',
        porque:
          'El while no mira resultado: pregunta lo que devuelve pila.desapilar(valor). Sigue mientras haya algo que sacar.',
      },
      {
        texto: 'Después de n vueltas, una por cada número de 1 a n',
        porque:
          'El 1 no se apila, así que hay menos vueltas que n. Da una por cada número apilado, y con n de 0 o 1 no da ninguna.',
      },
      {
        texto: 'Cuando desapilar devuelve false: la pila quedó vacía',
        porque:
          'Correcto: cada vuelta saca la cima; cuando ya no queda nada, desapilar devuelve false y el while termina. Con n de 0 o 1 pasa en la primera pregunta.',
      },
    ],
    correcta: 2,
  },
];
