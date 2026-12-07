// Escenarios del simulador de memoria de la Unidad 1.3 (listas; DOMAIN.md §3 y §6):
// - «lista-simple»: insertarInicio, insertarEnPosicion y eliminar de
//   ListaSimple.cpp, y la trampa de re-enlazar en el orden equivocado (el nuevo
//   se apunta a sí mismo, se pierde el resto y queda una fuga).
// - «lista-doble»: insertarFinal y eliminar de ListaDoble.cpp, y la trampa de
//   olvidar el ant del vecino de la derecha (queda colgante).
// - «lista-circular»: insertarFinal y eliminarInicio de ListaCircular.cpp (también
//   con un solo nodo), y la trampa de recorrerla esperando un NULL.
//
// El objeto lista vive en el marco de main y el método recibe this con su
// dirección: dentro del método, primero y ultimo son los campos de ese objeto. La
// lista de partida se arma antes de la llamada, agrupada en el paso de la
// llamada (no es código que se muestre). Las líneas son las del archivo real; un
// test comprueba que cada una contiene lo que se espera. Los textos con números
// salen de los datos (y del modelo de lista), nunca a mano.
//
// Fuera de los escenarios, a propósito: en la simple y la doble, la lista vacía y
// la de un nodo (y la rama `primero == NULL` de insertarFinal), porque «tus
// datos» siempre arman 3 nodos para que el dibujo muestre un re-enlace con
// vecinos. Esos bordes se ven en los Estudios de cada .cpp y los prueban los
// casos del C++ (lista-simple casos 2 y 4, lista-doble caso 2). La circular sí
// muestra el nodo único, porque ahí cambia la forma (se apunta a sí mismo).

import { ErrorEscenario, type Escenario, type Operacion } from '../memoria.ts';
import {
  eliminarInicio,
  eliminarValor,
  insertarFinal,
  insertarInicio,
  listaCon,
} from '../estructuras/lista.ts';
import type { DatosVariante, PausaPrediccion } from './index.ts';

export const EJERCICIO_LISTA_SIMPLE = 'estructura-de-datos/1-3-listas/lista-simple';
export const EJERCICIO_LISTA_DOBLE = 'estructura-de-datos/1-3-listas/lista-doble';
export const EJERCICIO_LISTA_CIRCULAR = 'estructura-de-datos/1-3-listas/lista-circular';

/** Rango de los datos de los nodos en «tus datos» (cortos para que el dibujo no crezca). */
export const TOPES_LISTAS = { min: -99, max: 99 } as const;

const rango = (nombre: string) => ({ nombre, min: TOPES_LISTAS.min, max: TOPES_LISTAS.max });
const TRES_NODOS = [rango('nodo1'), rango('nodo2'), rango('nodo3')] as const;

/** Tres nodos y el valor que se inserta. */
export const DATOS_LISTA_INSERTAR: DatosVariante = {
  cantidad: 4,
  min: TOPES_LISTAS.min,
  max: TOPES_LISTAS.max,
  porDefecto: [5, 8, 3, 7],
  porValor: [...TRES_NODOS, rango('valor')],
};

/** Tres nodos, la posición (1 a 3: la 0 llama a insertarInicio) y el valor. */
export const DATOS_LISTA_POSICION: DatosVariante = {
  cantidad: 5,
  min: TOPES_LISTAS.min,
  max: TOPES_LISTAS.max,
  porDefecto: [5, 8, 3, 1, 7],
  porValor: [...TRES_NODOS, { nombre: 'posicion', min: 1, max: 3 }, rango('valor')],
};

/** Tres nodos y el valor que se busca para eliminar (puede no estar). */
export const DATOS_LISTA_ELIMINAR: DatosVariante = {
  cantidad: 4,
  min: TOPES_LISTAS.min,
  max: TOPES_LISTAS.max,
  porDefecto: [5, 8, 3, 8],
  porValor: [...TRES_NODOS, rango('valor')],
};

/** Tres nodos (eliminar el primero de la circular). */
export const DATOS_LISTA_TRES: DatosVariante = {
  cantidad: 3,
  min: TOPES_LISTAS.min,
  max: TOPES_LISTAS.max,
  porDefecto: [5, 8, 3],
  porValor: [...TRES_NODOS],
};

/** Un solo nodo (eliminar el único de la circular). */
export const DATOS_LISTA_UNO: DatosVariante = {
  cantidad: 1,
  min: TOPES_LISTAS.min,
  max: TOPES_LISTAS.max,
  porDefecto: [7],
  porValor: [rango('nodo')],
};

/** Tramos de los archivos que muestra cada variante (el método entero). */
export const CODIGO_INSERTAR_INICIO = {
  ejercicio: EJERCICIO_LISTA_SIMPLE,
  archivo: 'ListaSimple.cpp',
  desde: 24,
  hasta: 30,
} as const;
export const CODIGO_INSERTAR_POSICION = {
  ejercicio: EJERCICIO_LISTA_SIMPLE,
  archivo: 'ListaSimple.cpp',
  desde: 63,
  hasta: 82,
} as const;
export const CODIGO_ELIMINAR_SIMPLE = {
  ejercicio: EJERCICIO_LISTA_SIMPLE,
  archivo: 'ListaSimple.cpp',
  desde: 115,
  hasta: 134,
} as const;
export const CODIGO_INSERTAR_FINAL_DOBLE = {
  ejercicio: EJERCICIO_LISTA_DOBLE,
  archivo: 'ListaDoble.cpp',
  desde: 33,
  hasta: 43,
} as const;
export const CODIGO_ELIMINAR_DOBLE = {
  ejercicio: EJERCICIO_LISTA_DOBLE,
  archivo: 'ListaDoble.cpp',
  desde: 45,
  hasta: 70,
} as const;
export const CODIGO_INSERTAR_FINAL_CIRCULAR = {
  ejercicio: EJERCICIO_LISTA_CIRCULAR,
  archivo: 'ListaCircular.cpp',
  desde: 31,
  hasta: 42,
} as const;
export const CODIGO_ELIMINAR_INICIO_CIRCULAR = {
  ejercicio: EJERCICIO_LISTA_CIRCULAR,
  archivo: 'ListaCircular.cpp',
  desde: 44,
  hasta: 57,
} as const;

/**
 * Lo que debe contener cada línea usada (lo comprueba un test contra el archivo
 * real), por archivo.
 */
export const LINEAS_LISTA_SIMPLE: Readonly<Record<number, string>> = {
  24: 'void ListaSimple::insertarInicio(int valor) {',
  25: 'Nodo* nuevo = new Nodo(valor);',
  27: 'nuevo->setSig(primero);',
  28: 'primero = nuevo;',
  29: 'cantidad++;',
  30: '}',
  63: 'bool ListaSimple::insertarEnPosicion(int posicion, int valor) {',
  64: 'if (posicion < 0 || posicion > cantidad) {',
  67: 'if (posicion == 0) {',
  72: 'Nodo* aux = primero;',
  73: 'for (int i = 0; i < posicion - 1; i++) {',
  74: 'aux = aux->getSig();',
  75: '}',
  76: 'Nodo* nuevo = new Nodo(valor);',
  78: 'nuevo->setSig(aux->getSig());',
  79: 'aux->setSig(nuevo);',
  80: 'cantidad++;',
  81: 'return true;',
  82: '}',
  115: 'bool ListaSimple::eliminar(int valor) {',
  116: 'Nodo* anterior = NULL;',
  117: 'Nodo* aux = primero;',
  118: 'while (aux != NULL && aux->getDato() != valor) {',
  119: 'anterior = aux;',
  120: 'aux = aux->getSig();',
  122: 'if (aux == NULL) {',
  123: 'return false;',
  126: 'if (anterior == NULL) {',
  127: 'primero = aux->getSig();',
  129: 'anterior->setSig(aux->getSig());',
  131: 'delete aux;',
  132: 'cantidad--;',
  133: 'return true;',
  134: '}',
};

export const LINEAS_LISTA_DOBLE: Readonly<Record<number, string>> = {
  33: 'void ListaDoble::insertarFinal(int valor) {',
  34: 'NodoDoble* nuevo = new NodoDoble(valor);',
  35: 'if (ultimo == NULL) {',
  39: 'nuevo->setAnt(ultimo);',
  40: 'ultimo->setSig(nuevo);',
  41: 'ultimo = nuevo;',
  43: '}',
  45: 'bool ListaDoble::eliminar(int valor) {',
  46: 'NodoDoble* aux = primero;',
  47: 'while (aux != NULL && aux->getDato() != valor) {',
  48: 'aux = aux->getSig();',
  50: 'if (aux == NULL) {',
  51: 'return false;',
  54: 'NodoDoble* izquierda = aux->getAnt();',
  55: 'NodoDoble* derecha = aux->getSig();',
  57: 'if (izquierda == NULL) {',
  58: 'primero = derecha;',
  60: 'izquierda->setSig(derecha);',
  63: 'if (derecha == NULL) {',
  64: 'ultimo = izquierda;',
  66: 'derecha->setAnt(izquierda);',
  68: 'delete aux;',
  69: 'return true;',
  70: '}',
};

export const LINEAS_LISTA_CIRCULAR: Readonly<Record<number, string>> = {
  31: 'void ListaCircular::insertarFinal(int valor) {',
  32: 'Nodo* nuevo = new Nodo(valor);',
  33: 'if (ultimo == NULL) {',
  37: 'nuevo->setSig(ultimo->getSig());',
  38: 'ultimo->setSig(nuevo);',
  41: 'ultimo = nuevo;',
  42: '}',
  44: 'bool ListaCircular::eliminarInicio() {',
  45: 'if (ultimo == NULL) {',
  48: 'Nodo* primero = ultimo->getSig();',
  49: 'if (primero == ultimo) {',
  51: 'ultimo = NULL;',
  53: 'ultimo->setSig(primero->getSig());',
  55: 'delete primero;',
  56: 'return true;',
  57: '}',
};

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

/** Los tres nodos y el dato que los sigue. */
function tresYUno(datos: readonly number[]): [number, number, number, number] {
  return [dato(datos, 0), dato(datos, 1), dato(datos, 2), dato(datos, 3)];
}

/** 5 -> 8 -> 3 -> NULL */
export function textoLista(datos: readonly number[]): string {
  return [...datos.map((d) => String(d)), 'NULL'].join(' -> ');
}

/** 5 -> 8 -> 3 -> (vuelve a 5) */
export function textoCircular(datos: readonly number[]): string {
  const [primero] = datos;
  if (primero === undefined) return '(vacía)';
  return `${datos.map((d) => String(d)).join(' -> ')} -> (vuelve a ${String(primero)})`;
}

const agrupado = (op: Operacion): Operacion => ({ ...op, agrupar: true });

/** ListaSimple lista; con estos datos en orden (antes de la llamada, agrupado). */
function prepararSimple(linea: number, datos: readonly number[]): Operacion[] {
  const ops: Operacion[] = [
    {
      op: 'objeto',
      linea,
      nombre: 'lista',
      tipo: 'ListaSimple',
      campos: [
        { nombre: 'primero', tipo: 'Nodo*', valor: { nulo: true } },
        { nombre: 'cantidad', tipo: 'int', valor: { entero: 0 } },
      ],
    },
  ];
  // En el orden de la lista: el primer dato recibe la primera dirección del heap,
  // así el dibujo se lee de arriba abajo como la lista (5 -> 8 -> 3).
  datos.forEach((d, i) => {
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
        { op: 'asignar', linea, nombre: 'lista.primero', valor: { variable: 'tmp' } },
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
    { op: 'asignar', linea, nombre: 'lista.cantidad', valor: { entero: datos.length } },
    { op: 'fuera', linea, nombre: 'tmp' },
    { op: 'fuera', linea, nombre: 'fin' },
  );
  return ops.map(agrupado);
}

/** ListaDoble lista; con estos datos (ant y sig enlazados). */
function prepararDoble(linea: number, datos: readonly number[]): Operacion[] {
  const ops: Operacion[] = [
    {
      op: 'objeto',
      linea,
      nombre: 'lista',
      tipo: 'ListaDoble',
      campos: [
        { nombre: 'primero', tipo: 'NodoDoble*', valor: { nulo: true } },
        { nombre: 'ultimo', tipo: 'NodoDoble*', valor: { nulo: true } },
      ],
    },
  ];
  // En el orden de la lista (como la simple): cada nodo nuevo va detrás de ultimo.
  datos.forEach((d, i) => {
    ops.push({
      op: 'nuevo',
      linea,
      nombre: 'tmp',
      tipo: 'NodoDoble',
      campos: [
        { nombre: 'dato', valor: { entero: d } },
        { nombre: 'ant', valor: i === 0 ? { nulo: true } : { variable: 'lista.ultimo' } },
        { nombre: 'sig', valor: { nulo: true } },
      ],
    });
    ops.push(
      i === 0
        ? { op: 'asignar', linea, nombre: 'lista.primero', valor: { variable: 'tmp' } }
        : {
            op: 'campo',
            linea,
            puntero: 'lista.ultimo',
            campo: 'sig',
            valor: { variable: 'tmp' },
          },
    );
    ops.push({ op: 'asignar', linea, nombre: 'lista.ultimo', valor: { variable: 'tmp' } });
  });
  ops.push({ op: 'fuera', linea, nombre: 'tmp' });
  return ops.map(agrupado);
}

/** ListaCircular lista; con estos datos (el último apunta al primero). */
function prepararCircular(linea: number, datos: readonly number[]): Operacion[] {
  const ops: Operacion[] = [
    {
      op: 'objeto',
      linea,
      nombre: 'lista',
      tipo: 'ListaCircular',
      campos: [{ nombre: 'ultimo', tipo: 'Nodo*', valor: { nulo: true } }],
    },
  ];
  datos.forEach((d, i) => {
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
      ops.push({ op: 'campo', linea, puntero: 'tmp', campo: 'sig', valor: { variable: 'tmp' } });
    } else {
      ops.push(
        {
          op: 'campo',
          linea,
          puntero: 'tmp',
          campo: 'sig',
          valor: { campo: 'sig', de: 'lista.ultimo' },
        },
        { op: 'campo', linea, puntero: 'lista.ultimo', campo: 'sig', valor: { variable: 'tmp' } },
      );
    }
    ops.push({ op: 'asignar', linea, nombre: 'lista.ultimo', valor: { variable: 'tmp' } });
  });
  ops.push({ op: 'fuera', linea, nombre: 'tmp' });
  return ops.map(agrupado);
}

const llamada = (
  linea: number,
  funcion: string,
  tipoThis: string,
  parametros: readonly { nombre: string; valor: number }[] = [],
): Operacion => ({
  op: 'llamar',
  linea,
  funcion,
  parametros: [
    { nombre: 'this', tipo: tipoThis, valor: { direccionDe: 'lista' } },
    ...parametros.map((p) => ({ nombre: p.nombre, tipo: 'int', valor: { entero: p.valor } })),
  ],
});

const nodoNuevo = (linea: number, tipo: 'Nodo' | 'NodoDoble'): Operacion => ({
  op: 'nuevo',
  linea,
  nombre: 'nuevo',
  tipo,
  campos:
    tipo === 'Nodo'
      ? [
          { nombre: 'dato', valor: { variable: 'valor' } },
          { nombre: 'sig', valor: { nulo: true } },
        ]
      : [
          { nombre: 'dato', valor: { variable: 'valor' } },
          { nombre: 'ant', valor: { nulo: true } },
          { nombre: 'sig', valor: { nulo: true } },
        ],
});

/** Datos de la lista tras una operación del modelo (o lanza si el modelo dice que no se pudo). */
function despues(r: {
  readonly ok: boolean;
  readonly estado?: { readonly datos: readonly number[] };
}): readonly number[] {
  if (!r.ok || r.estado === undefined)
    throw new ErrorEscenario('El modelo de lista no pudo hacer la operación.');
  return r.estado.datos;
}

// ---------------------------------------------------------------------------
// Lista simple

/** insertarInicio(valor) con la lista [a, b, c]. */
export function escenarioInsertarInicio(entrada: readonly number[]): Escenario {
  const [a, b, c, v] = tresYUno(comprobarDatos(entrada, DATOS_LISTA_INSERTAR, 'insertarInicio'));
  const datos = [a, b, c];
  const queda = despues(insertarInicio(listaCon('simple', datos), v));
  const ops: Operacion[] = [
    ...prepararSimple(24, datos),
    llamada(24, 'insertarInicio', 'ListaSimple*', [{ nombre: 'valor', valor: v }]),
    nodoNuevo(25, 'Nodo'),
    { op: 'campo', linea: 27, puntero: 'nuevo', campo: 'sig', valor: { variable: 'primero' } },
    { op: 'asignar', linea: 28, nombre: 'primero', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 29, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 30,
      mensaje: `La lista queda ${textoLista(queda)}: el ${String(v)} entró al principio sin recorrer nada.`,
    },
    { op: 'volver', linea: 30 },
  ];
  return { lineas: CODIGO_INSERTAR_INICIO.hasta, funcion: 'main', operaciones: ops };
}

/** insertarEnPosicion(posicion, valor) con la lista [a, b, c] y posición 1 a 3. */
export function escenarioInsertarPosicion(entrada: readonly number[]): Escenario {
  const comprobados = comprobarDatos(entrada, DATOS_LISTA_POSICION, 'insertarEnPosicion');
  const [a, b, c, p] = tresYUno(comprobados);
  const v = dato(comprobados, 4);
  const datos = [a, b, c];
  const queda = [...datos.slice(0, p), v, ...datos.slice(p)];
  const anterior = dato(datos, p - 1);
  const siguiente = datos[p];
  const ops: Operacion[] = [
    ...prepararSimple(63, datos),
    llamada(63, 'insertarEnPosicion', 'ListaSimple*', [
      { nombre: 'posicion', valor: p },
      { nombre: 'valor', valor: v },
    ]),
    {
      op: 'nota',
      linea: 64,
      mensaje: `¿posicion < 0 || posicion > cantidad? ${String(p)} está entre 0 y 3: la posición existe.`,
    },
    {
      op: 'nota',
      linea: 67,
      mensaje: `¿posicion == 0? No (${String(p)}): primero no cambia.`,
    },
    { op: 'declarar', linea: 72, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'primero' } },
    { op: 'declarar', linea: 73, nombre: 'i', tipo: 'int', valor: { entero: 0 } },
  ];
  for (let i = 0; i < p - 1; i++) {
    ops.push(
      {
        op: 'nota',
        linea: 73,
        mensaje: `¿i < posicion - 1? ${String(i)} < ${String(p - 1)}: sí, aux avanza.`,
      },
      { op: 'asignar', linea: 74, nombre: 'aux', valor: { campo: 'sig', de: 'aux' } },
      { op: 'asignar', linea: 73, nombre: 'i', valor: { entero: i + 1 }, agrupar: true },
    );
  }
  ops.push(
    {
      op: 'nota',
      linea: 73,
      mensaje: `¿i < posicion - 1? ${String(p - 1)} < ${String(p - 1)}: no. aux quedó en el ${String(anterior)}, el nodo anterior a la posición ${String(p)}.`,
    },
    { op: 'fuera', linea: 75, nombre: 'i', agrupar: true },
    nodoNuevo(76, 'Nodo'),
    { op: 'campo', linea: 78, puntero: 'nuevo', campo: 'sig', valor: { campo: 'sig', de: 'aux' } },
    { op: 'campo', linea: 79, puntero: 'aux', campo: 'sig', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 80, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 81,
      mensaje: `return true: la lista queda ${textoLista(queda)}. ${
        siguiente === undefined
          ? `El ${String(v)} quedó al final: aux->getSig() era NULL.`
          : `El ${String(v)} tomó primero al ${String(siguiente)}, así nunca quedó suelto.`
      }`,
    },
    { op: 'volver', linea: 82 },
  );
  return { lineas: CODIGO_INSERTAR_POSICION.hasta, funcion: 'main', operaciones: ops };
}

/** eliminar(valor) con la lista [a, b, c]; el valor puede no estar. */
export function escenarioEliminarSimple(entrada: readonly number[]): Escenario {
  const [a, b, c, v] = tresYUno(comprobarDatos(entrada, DATOS_LISTA_ELIMINAR, 'eliminar'));
  const datos = [a, b, c];
  const k = datos.indexOf(v);
  const ops: Operacion[] = [
    ...prepararSimple(115, datos),
    llamada(115, 'eliminar', 'ListaSimple*', [{ nombre: 'valor', valor: v }]),
    { op: 'declarar', linea: 116, nombre: 'anterior', tipo: 'Nodo*', valor: { nulo: true } },
    { op: 'declarar', linea: 117, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'primero' } },
  ];
  const vueltas = k === -1 ? datos.length : k;
  for (let i = 0; i < vueltas; i++) {
    ops.push(
      {
        op: 'nota',
        linea: 118,
        mensaje: `¿aux != NULL && ${String(dato(datos, i))} != ${String(v)}? Sí: todavía no es el que se busca.`,
      },
      { op: 'asignar', linea: 119, nombre: 'anterior', valor: { variable: 'aux' } },
      { op: 'asignar', linea: 120, nombre: 'aux', valor: { campo: 'sig', de: 'aux' } },
    );
  }
  if (k === -1) {
    ops.push(
      {
        op: 'nota',
        linea: 118,
        mensaje: `aux es NULL: recorrió los ${String(datos.length)} nodos y el ${String(v)} no está.`,
      },
      { op: 'nota', linea: 122, mensaje: '¿aux == NULL? Sí: no hay nada que eliminar.' },
      { op: 'nota', linea: 123, mensaje: 'return false: la lista no cambió.' },
      { op: 'volver', linea: 123 },
    );
    return { lineas: CODIGO_ELIMINAR_SIMPLE.hasta, funcion: 'main', operaciones: ops };
  }
  const queda = despues(eliminarValor(listaCon('simple', datos), v));
  ops.push(
    {
      op: 'nota',
      linea: 118,
      mensaje: `¿${String(v)} != ${String(v)}? No: aux está en el nodo que hay que eliminar.`,
    },
    { op: 'nota', linea: 122, mensaje: '¿aux == NULL? No: lo encontró.' },
  );
  if (k === 0) {
    ops.push(
      {
        op: 'nota',
        linea: 126,
        mensaje: '¿anterior == NULL? Sí: aux es el primero, así que primero salta al siguiente.',
      },
      { op: 'asignar', linea: 127, nombre: 'primero', valor: { campo: 'sig', de: 'aux' } },
    );
  } else {
    ops.push(
      {
        op: 'nota',
        linea: 126,
        mensaje: `¿anterior == NULL? No: anterior es el ${String(dato(datos, k - 1))} y salta por encima de aux.`,
      },
      {
        op: 'campo',
        linea: 129,
        puntero: 'anterior',
        campo: 'sig',
        valor: { campo: 'sig', de: 'aux' },
      },
    );
  }
  ops.push(
    { op: 'liberar', linea: 131, puntero: 'aux', arreglo: false },
    { op: 'asignar', linea: 132, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 133,
      mensaje: `return true: la lista queda ${textoLista(queda)}. aux queda colgante, pero muere al salir.`,
    },
    { op: 'volver', linea: 134 },
  );
  return { lineas: CODIGO_ELIMINAR_SIMPLE.hasta, funcion: 'main', operaciones: ops };
}

/** La trampa: insertarEnPosicion con los dos enlaces en el orden equivocado. */
export const CODIGO_ORDEN_EQUIVOCADO: readonly string[] = [
  'bool ListaSimple::insertarEnPosicion(int posicion, int valor) {',
  '    // (validacion y posicion 0: igual que en ListaSimple.cpp)',
  '    Nodo* aux = primero;',
  '    for (int i = 0; i < posicion - 1; i++) {',
  '        aux = aux->getSig();',
  '    }',
  '    Nodo* nuevo = new Nodo(valor);',
  '    // MAL: primero aux se engancha al nuevo...',
  '    aux->setSig(nuevo);',
  '    // ...y el nuevo toma el siguiente de aux, que ya es el propio nuevo.',
  '    nuevo->setSig(aux->getSig());',
  '    cantidad++;',
  '    return true;',
  '}',
];

/** Con la lista 5 -> 8 -> 3, insertarEnPosicion(1, 7) al revés. */
export function escenarioOrdenEquivocado(): Escenario {
  const ops: Operacion[] = [
    ...prepararSimple(1, [5, 8, 3]),
    llamada(1, 'insertarEnPosicion', 'ListaSimple*', [
      { nombre: 'posicion', valor: 1 },
      { nombre: 'valor', valor: 7 },
    ]),
    { op: 'declarar', linea: 3, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'primero' } },
    { op: 'declarar', linea: 4, nombre: 'i', tipo: 'int', valor: { entero: 0 } },
    { op: 'nota', linea: 4, mensaje: '¿i < posicion - 1? 0 < 0: no. aux se queda en el 5.' },
    { op: 'fuera', linea: 6, nombre: 'i', agrupar: true },
    nodoNuevo(7, 'Nodo'),
    { op: 'campo', linea: 9, puntero: 'aux', campo: 'sig', valor: { variable: 'nuevo' } },
    {
      op: 'nota',
      linea: 9,
      mensaje:
        'El único puntero que llegaba al 8 era el sig del 5, y acaba de cambiar: el 8 y el 3 quedaron sin nadie que los apunte. Ya es una fuga.',
    },
    { op: 'campo', linea: 11, puntero: 'nuevo', campo: 'sig', valor: { campo: 'sig', de: 'aux' } },
    {
      op: 'nota',
      linea: 11,
      mensaje:
        'aux->getSig() ya es el 7: el nuevo se apunta a sí mismo. Mostrar la lista daría 5 -> 7 -> 7 -> 7… sin terminar nunca.',
    },
    { op: 'asignar', linea: 12, nombre: 'cantidad', valor: { entero: 4 } },
    {
      op: 'nota',
      linea: 13,
      mensaje:
        'cantidad dice 4, pero solo se llega al 5 y al 7. Corrección: primero nuevo->setSig(aux->getSig()) y después aux->setSig(nuevo).',
    },
    { op: 'volver', linea: 14 },
  ];
  return { lineas: CODIGO_ORDEN_EQUIVOCADO.length, funcion: 'main', operaciones: ops };
}

/** Pausas de predicción de insertarEnPosicion (antes de las dos líneas del re-enlace). */
export const PAUSAS_INSERTAR_POSICION: readonly PausaPrediccion[] = [
  {
    linea: 72,
    pregunta: '¿Por qué se recorre con aux y no avanzando primero?',
    opciones: [
      {
        texto: 'Si primero avanzara, los nodos de atrás quedarían sin nadie que los apunte',
        porque:
          'Correcto: primero es la única entrada a la lista. aux es una copia de esa dirección y se puede mover sin perder nada.',
      },
      {
        texto: 'Porque primero es const y no se puede cambiar',
        porque:
          'primero no es const: insertarInicio y eliminar lo cambian. El problema es que moverlo para recorrer perdería los nodos de atrás.',
      },
      {
        texto: 'Da lo mismo: aux y primero son el mismo puntero',
        porque:
          'aux es otra variable que guarda la misma dirección. Mover aux no mueve primero: por eso sirve para recorrer.',
      },
    ],
    correcta: 0,
  },
  {
    linea: 78,
    pregunta: '¿Qué hace nuevo->setSig(aux->getSig())?',
    opciones: [
      {
        texto: 'El nuevo nodo pasa a apuntar al que hoy sigue a aux',
        porque:
          'Correcto: el nuevo toma primero al resto de la lista. Mientras tanto aux todavía apunta a ese mismo nodo, así que nadie queda suelto.',
      },
      {
        texto: 'aux pasa a apuntar al nuevo nodo',
        porque:
          'Eso lo hace la línea siguiente, aux->setSig(nuevo). Esta solo cambia el sig del nodo nuevo.',
      },
      {
        texto: 'El nodo que sigue a aux se copia dentro del nuevo',
        porque:
          'No se copia ningún nodo: sig guarda una dirección. Después de esta línea, dos punteros llegan al mismo nodo.',
      },
    ],
    correcta: 0,
  },
  {
    linea: 79,
    pregunta: 'Si estas dos líneas se escribieran al revés, ¿qué pasaría?',
    opciones: [
      {
        texto: 'Nada: el resultado es el mismo en cualquier orden',
        porque:
          'El orden importa: después de aux->setSig(nuevo), aux->getSig() ya es el nuevo, no el resto de la lista.',
      },
      {
        texto: 'No compila: setSig no se puede llamar dos veces',
        porque:
          'Compila sin avisos. El error es de lógica: el compilador no sabe en qué orden tienen que quedar los punteros.',
      },
      {
        texto: 'El nuevo se apuntaría a sí mismo y el resto de la lista quedaría perdido',
        porque:
          'Correcto: aux->setSig(nuevo) primero borra el único camino al resto, y nuevo->setSig(aux->getSig()) copia la dirección del propio nuevo. Míralo en la variante de la trampa.',
      },
    ],
    correcta: 2,
  },
];

// ---------------------------------------------------------------------------
// Lista doble

/** insertarFinal(valor) con la lista doble [a, b, c]. */
export function escenarioInsertarFinalDoble(entrada: readonly number[]): Escenario {
  const [a, b, c, v] = tresYUno(comprobarDatos(entrada, DATOS_LISTA_INSERTAR, 'insertarFinal'));
  const datos = [a, b, c];
  const queda = despues(insertarFinal(listaCon('doble', datos), v));
  const ops: Operacion[] = [
    ...prepararDoble(33, datos),
    llamada(33, 'insertarFinal', 'ListaDoble*', [{ nombre: 'valor', valor: v }]),
    nodoNuevo(34, 'NodoDoble'),
    {
      op: 'nota',
      linea: 35,
      mensaje: `¿ultimo == NULL? No: ultimo apunta al ${String(c)}. No hace falta recorrer la lista.`,
    },
    { op: 'campo', linea: 39, puntero: 'nuevo', campo: 'ant', valor: { variable: 'ultimo' } },
    { op: 'campo', linea: 40, puntero: 'ultimo', campo: 'sig', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 41, nombre: 'ultimo', valor: { variable: 'nuevo' } },
    {
      op: 'nota',
      linea: 43,
      mensaje: `Ida: ${textoLista(queda)}. Vuelta: ${textoLista([...queda].reverse())}. Dos enlaces nuevos, ant y sig, y ultimo al día.`,
    },
    { op: 'volver', linea: 43 },
  ];
  return { lineas: CODIGO_INSERTAR_FINAL_DOBLE.hasta, funcion: 'main', operaciones: ops };
}

/** eliminar(valor) con la lista doble [a, b, c]; el valor puede no estar. */
export function escenarioEliminarDoble(entrada: readonly number[]): Escenario {
  const [a, b, c, v] = tresYUno(comprobarDatos(entrada, DATOS_LISTA_ELIMINAR, 'eliminar'));
  const datos = [a, b, c];
  const k = datos.indexOf(v);
  const ops: Operacion[] = [
    ...prepararDoble(45, datos),
    llamada(45, 'eliminar', 'ListaDoble*', [{ nombre: 'valor', valor: v }]),
    {
      op: 'declarar',
      linea: 46,
      nombre: 'aux',
      tipo: 'NodoDoble*',
      valor: { variable: 'primero' },
    },
  ];
  const vueltas = k === -1 ? datos.length : k;
  for (let i = 0; i < vueltas; i++) {
    ops.push(
      {
        op: 'nota',
        linea: 47,
        mensaje: `¿aux != NULL && ${String(dato(datos, i))} != ${String(v)}? Sí: aux avanza.`,
      },
      { op: 'asignar', linea: 48, nombre: 'aux', valor: { campo: 'sig', de: 'aux' } },
    );
  }
  if (k === -1) {
    ops.push(
      {
        op: 'nota',
        linea: 47,
        mensaje: `aux es NULL: el ${String(v)} no está en la lista.`,
      },
      { op: 'nota', linea: 50, mensaje: '¿aux == NULL? Sí.' },
      { op: 'nota', linea: 51, mensaje: 'return false: la lista no cambió.' },
      { op: 'volver', linea: 51 },
    );
    return { lineas: CODIGO_ELIMINAR_DOBLE.hasta, funcion: 'main', operaciones: ops };
  }
  const queda = despues(eliminarValor(listaCon('doble', datos), v));
  const izquierda = datos[k - 1];
  const derecha = datos[k + 1];
  ops.push(
    {
      op: 'nota',
      linea: 47,
      mensaje: `¿${String(v)} != ${String(v)}? No: aux está en el nodo que hay que eliminar.`,
    },
    { op: 'nota', linea: 50, mensaje: '¿aux == NULL? No: lo encontró.' },
    {
      op: 'declarar',
      linea: 54,
      nombre: 'izquierda',
      tipo: 'NodoDoble*',
      valor: { campo: 'ant', de: 'aux' },
    },
    {
      op: 'declarar',
      linea: 55,
      nombre: 'derecha',
      tipo: 'NodoDoble*',
      valor: { campo: 'sig', de: 'aux' },
    },
  );
  if (izquierda === undefined) {
    ops.push(
      { op: 'nota', linea: 57, mensaje: '¿izquierda == NULL? Sí: aux es el primero.' },
      { op: 'asignar', linea: 58, nombre: 'primero', valor: { variable: 'derecha' } },
    );
  } else {
    ops.push(
      {
        op: 'nota',
        linea: 57,
        mensaje: `¿izquierda == NULL? No: el ${String(izquierda)} va a saltar por encima de aux.`,
      },
      {
        op: 'campo',
        linea: 60,
        puntero: 'izquierda',
        campo: 'sig',
        valor: { variable: 'derecha' },
      },
    );
  }
  if (derecha === undefined) {
    ops.push(
      { op: 'nota', linea: 63, mensaje: '¿derecha == NULL? Sí: aux es el último.' },
      { op: 'asignar', linea: 64, nombre: 'ultimo', valor: { variable: 'izquierda' } },
    );
  } else {
    ops.push(
      {
        op: 'nota',
        linea: 63,
        mensaje: `¿derecha == NULL? No: el ${String(derecha)} tiene que volver por encima de aux.`,
      },
      {
        op: 'campo',
        linea: 66,
        puntero: 'derecha',
        campo: 'ant',
        valor: { variable: 'izquierda' },
      },
    );
  }
  ops.push(
    { op: 'liberar', linea: 68, puntero: 'aux', arreglo: false },
    {
      op: 'nota',
      linea: 69,
      mensaje: `return true. Ida: ${textoLista(queda)}. Vuelta: ${textoLista([...queda].reverse())}.`,
    },
    { op: 'volver', linea: 70 },
  );
  return { lineas: CODIGO_ELIMINAR_DOBLE.hasta, funcion: 'main', operaciones: ops };
}

/** La trampa: eliminar sin arreglar el ant del vecino de la derecha. */
export const CODIGO_SIN_ANT: readonly string[] = [
  'bool ListaDoble::eliminar(int valor) {',
  '    // (busqueda de aux y return false si no esta: igual que en ListaDoble.cpp)',
  '    NodoDoble* izquierda = aux->getAnt();',
  '    NodoDoble* derecha = aux->getSig();',
  '    if (izquierda == NULL) {',
  '        primero = derecha;',
  '    } else {',
  '        izquierda->setSig(derecha);',
  '    }',
  '    if (derecha == NULL) {',
  '        ultimo = izquierda;',
  '    }',
  '    // Falta el else: derecha->setAnt(izquierda);',
  '    delete aux;',
  '    return true;',
  '}',
];

/** Con la lista doble 5, 8, 3, eliminar(8) sin el segundo enlace. */
export function escenarioSinAnt(): Escenario {
  const ops: Operacion[] = [
    ...prepararDoble(1, [5, 8, 3]),
    llamada(1, 'eliminar', 'ListaDoble*', [{ nombre: 'valor', valor: 8 }]),
    // La búsqueda no se muestra: aux ya está en el 8.
    {
      op: 'declarar',
      linea: 2,
      nombre: 'aux',
      tipo: 'NodoDoble*',
      valor: { campo: 'sig', de: 'primero' },
    },
    {
      op: 'declarar',
      linea: 3,
      nombre: 'izquierda',
      tipo: 'NodoDoble*',
      valor: { campo: 'ant', de: 'aux' },
    },
    {
      op: 'declarar',
      linea: 4,
      nombre: 'derecha',
      tipo: 'NodoDoble*',
      valor: { campo: 'sig', de: 'aux' },
    },
    { op: 'nota', linea: 5, mensaje: '¿izquierda == NULL? No: el 5 salta por encima del 8.' },
    { op: 'campo', linea: 8, puntero: 'izquierda', campo: 'sig', valor: { variable: 'derecha' } },
    {
      op: 'nota',
      linea: 10,
      mensaje: '¿derecha == NULL? No... y no hay else: el ant del 3 sigue apuntando al 8.',
    },
    { op: 'liberar', linea: 14, puntero: 'aux', arreglo: false },
    {
      op: 'nota',
      linea: 15,
      mensaje:
        'De ida se ve bien (5 -> 3), pero el ant del 3 es colgante: la vuelta lee un bloque liberado (comportamiento indefinido). Corrección: else { derecha->setAnt(izquierda); }.',
    },
    { op: 'volver', linea: 16 },
  ];
  return { lineas: CODIGO_SIN_ANT.length, funcion: 'main', operaciones: ops };
}

// ---------------------------------------------------------------------------
// Lista circular

/** insertarFinal(valor) con la lista circular [a, b, c]. */
export function escenarioInsertarFinalCircular(entrada: readonly number[]): Escenario {
  const [a, b, c, v] = tresYUno(comprobarDatos(entrada, DATOS_LISTA_INSERTAR, 'insertarFinal'));
  const datos = [a, b, c];
  const queda = despues(insertarFinal(listaCon('circular', datos), v));
  const ops: Operacion[] = [
    ...prepararCircular(31, datos),
    llamada(31, 'insertarFinal', 'ListaCircular*', [{ nombre: 'valor', valor: v }]),
    nodoNuevo(32, 'Nodo'),
    {
      op: 'nota',
      linea: 33,
      mensaje: `¿ultimo == NULL? No: ultimo apunta al ${String(c)} y ultimo->getSig() es el primero, el ${String(a)}.`,
    },
    {
      op: 'campo',
      linea: 37,
      puntero: 'nuevo',
      campo: 'sig',
      valor: { campo: 'sig', de: 'ultimo' },
    },
    { op: 'campo', linea: 38, puntero: 'ultimo', campo: 'sig', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 41, nombre: 'ultimo', valor: { variable: 'nuevo' } },
    {
      op: 'nota',
      linea: 42,
      mensaje: `La lista queda ${textoCircular(queda)}: el ${String(v)} es el nuevo último y apunta al primero.`,
    },
    { op: 'volver', linea: 42 },
  ];
  return { lineas: CODIGO_INSERTAR_FINAL_CIRCULAR.hasta, funcion: 'main', operaciones: ops };
}

/** eliminarInicio() con la lista circular de 3 nodos. */
export function escenarioEliminarInicioCircular(entrada: readonly number[]): Escenario {
  return eliminarInicioCircular(comprobarDatos(entrada, DATOS_LISTA_TRES, 'eliminarInicio'));
}

/** eliminarInicio() con la lista circular de un solo nodo. */
export function escenarioEliminarUnicoCircular(entrada: readonly number[]): Escenario {
  return eliminarInicioCircular(comprobarDatos(entrada, DATOS_LISTA_UNO, 'eliminarInicio'));
}

/** Pasos de eliminarInicio() con datos ya comprobados (1 o 3 nodos, según la variante). */
function eliminarInicioCircular(datos: readonly number[]): Escenario {
  const primero = dato(datos, 0);
  const queda = despues(eliminarInicio(listaCon('circular', datos)));
  const ops: Operacion[] = [
    ...prepararCircular(44, datos),
    llamada(44, 'eliminarInicio', 'ListaCircular*'),
    { op: 'nota', linea: 45, mensaje: '¿ultimo == NULL? No: hay algo que eliminar.' },
    {
      op: 'declarar',
      linea: 48,
      nombre: 'primero',
      tipo: 'Nodo*',
      valor: { campo: 'sig', de: 'ultimo' },
    },
  ];
  if (datos.length === 1) {
    ops.push(
      {
        op: 'nota',
        linea: 49,
        mensaje: `¿primero == ultimo? Sí: el ${String(primero)} es el único nodo y se apunta a sí mismo.`,
      },
      { op: 'asignar', linea: 51, nombre: 'ultimo', valor: { nulo: true } },
    );
  } else {
    ops.push(
      {
        op: 'nota',
        linea: 49,
        mensaje: `¿primero == ultimo? No: el ultimo (${String(dato(datos, datos.length - 1))}) salta por encima del ${String(primero)}.`,
      },
      {
        op: 'campo',
        linea: 53,
        puntero: 'ultimo',
        campo: 'sig',
        valor: { campo: 'sig', de: 'primero' },
      },
    );
  }
  ops.push(
    { op: 'liberar', linea: 55, puntero: 'primero', arreglo: false },
    {
      op: 'nota',
      linea: 56,
      mensaje: `return true: la lista queda ${textoCircular(queda)}.`,
    },
    { op: 'volver', linea: 57 },
  );
  return { lineas: CODIGO_ELIMINAR_INICIO_CIRCULAR.hasta, funcion: 'main', operaciones: ops };
}

/** La trampa: recorrer la circular como si terminara en NULL. */
export const CODIGO_RECORRER_CON_NULL: readonly string[] = [
  'void ListaCircular::mostrar() const {',
  '    Nodo* aux = ultimo->getSig();',
  '    // MAL: en una lista circular ningun sig es NULL.',
  '    while (aux != NULL) {',
  '        cout << aux->getDato() << " -> ";',
  '        aux = aux->getSig();',
  '    }',
  '    cout << "NULL" << endl;',
  '}',
];

/** Con la lista circular 5, 8, 3: una vuelta entera y vuelve a empezar. */
export function escenarioRecorrerConNull(): Escenario {
  const datos = [5, 8, 3];
  const ops: Operacion[] = [
    ...prepararCircular(1, datos),
    llamada(1, 'mostrar', 'const ListaCircular*'),
    {
      op: 'declarar',
      linea: 2,
      nombre: 'aux',
      tipo: 'Nodo*',
      valor: { campo: 'sig', de: 'ultimo' },
    },
  ];
  datos.forEach((d) => {
    ops.push(
      { op: 'nota', linea: 4, mensaje: `¿aux != NULL? Sí: aux apunta al ${String(d)}.` },
      { op: 'nota', linea: 5, mensaje: `Imprime ${String(d)} -> ` },
      { op: 'asignar', linea: 6, nombre: 'aux', valor: { campo: 'sig', de: 'aux' } },
    );
  });
  ops.push({
    op: 'nota',
    linea: 4,
    mensaje:
      '¿aux != NULL? Sí, otra vez: aux volvió al 5. Nunca llega a NULL, así que el while no termina: imprime 5 -> 8 -> 3 -> 5 -> 8… sin fin. Corrección: do { … } while (aux != ultimo->getSig());',
  });
  return { lineas: CODIGO_RECORRER_CON_NULL.length, funcion: 'main', operaciones: ops };
}
