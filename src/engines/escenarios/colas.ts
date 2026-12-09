// Escenarios del simulador de memoria de la Unidad 1.5 (colas; DOMAIN.md §3 y §6):
// - «cola-estatica»: desencolar de ColaLineal.cpp (frente avanza y la celda que
//   deja ya no se usa: el espacio perdido) y encolar de ColaCircular.cpp (fin da
//   la vuelta con el módulo), con la misma partida; la trampa avanza fin sin el
//   módulo (se escribe fuera del arreglo).
// - «cola-dinamica»: encolar y desencolar de ColaDinamica.cpp (nodos en el heap,
//   frente y fin), sacar el único nodo (fin vuelve a NULL) y la trampa de no
//   poner fin en NULL al sacar el último (fin queda colgante).
// - «bicola»: insertarFrente y eliminarFin de Bicola.cpp (NodoDoble: sin recorrer)
//   y la trampa de no cortar el sig del nuevo último (colgante).
// - «cola-prioridad»: encolar de ColaPrioridad.cpp (inserción ordenada, estable;
//   el número menor es la mayor prioridad: 0 es el más urgente), atender por
//   turnos (desencolar hasta vaciarla: así atiende Banco a los preferentes) y la
//   trampa de no mover frente al insertar delante (fuga).
//
// El objeto cola vive en el marco de main y el método recibe this con su
// dirección. desencolar recibe valor (y prioridad) por referencia a variables de
// main. La partida se arma antes de la llamada, agrupada en el paso de la
// llamada, en el orden de la cola (de arriba abajo, del frente al fin). Las
// líneas son las del archivo real; un test comprueba que cada una contiene lo
// esperado. Los textos con números salen de los datos y de los modelos de
// estructuras/cola.ts, nunca a mano.
//
// Fuera de los escenarios, a propósito: la cola vacía al desencolar y la llena al
// encolar en el programa correcto (salvo el último desencolar de los turnos,
// que muestra el return false), porque «tus datos» arman siempre la misma
// partida. Esos bordes se ven en los Estudios y los prueban los casos del C++.

import { ErrorEscenario, type Escenario, type Operacion } from '../memoria.ts';
import {
  colaCircularVacia,
  colaLinealVacia,
  colaPrioridadVacia,
  contenidoCircular,
  contenidoLineal,
  desencolarCircular,
  desencolarLineal,
  encolarCircular,
  encolarLineal,
  encolarPrioridad,
  type ColaCircular,
  type ColaLineal,
  type ElementoPrioridad,
} from '../estructuras/cola.ts';
import type { DatosVariante, PausaPrediccion } from './index.ts';

export const EJERCICIO_COLA_ESTATICA = 'estructura-de-datos/1-5-colas/cola-estatica';
export const EJERCICIO_COLA_DINAMICA = 'estructura-de-datos/1-5-colas/cola-dinamica';
export const EJERCICIO_BICOLA = 'estructura-de-datos/1-5-colas/bicola';
export const EJERCICIO_COLA_PRIORIDAD = 'estructura-de-datos/1-5-colas/cola-prioridad';

/** MAX_LINEAL y MAX_CIRCULAR de cola-estatica (un test los compara con los .h). */
export const CAPACIDAD_COLA = 5;
/** PRIORIDAD_MAX de ColaPrioridad.h: de 0 (la más urgente) a 9. */
export const PRIORIDAD_MAX = 9;

/** Rango de los datos en «tus datos» (cortos para que las celdas quepan a 320 px). */
export const TOPES_COLAS = { min: -99, max: 99 } as const;

const rango = (nombre: string) => ({ nombre, min: TOPES_COLAS.min, max: TOPES_COLAS.max });

/** Los 5 que llegaron a la cola lineal, en orden (ya salió el primero). */
export const DATOS_LINEAL_DESENCOLAR: DatosVariante = {
  cantidad: CAPACIDAD_COLA,
  min: TOPES_COLAS.min,
  max: TOPES_COLAS.max,
  porDefecto: [5, 8, 3, 7, 9],
};

/** Los 5 que llegaron a la cola circular, en orden (ya salieron dos), y el que llega. */
export const DATOS_CIRCULAR_ENCOLAR: DatosVariante = {
  cantidad: CAPACIDAD_COLA + 1,
  min: TOPES_COLAS.min,
  max: TOPES_COLAS.max,
  porDefecto: [5, 8, 3, 7, 9, 1],
};

/** Tres nodos (del frente al fin) y el valor que se encola o se inserta. */
export const DATOS_NODOS_INSERTAR: DatosVariante = {
  cantidad: 4,
  min: TOPES_COLAS.min,
  max: TOPES_COLAS.max,
  porDefecto: [5, 8, 3, 7],
  porValor: [rango('primero'), rango('segundo'), rango('tercero'), rango('valor')],
};

/** Tres nodos (del frente al fin): se saca uno. */
export const DATOS_NODOS_SACAR: DatosVariante = {
  cantidad: 3,
  min: TOPES_COLAS.min,
  max: TOPES_COLAS.max,
  porDefecto: [5, 8, 3],
  porValor: [rango('primero'), rango('segundo'), rango('tercero')],
};

/** Un solo nodo: sale el único. */
export const DATOS_NODO_UNICO: DatosVariante = {
  cantidad: 1,
  min: TOPES_COLAS.min,
  max: TOPES_COLAS.max,
  porDefecto: [3],
  porValor: [rango('unico')],
};

/** El valor y la prioridad del que llega (0 = la más urgente). */
export const DATOS_PRIORIDAD_ENCOLAR: DatosVariante = {
  cantidad: 2,
  min: TOPES_COLAS.min,
  max: TOPES_COLAS.max,
  porDefecto: [7, 3],
  porValor: [rango('valor'), { nombre: 'prioridad', min: 0, max: PRIORIDAD_MAX }],
};

/** La prioridad de los turnos 1 a 4, en el orden en que llegaron (0 = la más urgente). */
export const DATOS_TURNOS: DatosVariante = {
  cantidad: 4,
  min: 0,
  max: PRIORIDAD_MAX,
  porDefecto: [2, 0, 2, 1],
  porValor: [1, 2, 3, 4].map((t) => ({ nombre: `turno${String(t)}`, min: 0, max: PRIORIDAD_MAX })),
};

/** La cola de prioridad de partida de encolar: 5 con prioridad 1, 8 y 3 con prioridad 3. */
export const PARTIDA_PRIORIDAD: readonly ElementoPrioridad[] = [
  { valor: 5, prioridad: 1 },
  { valor: 8, prioridad: 3 },
  { valor: 3, prioridad: 3 },
];

/** Tramos de los archivos que muestra cada variante (el método entero). */
export const CODIGO_LINEAL_DESENCOLAR = {
  ejercicio: EJERCICIO_COLA_ESTATICA,
  archivo: 'ColaLineal.cpp',
  desde: 40,
  hasta: 48,
} as const;
export const CODIGO_CIRCULAR_ENCOLAR = {
  ejercicio: EJERCICIO_COLA_ESTATICA,
  archivo: 'ColaCircular.cpp',
  desde: 32,
  hasta: 41,
} as const;
export const CODIGO_DINAMICA_ENCOLAR = {
  ejercicio: EJERCICIO_COLA_DINAMICA,
  archivo: 'ColaDinamica.cpp',
  desde: 25,
  hasta: 35,
} as const;
export const CODIGO_DINAMICA_DESENCOLAR = {
  ejercicio: EJERCICIO_COLA_DINAMICA,
  archivo: 'ColaDinamica.cpp',
  desde: 37,
  hasta: 51,
} as const;
export const CODIGO_BICOLA_INSERTAR_FRENTE = {
  ejercicio: EJERCICIO_BICOLA,
  archivo: 'Bicola.cpp',
  desde: 25,
  hasta: 35,
} as const;
export const CODIGO_BICOLA_ELIMINAR_FIN = {
  ejercicio: EJERCICIO_BICOLA,
  archivo: 'Bicola.cpp',
  desde: 67,
  hasta: 83,
} as const;
export const CODIGO_PRIORIDAD_ENCOLAR = {
  ejercicio: EJERCICIO_COLA_PRIORIDAD,
  archivo: 'ColaPrioridad.cpp',
  desde: 24,
  hasta: 45,
} as const;
export const CODIGO_PRIORIDAD_DESENCOLAR = {
  ejercicio: EJERCICIO_COLA_PRIORIDAD,
  archivo: 'ColaPrioridad.cpp',
  desde: 47,
  hasta: 58,
} as const;

/** Lo que debe contener cada línea usada (lo comprueba un test contra el archivo real). */
export const LINEAS_COLA_LINEAL: Readonly<Record<number, string>> = {
  40: 'bool ColaLineal::desencolar(int& valor) {',
  41: 'if (estaVacia()) {',
  44: 'valor = *(datos + frente);              // valor = datos[frente];',
  46: 'frente++;',
  47: 'return true;',
  48: '}',
};

export const LINEAS_COLA_CIRCULAR: Readonly<Record<number, string>> = {
  32: 'bool ColaCircular::encolar(int valor) {',
  33: 'if (estaLlena()) {',
  37: 'fin = (fin + 1) % MAX_CIRCULAR;',
  38: '*(datos + fin) = valor;                 // datos[fin] = valor;',
  39: 'cantidad++;',
  40: 'return true;',
  41: '}',
};

export const LINEAS_COLA_DINAMICA: Readonly<Record<number, string>> = {
  25: 'void ColaDinamica::encolar(int valor) {',
  26: 'Nodo* nuevo = new Nodo(valor);',
  27: 'if (estaVacia()) {',
  31: 'fin->setSig(nuevo);',
  33: 'fin = nuevo;',
  34: 'cantidad++;',
  35: '}',
  37: 'bool ColaDinamica::desencolar(int& valor) {',
  38: 'if (estaVacia()) {',
  41: 'Nodo* aux = frente;',
  42: 'valor = aux->getDato();',
  43: 'frente = frente->getSig();',
  45: 'if (frente == NULL) {',
  46: 'fin = NULL;',
  48: 'delete aux;',
  49: 'cantidad--;',
  50: 'return true;',
  51: '}',
};

export const LINEAS_BICOLA: Readonly<Record<number, string>> = {
  25: 'void Bicola::insertarFrente(int valor) {',
  26: 'NodoDoble* nuevo = new NodoDoble(valor);',
  27: 'if (estaVacia()) {',
  30: 'nuevo->setSig(frente);',
  31: 'frente->setAnt(nuevo);',
  33: 'frente = nuevo;',
  34: 'cantidad++;',
  35: '}',
  67: 'bool Bicola::eliminarFin(int& valor) {',
  68: 'if (estaVacia()) {',
  71: 'NodoDoble* aux = fin;',
  72: 'valor = aux->getDato();',
  73: 'fin = fin->getAnt();',
  74: 'if (fin == NULL) {',
  78: 'fin->setSig(NULL);',
  80: 'delete aux;',
  81: 'cantidad--;',
  82: 'return true;',
  83: '}',
};

export const LINEAS_COLA_PRIORIDAD: Readonly<Record<number, string>> = {
  24: 'bool ColaPrioridad::encolar(int valor, int prioridad) {',
  25: 'if (prioridad < 0 || prioridad > PRIORIDAD_MAX) {',
  28: 'NodoPrioridad* nuevo = new NodoPrioridad(valor, prioridad);',
  29: 'if (estaVacia() || prioridad < frente->getPrioridad()) {',
  31: 'nuevo->setSig(frente);',
  32: 'frente = nuevo;',
  36: 'NodoPrioridad* aux = frente;',
  37: 'while (aux->getSig() != NULL && aux->getSig()->getPrioridad() <= prioridad) {',
  38: 'aux = aux->getSig();',
  40: 'nuevo->setSig(aux->getSig());',
  41: 'aux->setSig(nuevo);',
  43: 'cantidad++;',
  44: 'return true;',
  45: '}',
  47: 'bool ColaPrioridad::desencolar(int& valor, int& prioridad) {',
  48: 'if (estaVacia()) {',
  49: 'return false;',
  51: 'NodoPrioridad* aux = frente;',
  52: 'valor = aux->getDato();',
  53: 'prioridad = aux->getPrioridad();',
  54: 'frente = frente->getSig();',
  55: 'delete aux;',
  56: 'cantidad--;',
  57: 'return true;',
  58: '}',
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

/** «5 8 3» del frente al fin (como mostrar), o «(vacía)». */
export function textoCola(datos: readonly number[]): string {
  return datos.length === 0 ? '(vacía)' : datos.map((d) => String(d)).join(' ');
}

/** «5(p1) 8(p3)» en el orden en que saldrán (como mostrar), o «(vacía)». */
export function textoPrioridad(elementos: readonly ElementoPrioridad[]): string {
  return elementos.length === 0
    ? '(vacía)'
    : elementos.map((e) => `${String(e.valor)}(p${String(e.prioridad)})`).join(' ');
}

/** «a, b y c». */
function enumerar(partes: readonly string[]): string {
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}

const agrupado = (op: Operacion): Operacion => ({ ...op, agrupar: true });

/** Una operación del modelo que tiene que salir bien (si no, el escenario está mal escrito). */
function estadoDe<T>(r: { readonly ok: boolean; readonly estado?: T }): T {
  if (!r.ok || r.estado === undefined)
    throw new ErrorEscenario('El modelo de cola no pudo hacer la operación.');
  return r.estado;
}

/** int x = 0; en main: desencolar(x) la recibe por referencia como valor. */
const declararX = (linea: number): Operacion =>
  agrupado({ op: 'declarar', linea, nombre: 'x', tipo: 'int', valor: { entero: 0 } });

type Parametro =
  | { readonly nombre: string; readonly valor: number }
  | { readonly nombre: string; readonly referenciaA: string };

/** Entra en un método de la cola de main: this con su dirección y los parámetros dados. */
const llamada = (
  linea: number,
  funcion: string,
  tipoThis: string,
  parametros: readonly Parametro[] = [],
): Operacion => ({
  op: 'llamar',
  linea,
  funcion,
  parametros: [
    { nombre: 'this', tipo: tipoThis, valor: { direccionDe: 'cola' } },
    ...parametros.map((p) =>
      'referenciaA' in p
        ? { nombre: p.nombre, tipo: 'int&', valor: { variable: p.referenciaA } }
        : { nombre: p.nombre, tipo: 'int', valor: { entero: p.valor } },
    ),
  ],
});

// ---------------------------------------------------------------------------
// Cola estática: lineal y circular

/** La cola lineal tras encolar estos datos y desencolar `salieron`. */
function linealCon(llegaron: readonly number[], salieron: number): ColaLineal {
  let c = colaLinealVacia(CAPACIDAD_COLA);
  for (const d of llegaron) c = estadoDe(encolarLineal(c, d));
  for (let k = 0; k < salieron; k++) c = estadoDe(desencolarLineal(c));
  return c;
}

/** La cola circular tras encolar estos datos y desencolar `salieron`. */
function circularCon(llegaron: readonly number[], salieron: number): ColaCircular {
  let c = colaCircularVacia(CAPACIDAD_COLA);
  for (const d of llegaron) c = estadoDe(encolarCircular(c, d));
  for (let k = 0; k < salieron; k++) c = estadoDe(desencolarCircular(c));
  return c;
}

function objetoLineal(linea: number, c: ColaLineal): Operacion {
  return agrupado({
    op: 'objeto',
    linea,
    nombre: 'cola',
    tipo: 'ColaLineal',
    campos: [
      { nombre: 'datos', tipo: 'int', arreglo: CAPACIDAD_COLA, valores: c.datos, vista: 'cola' },
      { nombre: 'frente', tipo: 'int', valor: { entero: c.frente } },
      { nombre: 'fin', tipo: 'int', valor: { entero: c.fin } },
    ],
  });
}

function objetoCircular(linea: number, c: ColaCircular): Operacion {
  return agrupado({
    op: 'objeto',
    linea,
    nombre: 'cola',
    tipo: 'ColaCircular',
    campos: [
      {
        nombre: 'datos',
        tipo: 'int',
        arreglo: CAPACIDAD_COLA,
        valores: c.datos,
        vista: 'circular',
      },
      { nombre: 'frente', tipo: 'int', valor: { entero: c.frente } },
      { nombre: 'fin', tipo: 'int', valor: { entero: c.fin } },
      { nombre: 'cantidad', tipo: 'int', valor: { entero: c.cantidad } },
    ],
  });
}

/** «el 5 y el 8». */
const losQue = (datos: readonly number[]) => enumerar(datos.map((d) => `el ${String(d)}`));

/** desencolar(x) de la lineal con 5 llegadas y 1 salida: frente avanza y la celda se pierde. */
export function escenarioLinealDesencolar(entrada: readonly number[]): Escenario {
  const llegaron = comprobarDatos(entrada, DATOS_LINEAL_DESENCOLAR, 'desencolar');
  const antes = linealCon(llegaron, 1);
  const r = desencolarLineal(antes);
  const queda = estadoDe(r);
  if (!r.ok) throw new ErrorEscenario('El modelo de cola no pudo desencolar.');
  const perdidas = queda.frente;
  const indices = enumerar(Array.from({ length: perdidas }, (_, k) => `[${String(k)}]`));
  const celdasPerdidas =
    perdidas === 1 ? `la celda ${indices} ya no se usa` : `las celdas ${indices} ya no se usan`;
  const libres = perdidas === 1 ? '1 libre' : `${String(perdidas)} libres`;
  const ops: Operacion[] = [
    declararX(40),
    objetoLineal(40, antes),
    llamada(40, 'desencolar', 'ColaLineal*', [{ nombre: 'valor', referenciaA: 'x' }]),
    {
      op: 'nota',
      linea: 40,
      mensaje: `Llegaron ${textoCola(llegaron)}, en ese orden, y ya salió ${losQue(llegaron.slice(0, 1))}: frente está en [${String(antes.frente)}] y fin en [${String(antes.fin)}], la última celda.`,
    },
    {
      op: 'nota',
      linea: 41,
      mensaje: `¿estaVacia()? fin (${String(antes.fin)}) no es menor que frente (${String(antes.frente)}): hay algo que sacar.`,
    },
    {
      op: 'asignar',
      linea: 44,
      nombre: 'valor',
      valor: { apuntado: 'datos', indice: antes.frente },
    },
    { op: 'asignar', linea: 46, nombre: 'frente', valor: { entero: queda.frente } },
    {
      op: 'nota',
      linea: 47,
      mensaje: `return true: x de main vale ${String(r.valor)} y la cola queda ${textoCola(contenidoLineal(queda))}. frente nunca vuelve atrás: ${celdasPerdidas}, y como fin está en [${String(CAPACIDAD_COLA - 1)}], estaLlena() dice que sí aunque hay ${libres}. Es el espacio perdido; la cola circular lo arregla.`,
    },
    { op: 'volver', linea: 48 },
  ];
  return { lineas: CODIGO_LINEAL_DESENCOLAR.hasta, funcion: 'main', operaciones: ops };
}

/** encolar(valor) en la circular con 5 llegadas y 2 salidas: fin da la vuelta a [0]. */
export function escenarioCircularEncolar(entrada: readonly number[]): Escenario {
  const d = comprobarDatos(entrada, DATOS_CIRCULAR_ENCOLAR, 'encolar');
  const llegaron = d.slice(0, CAPACIDAD_COLA);
  const v = dato(d, CAPACIDAD_COLA);
  const antes = circularCon(llegaron, 2);
  const queda = estadoDe(encolarCircular(antes, v));
  const ops: Operacion[] = [
    objetoCircular(32, antes),
    llamada(32, 'encolar', 'ColaCircular*', [{ nombre: 'valor', valor: v }]),
    {
      op: 'nota',
      linea: 32,
      mensaje: `Llegaron ${textoCola(llegaron)}, en ese orden, y ya salieron ${losQue(llegaron.slice(0, 2))}: frente está en [${String(antes.frente)}], fin en [${String(antes.fin)}] y cantidad es ${String(antes.cantidad)}. Ahora llega el ${String(v)}.`,
    },
    {
      op: 'nota',
      linea: 33,
      mensaje: `¿estaLlena()? cantidad es ${String(antes.cantidad)} y caben ${String(CAPACIDAD_COLA)}: no, hay lugar.`,
    },
    agrupado({ op: 'asignar', linea: 37, nombre: 'fin', valor: { entero: queda.fin } }),
    {
      op: 'nota',
      linea: 37,
      mensaje: `fin = (${String(antes.fin)} + 1) % ${String(CAPACIDAD_COLA)} = ${String(queda.fin)}: después de la última celda sigue la [0], que quedó libre cuando salió el ${String(dato(llegaron, 0))}.`,
    },
    { op: 'escribir', linea: 38, puntero: 'datos', indice: queda.fin, valor: v },
    { op: 'asignar', linea: 39, nombre: 'cantidad', valor: { entero: queda.cantidad } },
    {
      op: 'nota',
      linea: 40,
      mensaje: `return true: la cola queda ${textoCola(contenidoCircular(queda))}, de [${String(queda.frente)}] a [${String(queda.fin)}] dando la vuelta. Con la cola lineal, el ${String(v)} no habría entrado.`,
    },
    { op: 'volver', linea: 41 },
  ];
  return { lineas: CODIGO_CIRCULAR_ENCOLAR.hasta, funcion: 'main', operaciones: ops };
}

/** La trampa: avanzar fin sin el módulo. */
export const CODIGO_SIN_MODULO: readonly string[] = [
  'bool ColaCircular::encolar(int valor) {',
  '    if (estaLlena()) {',
  '        return false;',
  '    }',
  '    // MAL: avanza fin sin el modulo.',
  '    fin = fin + 1;',
  '    *(datos + fin) = valor;                 // datos[fin] = valor;',
  '    cantidad++;',
  '    return true;',
  '}',
];

/** Con la circular de partida (frente 2, fin 4), encolar(1) sin el módulo: datos[5] no existe. */
export function escenarioSinModulo(): Escenario {
  const llegaron = DATOS_CIRCULAR_ENCOLAR.porDefecto.slice(0, CAPACIDAD_COLA);
  const v = dato(DATOS_CIRCULAR_ENCOLAR.porDefecto, CAPACIDAD_COLA);
  const antes = circularCon(llegaron, 2);
  const cantidad = antes.cantidad + 1;
  // Lo que mostrar() creería que hay: desde frente, cantidad celdas dando la vuelta.
  const cree = contenidoCircular({ ...antes, cantidad });
  const ops: Operacion[] = [
    objetoCircular(1, antes),
    llamada(1, 'encolar', 'ColaCircular*', [{ nombre: 'valor', valor: v }]),
    {
      op: 'nota',
      linea: 2,
      mensaje: `¿estaLlena()? cantidad es ${String(antes.cantidad)}: no, hay lugar (en [0] y [1]).`,
    },
    agrupado({ op: 'asignar', linea: 6, nombre: 'fin', valor: { entero: antes.fin + 1 } }),
    {
      op: 'nota',
      linea: 6,
      mensaje: `fin = ${String(antes.fin)} + 1 = ${String(antes.fin + 1)}. Sin el módulo, fin no vuelve a [0]: datos solo llega hasta [${String(CAPACIDAD_COLA - 1)}].`,
    },
    { op: 'escribir', linea: 7, puntero: 'datos', indice: antes.fin + 1, valor: v },
    { op: 'asignar', linea: 8, nombre: 'cantidad', valor: { entero: cantidad } },
    {
      op: 'nota',
      linea: 9,
      mensaje: `return true dice que salió bien, pero el ${String(v)} se escribió fuera del arreglo, sobre memoria de otra cosa. Y como cantidad es ${String(cantidad)}, mostrar() daría ${textoCola(cree)}: vuelve a contar el ${String(dato(llegaron, 0))}, que ya había salido. Corrección: fin = (fin + 1) % MAX_CIRCULAR;`,
    },
    { op: 'volver', linea: 10 },
  ];
  return { lineas: CODIGO_SIN_MODULO.length, funcion: 'main', operaciones: ops };
}

/** Pausas de desencolar de la lineal (antes de tomar el frente y antes de mover frente). */
export const PAUSAS_LINEAL_DESENCOLAR: readonly PausaPrediccion[] = [
  {
    linea: 44,
    pregunta: '¿Qué valor recibe valor, que es la x de main?',
    opciones: [
      {
        texto: 'El de datos[frente]: el que llegó primero de los que esperan',
        porque:
          'Correcto: una cola saca primero al que llegó antes, y frente es su índice. Como valor es una referencia, llega a la x de main.',
      },
      {
        texto: 'El de datos[fin]: el último que llegó',
        porque: 'Eso haría una pila. En una cola, el último que llegó sale al final.',
      },
      {
        texto: 'El de datos[0], la primera celda',
        porque:
          'datos[0] es la primera celda, no el primero que espera: ese ya salió. El que sale está en frente.',
      },
    ],
    correcta: 0,
  },
  {
    linea: 46,
    pregunta: 'Después de frente++, ¿qué pasa con la celda que deja?',
    opciones: [
      {
        texto: 'Se borra y queda en 0',
        porque:
          'Nadie escribe un 0: frente++ solo cambia el número de frente. El dato sigue escrito.',
      },
      {
        texto: 'Los datos se corren un lugar hacia [0]',
        porque:
          'Nada se mueve: correr los datos sería O(n) y desencolar es O(1). Solo avanza frente.',
      },
      {
        texto: 'Sigue escrita, pero queda fuera y la cola lineal no la vuelve a usar',
        porque:
          'Correcto: frente y fin solo avanzan. Cuando fin llega a la última celda, la cola lineal dice que está llena aunque queden celdas libres delante.',
      },
    ],
    correcta: 2,
  },
];

/** Pausas de encolar de la circular (antes de mover fin y antes de contar). */
export const PAUSAS_CIRCULAR_ENCOLAR: readonly PausaPrediccion[] = [
  {
    linea: 37,
    pregunta: 'fin está en la última celda. ¿A qué celda pasa?',
    opciones: [
      {
        texto: 'A la siguiente, aunque no exista',
        porque:
          'Eso pasaría sin el módulo: se escribiría fuera del arreglo. El módulo de MAX_CIRCULAR evita justo eso.',
      },
      {
        texto: 'A [0]: el módulo da la vuelta',
        porque:
          'Correcto: 4 + 1 = 5, y el resto de dividir 5 entre 5 es 0. En una cola circular, después de la última celda sigue la primera, si está libre.',
      },
      {
        texto: 'A ninguna: la cola está llena',
        porque:
          'Está llena solo si cantidad es igual a la capacidad. Aquí quedan celdas libres al principio del arreglo.',
      },
    ],
    correcta: 1,
  },
  {
    linea: 39,
    pregunta: '¿Para qué lleva la cola circular el campo cantidad?',
    opciones: [
      {
        texto: 'Para distinguir vacía de llena: con frente y fin solos, las dos se ven igual',
        porque:
          'Correcto: al dar la vuelta, fin puede quedar justo antes de frente tanto con la cola vacía como con la llena. cantidad lo decide.',
      },
      {
        texto: 'Para saber en qué celda escribir',
        porque: 'La celda la da fin. cantidad solo cuenta cuántos hay.',
      },
      {
        texto: 'Solo para mostrarlo en pantalla',
        porque:
          'estaVacia y estaLlena dependen de cantidad: sin él, la circular no sabría si está llena.',
      },
    ],
    correcta: 0,
  },
];

// ---------------------------------------------------------------------------
// Cola dinámica

/** ColaDinamica cola; con estos datos (del frente al fin), antes de la llamada. */
function prepararDinamica(linea: number, datos: readonly number[]): Operacion[] {
  const ops: Operacion[] = [
    {
      op: 'objeto',
      linea,
      nombre: 'cola',
      tipo: 'ColaDinamica',
      campos: [
        { nombre: 'frente', tipo: 'Nodo*', valor: { nulo: true } },
        { nombre: 'fin', tipo: 'Nodo*', valor: { nulo: true } },
        { nombre: 'cantidad', tipo: 'int', valor: { entero: 0 } },
      ],
    },
  ];
  // En el orden de la cola: el frente recibe la primera dirección del heap, así el
  // dibujo se lee de arriba abajo como mostrar y las flechas bajan.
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
      ops.push({ op: 'asignar', linea, nombre: 'cola.frente', valor: { variable: 'tmp' } });
    } else {
      ops.push({
        op: 'campo',
        linea,
        puntero: 'cola.fin',
        campo: 'sig',
        valor: { variable: 'tmp' },
      });
    }
    ops.push({ op: 'asignar', linea, nombre: 'cola.fin', valor: { variable: 'tmp' } });
  });
  ops.push(
    { op: 'asignar', linea, nombre: 'cola.cantidad', valor: { entero: datos.length } },
    { op: 'fuera', linea, nombre: 'tmp' },
  );
  return ops.map(agrupado);
}

/** encolar(valor) con 3 nodos: el nuevo se engancha detrás de fin y pasa a ser fin. */
export function escenarioDinamicaEncolar(entrada: readonly number[]): Escenario {
  const d = comprobarDatos(entrada, DATOS_NODOS_INSERTAR, 'encolar');
  const datos = [dato(d, 0), dato(d, 1), dato(d, 2)];
  const v = dato(d, 3);
  const queda = [...datos, v];
  const ops: Operacion[] = [
    ...prepararDinamica(25, datos),
    llamada(25, 'encolar', 'ColaDinamica*', [{ nombre: 'valor', valor: v }]),
    {
      op: 'nuevo',
      linea: 26,
      nombre: 'nuevo',
      tipo: 'Nodo',
      campos: [
        { nombre: 'dato', valor: { variable: 'valor' } },
        { nombre: 'sig', valor: { nulo: true } },
      ],
    },
    {
      op: 'nota',
      linea: 27,
      mensaje: `¿estaVacia()? No: frente apunta al ${String(dato(datos, 0))}.`,
    },
    { op: 'campo', linea: 31, puntero: 'fin', campo: 'sig', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 33, nombre: 'fin', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 34, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 35,
      mensaje: `La cola queda ${textoCola(queda)} (del frente al fin): el ${String(v)} entró detrás de fin sin recorrer nada, y frente no se movió.`,
    },
    { op: 'volver', linea: 35 },
  ];
  return { lineas: CODIGO_DINAMICA_ENCOLAR.hasta, funcion: 'main', operaciones: ops };
}

/** desencolar(x) de la dinámica con estos datos: sale el frente; si era el único, fin va a NULL. */
function desencolarDinamica(datos: readonly number[]): Escenario {
  const primero = dato(datos, 0);
  const queda = datos.slice(1);
  const ops: Operacion[] = [
    declararX(37),
    ...prepararDinamica(37, datos),
    llamada(37, 'desencolar', 'ColaDinamica*', [{ nombre: 'valor', referenciaA: 'x' }]),
    { op: 'nota', linea: 38, mensaje: `¿estaVacia()? No: frente apunta al ${String(primero)}.` },
    { op: 'declarar', linea: 41, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'frente' } },
    { op: 'asignar', linea: 42, nombre: 'valor', valor: { campo: 'dato', de: 'aux' } },
    { op: 'asignar', linea: 43, nombre: 'frente', valor: { campo: 'sig', de: 'frente' } },
  ];
  if (queda.length === 0) {
    ops.push(
      {
        op: 'nota',
        linea: 45,
        mensaje: `¿frente == NULL? Sí: salió el único. fin todavía apunta al ${String(primero)}, el nodo que se va a liberar.`,
      },
      { op: 'asignar', linea: 46, nombre: 'fin', valor: { nulo: true } },
    );
  } else {
    ops.push({
      op: 'nota',
      linea: 45,
      mensaje: `¿frente == NULL? No: queda ${textoCola(queda)}. fin sigue en el ${String(dato(queda, queda.length - 1))}.`,
    });
  }
  ops.push(
    { op: 'liberar', linea: 48, puntero: 'aux', arreglo: false },
    { op: 'asignar', linea: 49, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 50,
      mensaje:
        queda.length === 0
          ? `return true: x de main vale ${String(primero)}. frente y fin en NULL: la cola quedó vacía. Solo aux, que muere al salir, apunta al bloque liberado.`
          : `return true: x de main vale ${String(primero)}, el primero que llegó, y la cola queda ${textoCola(queda)}. aux queda colgante, pero muere al salir.`,
    },
    { op: 'volver', linea: 51 },
  );
  return { lineas: CODIGO_DINAMICA_DESENCOLAR.hasta, funcion: 'main', operaciones: ops };
}

export function escenarioDinamicaDesencolar(entrada: readonly number[]): Escenario {
  return desencolarDinamica(comprobarDatos(entrada, DATOS_NODOS_SACAR, 'desencolar'));
}

export function escenarioDinamicaDesencolarUltimo(entrada: readonly number[]): Escenario {
  return desencolarDinamica(comprobarDatos(entrada, DATOS_NODO_UNICO, 'desencolar'));
}

/** La trampa: no poner fin en NULL cuando sale el último. */
export const CODIGO_SIN_FIN_NULL: readonly string[] = [
  'bool ColaDinamica::desencolar(int& valor) {',
  '    if (estaVacia()) {',
  '        return false;',
  '    }',
  '    Nodo* aux = frente;',
  '    valor = aux->getDato();',
  '    frente = frente->getSig();',
  '    // MAL: falta if (frente == NULL) { fin = NULL; }',
  '    delete aux;',
  '    cantidad--;',
  '    return true;',
  '}',
];

/** Con un solo nodo, desencolar sin poner fin en NULL: fin queda colgante. */
export function escenarioSinFinNull(): Escenario {
  const unico = dato(DATOS_NODO_UNICO.porDefecto, 0);
  const ops: Operacion[] = [
    declararX(1),
    ...prepararDinamica(1, [unico]),
    llamada(1, 'desencolar', 'ColaDinamica*', [{ nombre: 'valor', referenciaA: 'x' }]),
    { op: 'nota', linea: 2, mensaje: `¿estaVacia()? No: frente apunta al ${String(unico)}.` },
    { op: 'declarar', linea: 5, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'frente' } },
    { op: 'asignar', linea: 6, nombre: 'valor', valor: { campo: 'dato', de: 'aux' } },
    { op: 'asignar', linea: 7, nombre: 'frente', valor: { campo: 'sig', de: 'frente' } },
    {
      op: 'nota',
      linea: 8,
      mensaje: `frente es NULL: salió el único. Pero fin sigue apuntando al ${String(unico)}, y nadie lo cambia.`,
    },
    { op: 'liberar', linea: 9, puntero: 'aux', arreglo: false },
    { op: 'asignar', linea: 10, nombre: 'cantidad', valor: { entero: 0 } },
    {
      op: 'nota',
      linea: 11,
      mensaje: `x de main vale ${String(unico)}, pero fin quedó colgante. Con este ColaDinamica nada lo lee todavía (estaVacia y verFin miran frente; encolar reasigna fin), pero basta un método que use fin sin mirar frente. Corrección: if (frente == NULL) { fin = NULL; }`,
    },
    { op: 'volver', linea: 12 },
  ];
  return { lineas: CODIGO_SIN_FIN_NULL.length, funcion: 'main', operaciones: ops };
}

/** Pausas de desencolar de la dinámica (antes de mover frente y antes del delete). */
export const PAUSAS_DINAMICA_DESENCOLAR: readonly PausaPrediccion[] = [
  {
    linea: 43,
    pregunta: 'Después de frente = frente->getSig(), ¿a qué apunta frente?',
    opciones: [
      {
        texto: 'Al segundo nodo, que pasa a ser el primero',
        porque:
          'Correcto: frente salta al siguiente. El que sale solo queda apuntado por aux, que se usa para liberarlo.',
      },
      {
        texto: 'A NULL, porque el nodo va a desaparecer',
        porque:
          'frente toma el sig del primero: es NULL solo si no había nadie más. Con más nodos, apunta al segundo.',
      },
      {
        texto: 'Al último nodo, el de fin',
        porque: 'fin es el otro extremo. Desencolar saca por el frente y solo avanza un nodo.',
      },
    ],
    correcta: 0,
  },
  {
    linea: 48,
    pregunta: 'delete aux: ¿qué se libera?',
    opciones: [
      {
        texto: 'El nodo de fin',
        porque: 'aux se copió de frente, no de fin: el último sigue en la cola.',
      },
      {
        texto: 'Toda la cola',
        porque:
          'delete libera un solo bloque, el que apunta aux. Vaciar la cola es trabajo de vaciar() o del destructor.',
      },
      {
        texto: 'El nodo que salió: aux es el único puntero que le queda',
        porque:
          'Correcto: frente ya avanzó, así que sin aux no habría cómo liberarlo. Su dato ya se copió en valor.',
      },
    ],
    correcta: 2,
  },
];

// ---------------------------------------------------------------------------
// Bicola

/** Bicola cola; con estos datos (del frente al fin), con ant y sig, antes de la llamada. */
function prepararBicola(linea: number, datos: readonly number[]): Operacion[] {
  const ops: Operacion[] = [
    {
      op: 'objeto',
      linea,
      nombre: 'cola',
      tipo: 'Bicola',
      campos: [
        { nombre: 'frente', tipo: 'NodoDoble*', valor: { nulo: true } },
        { nombre: 'fin', tipo: 'NodoDoble*', valor: { nulo: true } },
        { nombre: 'cantidad', tipo: 'int', valor: { entero: 0 } },
      ],
    },
  ];
  datos.forEach((d, i) => {
    ops.push({
      op: 'nuevo',
      linea,
      nombre: 'tmp',
      tipo: 'NodoDoble',
      campos: [
        { nombre: 'dato', valor: { entero: d } },
        { nombre: 'ant', valor: i === 0 ? { nulo: true } : { variable: 'cola.fin' } },
        { nombre: 'sig', valor: { nulo: true } },
      ],
    });
    ops.push(
      i === 0
        ? { op: 'asignar', linea, nombre: 'cola.frente', valor: { variable: 'tmp' } }
        : { op: 'campo', linea, puntero: 'cola.fin', campo: 'sig', valor: { variable: 'tmp' } },
    );
    ops.push({ op: 'asignar', linea, nombre: 'cola.fin', valor: { variable: 'tmp' } });
  });
  ops.push(
    { op: 'asignar', linea, nombre: 'cola.cantidad', valor: { entero: datos.length } },
    { op: 'fuera', linea, nombre: 'tmp' },
  );
  return ops.map(agrupado);
}

/** «Ida: 7 5 8 3. Vuelta: 3 8 5 7.» */
const idaYVuelta = (datos: readonly number[]) =>
  `Ida: ${textoCola(datos)}. Vuelta: ${textoCola([...datos].reverse())}.`;

/** insertarFrente(valor) con 3 nodos: dos enlaces nuevos y frente al día. */
export function escenarioBicolaInsertarFrente(entrada: readonly number[]): Escenario {
  const d = comprobarDatos(entrada, DATOS_NODOS_INSERTAR, 'insertarFrente');
  const datos = [dato(d, 0), dato(d, 1), dato(d, 2)];
  const v = dato(d, 3);
  const queda = [v, ...datos];
  const ops: Operacion[] = [
    ...prepararBicola(25, datos),
    llamada(25, 'insertarFrente', 'Bicola*', [{ nombre: 'valor', valor: v }]),
    {
      op: 'nuevo',
      linea: 26,
      nombre: 'nuevo',
      tipo: 'NodoDoble',
      campos: [
        { nombre: 'dato', valor: { variable: 'valor' } },
        { nombre: 'ant', valor: { nulo: true } },
        { nombre: 'sig', valor: { nulo: true } },
      ],
    },
    {
      op: 'nota',
      linea: 27,
      mensaje: `¿estaVacia()? No: frente apunta al ${String(dato(datos, 0))}.`,
    },
    { op: 'campo', linea: 30, puntero: 'nuevo', campo: 'sig', valor: { variable: 'frente' } },
    { op: 'campo', linea: 31, puntero: 'frente', campo: 'ant', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 33, nombre: 'frente', valor: { variable: 'nuevo' } },
    { op: 'asignar', linea: 34, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 35,
      mensaje: `${idaYVuelta(queda)} Dos enlaces nuevos (el sig del nuevo y el ant del viejo primero) y frente al día, sin recorrer.`,
    },
    { op: 'volver', linea: 35 },
  ];
  return { lineas: CODIGO_BICOLA_INSERTAR_FRENTE.hasta, funcion: 'main', operaciones: ops };
}

/** eliminarFin(x) con 3 nodos: fin retrocede por ant y se corta el sig del nuevo último. */
export function escenarioBicolaEliminarFin(entrada: readonly number[]): Escenario {
  const datos = comprobarDatos(entrada, DATOS_NODOS_SACAR, 'eliminarFin');
  const ultimo = dato(datos, datos.length - 1);
  const queda = datos.slice(0, -1);
  const ops: Operacion[] = [
    declararX(67),
    ...prepararBicola(67, datos),
    llamada(67, 'eliminarFin', 'Bicola*', [{ nombre: 'valor', referenciaA: 'x' }]),
    {
      op: 'nota',
      linea: 68,
      mensaje: `¿estaVacia()? No: frente apunta al ${String(dato(datos, 0))}.`,
    },
    { op: 'declarar', linea: 71, nombre: 'aux', tipo: 'NodoDoble*', valor: { variable: 'fin' } },
    { op: 'asignar', linea: 72, nombre: 'valor', valor: { campo: 'dato', de: 'aux' } },
    { op: 'asignar', linea: 73, nombre: 'fin', valor: { campo: 'ant', de: 'fin' } },
    {
      op: 'nota',
      linea: 74,
      mensaje: `¿fin == NULL? No: el ${String(dato(queda, queda.length - 1))} quedó como último.`,
    },
    { op: 'campo', linea: 78, puntero: 'fin', campo: 'sig', valor: { nulo: true } },
    { op: 'liberar', linea: 80, puntero: 'aux', arreglo: false },
    { op: 'asignar', linea: 81, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 82,
      mensaje: `return true: x de main vale ${String(ultimo)}. ${idaYVuelta(queda)} Sin recorrer: el ant del último llevó directo al penúltimo.`,
    },
    { op: 'volver', linea: 83 },
  ];
  return { lineas: CODIGO_BICOLA_ELIMINAR_FIN.hasta, funcion: 'main', operaciones: ops };
}

/** La trampa: no cortar el sig del nuevo último. */
export const CODIGO_SIN_CORTAR_SIG: readonly string[] = [
  'bool Bicola::eliminarFin(int& valor) {',
  '    if (estaVacia()) {',
  '        return false;',
  '    }',
  '    NodoDoble* aux = fin;',
  '    valor = aux->getDato();',
  '    fin = fin->getAnt();',
  '    if (fin == NULL) {',
  '        frente = NULL;',
  '    }',
  '    // MAL: falta else { fin->setSig(NULL); }',
  '    delete aux;',
  '    cantidad--;',
  '    return true;',
  '}',
];

/** Con la bicola 5 8 3, eliminarFin sin cortar el sig del 8: queda colgante. */
export function escenarioSinCortarSig(): Escenario {
  const datos = DATOS_NODOS_SACAR.porDefecto;
  const ultimo = dato(datos, datos.length - 1);
  const nuevoUltimo = dato(datos, datos.length - 2);
  const ops: Operacion[] = [
    declararX(1),
    ...prepararBicola(1, datos),
    llamada(1, 'eliminarFin', 'Bicola*', [{ nombre: 'valor', referenciaA: 'x' }]),
    {
      op: 'nota',
      linea: 2,
      mensaje: `¿estaVacia()? No: frente apunta al ${String(dato(datos, 0))}.`,
    },
    { op: 'declarar', linea: 5, nombre: 'aux', tipo: 'NodoDoble*', valor: { variable: 'fin' } },
    { op: 'asignar', linea: 6, nombre: 'valor', valor: { campo: 'dato', de: 'aux' } },
    { op: 'asignar', linea: 7, nombre: 'fin', valor: { campo: 'ant', de: 'fin' } },
    {
      op: 'nota',
      linea: 8,
      mensaje: `¿fin == NULL? No... y no hay else: el sig del ${String(nuevoUltimo)} sigue apuntando al ${String(ultimo)}.`,
    },
    { op: 'liberar', linea: 12, puntero: 'aux', arreglo: false },
    { op: 'asignar', linea: 13, nombre: 'cantidad', valor: { entero: datos.length - 1 } },
    {
      op: 'nota',
      linea: 14,
      mensaje: `De vuelta se ve bien (${textoCola([...datos.slice(0, -1)].reverse())}), pero el sig del ${String(nuevoUltimo)} es colgante: mostrar, de ida, pasa del ${String(nuevoUltimo)} a un bloque liberado (comportamiento indefinido). Corrección: else { fin->setSig(NULL); }.`,
    },
    { op: 'volver', linea: 15 },
  ];
  return { lineas: CODIGO_SIN_CORTAR_SIG.length, funcion: 'main', operaciones: ops };
}

/** Pausas de eliminarFin (antes de mover fin y antes de cortar el sig). */
export const PAUSAS_BICOLA_ELIMINAR_FIN: readonly PausaPrediccion[] = [
  {
    linea: 73,
    pregunta: 'fin = fin->getAnt(): ¿a qué nodo pasa fin?',
    opciones: [
      {
        texto: 'Al penúltimo, por el ant del último',
        porque:
          'Correcto: el ant del último guarda la dirección del penúltimo. Por eso la bicola saca del final sin recorrer.',
      },
      {
        texto: 'A NULL',
        porque: 'Solo si el que sale era el único. Aquí quedan nodos delante.',
      },
      {
        texto: 'Al primero, el de frente',
        porque: 'ant lleva al vecino de la izquierda, no al primero: fin retrocede un solo nodo.',
      },
    ],
    correcta: 0,
  },
  {
    linea: 78,
    pregunta: '¿Por qué hace falta fin->setSig(NULL)?',
    opciones: [
      {
        texto: 'Por estilo: sin esa línea funciona igual',
        porque:
          'Sin ella, el sig del nuevo último apunta al nodo que se va a liberar: mostrar, de ida, leería memoria liberada.',
      },
      {
        texto: 'Para liberar el nodo que sale',
        porque: 'Eso lo hace delete aux. setSig(NULL) solo cambia el enlace del nuevo último.',
      },
      {
        texto: 'Porque el sig del nuevo último todavía apunta al que se va a liberar',
        porque:
          'Correcto: hay que cortar ese enlace antes del delete, como en una lista doble. Si no, queda colgante.',
      },
    ],
    correcta: 2,
  },
];

// ---------------------------------------------------------------------------
// Cola de prioridad (0 es la más urgente)

/** ColaPrioridad cola; con estos elementos en el orden en que saldrán, antes de la llamada. */
function prepararPrioridad(linea: number, elementos: readonly ElementoPrioridad[]): Operacion[] {
  const ops: Operacion[] = [
    {
      op: 'objeto',
      linea,
      nombre: 'cola',
      tipo: 'ColaPrioridad',
      campos: [
        { nombre: 'frente', tipo: 'NodoPrioridad*', valor: { nulo: true } },
        { nombre: 'cantidad', tipo: 'int', valor: { entero: 0 } },
      ],
    },
  ];
  elementos.forEach((e, i) => {
    ops.push({
      op: 'nuevo',
      linea,
      nombre: 'tmp',
      tipo: 'NodoPrioridad',
      campos: [
        { nombre: 'dato', valor: { entero: e.valor } },
        { nombre: 'prioridad', valor: { entero: e.prioridad } },
        { nombre: 'sig', valor: { nulo: true } },
      ],
    });
    if (i === 0) {
      ops.push(
        { op: 'asignar', linea, nombre: 'cola.frente', valor: { variable: 'tmp' } },
        {
          op: 'declarar',
          linea,
          nombre: 'ult',
          tipo: 'NodoPrioridad*',
          valor: { variable: 'tmp' },
        },
      );
    } else {
      ops.push(
        { op: 'campo', linea, puntero: 'ult', campo: 'sig', valor: { variable: 'tmp' } },
        { op: 'asignar', linea, nombre: 'ult', valor: { variable: 'tmp' } },
      );
    }
  });
  ops.push({ op: 'asignar', linea, nombre: 'cola.cantidad', valor: { entero: elementos.length } });
  if (elementos.length > 0) {
    ops.push({ op: 'fuera', linea, nombre: 'tmp' }, { op: 'fuera', linea, nombre: 'ult' });
  }
  return ops.map(agrupado);
}

/** El nodo nuevo de encolar, con el valor y la prioridad de sus parámetros. */
const nodoPrioridadNuevo = (linea: number): Operacion => ({
  op: 'nuevo',
  linea,
  nombre: 'nuevo',
  tipo: 'NodoPrioridad',
  campos: [
    { nombre: 'dato', valor: { variable: 'valor' } },
    { nombre: 'prioridad', valor: { variable: 'prioridad' } },
    { nombre: 'sig', valor: { nulo: true } },
  ],
});

/** «el 5 (prioridad 1)». */
const conPrioridad = (e: ElementoPrioridad) =>
  `el ${String(e.valor)} (prioridad ${String(e.prioridad)})`;

/** encolar(valor, prioridad) con la partida 5(p1) 8(p3) 3(p3): inserción ordenada y estable. */
export function escenarioPrioridadEncolar(entrada: readonly number[]): Escenario {
  const d = comprobarDatos(entrada, DATOS_PRIORIDAD_ENCOLAR, 'encolar');
  const v = dato(d, 0);
  const p = dato(d, 1);
  const antes = PARTIDA_PRIORIDAD;
  const r = encolarPrioridad({ datos: antes }, v, p);
  const queda = estadoDe(r).datos;
  if (!r.ok) throw new ErrorEscenario('El modelo de cola no pudo encolar.');
  const posicion = r.valor;
  const primero = antes[0];
  if (primero === undefined) throw new ErrorEscenario('La partida no puede estar vacía.');
  const ops: Operacion[] = [
    ...prepararPrioridad(24, antes),
    llamada(24, 'encolar', 'ColaPrioridad*', [
      { nombre: 'valor', valor: v },
      { nombre: 'prioridad', valor: p },
    ]),
    {
      op: 'nota',
      linea: 25,
      mensaje: `¿prioridad < 0 || prioridad > ${String(PRIORIDAD_MAX)}? No: ${String(p)} está entre 0 (la más urgente) y ${String(PRIORIDAD_MAX)}.`,
    },
    nodoPrioridadNuevo(28),
  ];
  if (posicion === 0) {
    ops.push(
      {
        op: 'nota',
        linea: 29,
        mensaje: `¿estaVacia() || ${String(p)} < ${String(primero.prioridad)}? Sí: el ${String(v)} es más urgente que ${conPrioridad(primero)}, porque el número menor es la mayor prioridad. Pasa a ser el frente.`,
      },
      { op: 'campo', linea: 31, puntero: 'nuevo', campo: 'sig', valor: { variable: 'frente' } },
      { op: 'asignar', linea: 32, nombre: 'frente', valor: { variable: 'nuevo' } },
    );
  } else {
    ops.push(
      {
        op: 'nota',
        linea: 29,
        mensaje: `¿estaVacia() || ${String(p)} < ${String(primero.prioridad)}? No: ${conPrioridad(primero)} es igual o más urgente. Hay que buscar el lugar.`,
      },
      {
        op: 'declarar',
        linea: 36,
        nombre: 'aux',
        tipo: 'NodoPrioridad*',
        valor: { variable: 'frente' },
      },
    );
    // aux avanza mientras el siguiente tenga prioridad menor o igual: posicion - 1 veces.
    for (let k = 1; k < posicion; k++) {
      const siguiente = antes[k];
      if (siguiente === undefined) throw new ErrorEscenario('Posición fuera de la partida.');
      ops.push(
        {
          op: 'nota',
          linea: 37,
          mensaje: `El siguiente de aux es ${conPrioridad(siguiente)}: ¿${String(siguiente.prioridad)} <= ${String(p)}? Sí, es igual o más urgente: aux avanza.`,
        },
        { op: 'asignar', linea: 38, nombre: 'aux', valor: { campo: 'sig', de: 'aux' } },
      );
    }
    const despues = antes[posicion];
    ops.push(
      {
        op: 'nota',
        linea: 37,
        mensaje:
          despues === undefined
            ? 'aux es el último: no tiene siguiente. El nuevo va al final.'
            : `El siguiente de aux es ${conPrioridad(despues)}: ¿${String(despues.prioridad)} <= ${String(p)}? No, es menos urgente: el nuevo va justo antes.`,
      },
      {
        op: 'campo',
        linea: 40,
        puntero: 'nuevo',
        campo: 'sig',
        valor: { campo: 'sig', de: 'aux' },
      },
      { op: 'campo', linea: 41, puntero: 'aux', campo: 'sig', valor: { variable: 'nuevo' } },
    );
  }
  const iguales = antes.filter((e) => e.prioridad === p).length;
  ops.push(
    { op: 'asignar', linea: 43, nombre: 'cantidad', valor: { entero: queda.length } },
    {
      op: 'nota',
      linea: 44,
      mensaje: `return true: en el orden en que saldrán, ${textoPrioridad(queda)}.${iguales === 0 ? '' : ` El ${String(v)} quedó detrás ${iguales === 1 ? 'del que tiene su misma prioridad, porque llegó antes' : `de los ${String(iguales)} que tienen su misma prioridad, porque llegaron antes`}.`}`,
    },
    { op: 'volver', linea: 45 },
  );
  return { lineas: CODIGO_PRIORIDAD_ENCOLAR.hasta, funcion: 'main', operaciones: ops };
}

/**
 * Atender por turnos: llegan los turnos 1 a 4 con sus prioridades (0 = la más
 * urgente) y se llama a desencolar hasta vaciar la cola. Así atiende Banco a los
 * que tienen prioridad.
 */
export function escenarioTurnos(entrada: readonly number[]): Escenario {
  const prioridades = comprobarDatos(entrada, DATOS_TURNOS, 'turnos');
  let c = colaPrioridadVacia();
  prioridades.forEach((p, k) => {
    c = estadoDe(encolarPrioridad(c, k + 1, p));
  });
  const orden = c.datos;
  const llegada = enumerar(prioridades.map((p) => String(p)));
  // En main, turno y p reciben por referencia el turno que pasa y su prioridad.
  const ops: Operacion[] = [
    agrupado({ op: 'declarar', linea: 47, nombre: 'turno', tipo: 'int', valor: { entero: 0 } }),
    agrupado({ op: 'declarar', linea: 47, nombre: 'p', tipo: 'int', valor: { entero: 0 } }),
    ...prepararPrioridad(47, orden),
  ];
  const refs: readonly Parametro[] = [
    { nombre: 'valor', referenciaA: 'turno' },
    { nombre: 'prioridad', referenciaA: 'p' },
  ];
  orden.forEach((e, k) => {
    const quedan = orden.slice(k + 1);
    ops.push(llamada(47, 'desencolar', 'ColaPrioridad*', refs));
    if (k === 0) {
      ops.push({
        op: 'nota',
        linea: 47,
        mensaje: `Llegaron los turnos 1 a ${String(orden.length)} con prioridades ${llegada}, en ese orden (0 es la más urgente). encolar ya los dejó en el orden en que pasarán: ${textoPrioridad(orden)}.`,
      });
    }
    ops.push(
      {
        op: 'nota',
        linea: 48,
        mensaje: `¿estaVacia()? No: ${orden.length - k === 1 ? 'queda 1' : `quedan ${String(orden.length - k)}`}.`,
      },
      {
        op: 'declarar',
        linea: 51,
        nombre: 'aux',
        tipo: 'NodoPrioridad*',
        valor: { variable: 'frente' },
      },
      { op: 'asignar', linea: 52, nombre: 'valor', valor: { campo: 'dato', de: 'aux' } },
      { op: 'asignar', linea: 53, nombre: 'prioridad', valor: { campo: 'prioridad', de: 'aux' } },
      { op: 'asignar', linea: 54, nombre: 'frente', valor: { campo: 'sig', de: 'frente' } },
      { op: 'liberar', linea: 55, puntero: 'aux', arreglo: false },
      { op: 'asignar', linea: 56, nombre: 'cantidad', valor: { entero: quedan.length } },
      {
        op: 'nota',
        linea: 57,
        mensaje: `return true: pasa el turno ${String(e.valor)} (prioridad ${String(e.prioridad)}). Esperan: ${textoPrioridad(quedan)}.`,
      },
      { op: 'volver', linea: 58 },
    );
  });
  ops.push(
    llamada(47, 'desencolar', 'ColaPrioridad*', refs),
    { op: 'nota', linea: 48, mensaje: '¿estaVacia()? Sí: frente es NULL.' },
    {
      op: 'nota',
      linea: 49,
      mensaje: `return false: no hay nadie esperando. Pasaron ${orden.map((e) => String(e.valor)).join(', ')}: primero el número de prioridad menor (0 es el más urgente) y, entre iguales, el que llegó antes.`,
    },
    { op: 'volver', linea: 49 },
  );
  return { lineas: CODIGO_PRIORIDAD_DESENCOLAR.hasta, funcion: 'main', operaciones: ops };
}

/** La trampa: insertar delante del primero sin mover frente. */
export const CODIGO_SIN_MOVER_FRENTE: readonly string[] = [
  'bool ColaPrioridad::encolar(int valor, int prioridad) {',
  '    // (si la prioridad no va de 0 a 9, return false: igual que en ColaPrioridad.cpp)',
  '    NodoPrioridad* nuevo = new NodoPrioridad(valor, prioridad);',
  '    if (estaVacia() || prioridad < frente->getPrioridad()) {',
  '        nuevo->setSig(frente);',
  '        // MAL: falta frente = nuevo;',
  '    } else {',
  '        // (buscar el lugar: igual que en ColaPrioridad.cpp)',
  '    }',
  '    cantidad++;',
  '    return true;',
  '}',
];

/** Con la partida 5(p1) 8(p3) 3(p3), encolar(7, 0) sin mover frente: el 7 queda en fuga. */
export function escenarioSinMoverFrente(): Escenario {
  const v = 7;
  const p = 0;
  const antes = PARTIDA_PRIORIDAD;
  const primero = antes[0];
  if (primero === undefined) throw new ErrorEscenario('La partida no puede estar vacía.');
  const ops: Operacion[] = [
    ...prepararPrioridad(1, antes),
    llamada(1, 'encolar', 'ColaPrioridad*', [
      { nombre: 'valor', valor: v },
      { nombre: 'prioridad', valor: p },
    ]),
    nodoPrioridadNuevo(3),
    {
      op: 'nota',
      linea: 4,
      mensaje: `¿estaVacia() || ${String(p)} < ${String(primero.prioridad)}? Sí: prioridad 0 es la más urgente, así que el ${String(v)} tendría que pasar al frente.`,
    },
    { op: 'campo', linea: 5, puntero: 'nuevo', campo: 'sig', valor: { variable: 'frente' } },
    {
      op: 'nota',
      linea: 6,
      mensaje: `El ${String(v)} apunta al ${String(primero.valor)}, pero frente sigue en el ${String(primero.valor)}: desde frente nadie llega al ${String(v)}.`,
    },
    { op: 'asignar', linea: 10, nombre: 'cantidad', valor: { entero: antes.length + 1 } },
    {
      op: 'nota',
      linea: 11,
      mensaje: `return true y cantidad dice ${String(antes.length + 1)}, pero la cola sigue siendo ${textoPrioridad(antes)}: el más urgente no está. Al salir, nuevo deja de existir y el ${String(v)} queda en fuga. Corrección: frente = nuevo; después de nuevo->setSig(frente);`,
    },
    { op: 'volver', linea: 12 },
  ];
  return { lineas: CODIGO_SIN_MOVER_FRENTE.length, funcion: 'main', operaciones: ops };
}

/** Pausas de encolar de la de prioridad: las dos líneas se ejecutan con cualquier dato. */
export const PAUSAS_PRIORIDAD_ENCOLAR: readonly PausaPrediccion[] = [
  {
    linea: 29,
    pregunta: 'En esta cola, ¿qué número de prioridad es el más urgente?',
    opciones: [
      {
        texto: 'El 9: el número más grande',
        porque:
          'Aquí es al revés: el número menor es la mayor prioridad. Por eso el if pasa al frente al nuevo si su número es menor que el del frente.',
      },
      {
        texto: 'El 0: el número menor sale primero',
        porque:
          'Correcto: 0 es el más urgente y 9 el menos. Un nuevo con número menor que el del frente pasa delante de todos.',
      },
      {
        texto: 'Ninguno: sale primero el que llegó primero',
        porque:
          'Eso es una cola simple. En una de prioridad manda el número; el orden de llegada solo desempata entre iguales.',
      },
    ],
    correcta: 1,
  },
  {
    linea: 43,
    pregunta: 'Si dos tienen la misma prioridad, ¿cuál sale primero?',
    opciones: [
      {
        texto: 'El que llegó antes: el nuevo queda detrás de sus iguales',
        porque:
          'Correcto: el while avanza mientras el siguiente tenga un número de prioridad menor (más urgente) o igual, así que pasa a sus iguales. Es una cola de prioridad estable.',
      },
      {
        texto: 'El que llegó después',
        porque:
          'Pasaría si el while avanzara solo con prioridad menor, sin el igual: el nuevo quedaría delante de sus iguales.',
      },
      {
        texto: 'Cualquiera de los dos: depende de la memoria',
        porque: 'No hay azar: el orden lo decide el while al insertar, siempre igual.',
      },
    ],
    correcta: 0,
  },
];

/** Pausas de los turnos: las dos líneas se ejecutan en cada desencolar. */
export const PAUSAS_TURNOS: readonly PausaPrediccion[] = [
  {
    linea: 52,
    pregunta: '¿Qué turno pasa primero?',
    opciones: [
      {
        texto: 'El que llegó primero',
        porque:
          'Solo entre iguales. Primero manda la prioridad: el de número menor pasa antes, aunque haya llegado después.',
      },
      {
        texto: 'El de prioridad 9, la más alta',
        porque:
          'Aquí el número menor es la mayor prioridad: 0 es el más urgente y 9 el que más espera.',
      },
      {
        texto: 'El del frente: el de número de prioridad menor (0 es el más urgente)',
        porque:
          'Correcto: encolar los dejó ordenados, así que desencolar solo toma el frente, sin buscar.',
      },
    ],
    correcta: 2,
  },
  {
    linea: 54,
    pregunta: 'Después de sacar al primero, ¿quién queda al frente?',
    opciones: [
      {
        texto: 'Hay que buscar el de prioridad menor entre los que quedan',
        porque:
          'No hace falta: la cola ya está ordenada. Buscar sería O(n); desencolar es O(1) y el costo lo paga encolar.',
      },
      {
        texto: 'El siguiente de la cadena: ya es el más urgente de los que quedan',
        porque:
          'Correcto: frente = frente->getSig() basta, porque encolar insertó a cada uno en su lugar: el número menor, que es el más urgente, siempre queda delante.',
      },
      {
        texto: 'El último que llegó',
        porque: 'El orden de llegada solo desempata entre iguales. Manda la prioridad.',
      },
    ],
    correcta: 1,
  },
];
