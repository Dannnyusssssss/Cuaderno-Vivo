// Motores del árbol B y del árbol B+ (Hito 7, Unidad 2.4; DESIGN.md §5, fila
// «Árbol B y B+»), portados del «MOTOR DE ÁRBOLES» del HTML «Ordenamientos a
// lápiz y papel» con los mismos pasos. Orden m de 3 o 4 (decisión T5 del Hito 7;
// el preset de orden 5 del HTML no cabe a 320 px): cada nodo guarda hasta m − 1
// claves y todas las hojas están al mismo nivel.
//
// - Árbol B: se inserta en una hoja; si llega a m claves (desborde) se divide y
//   la clave del medio SUBE al padre (con m = 4, la de centro-derecha, la misma
//   que `medio = m / 2` del C++). Al eliminar de un nodo interno se cambia por
//   su sucesor; si un nodo queda con menos de ⌈m/2⌉ − 1 claves (subdesborde),
//   pide prestado a un hermano o se fusiona con él.
// - Árbol B+: los datos viven solo en las hojas, enlazadas de izquierda a
//   derecha (`siguiente`); los nodos de arriba guardan copias que solo guían. Al
//   dividir una hoja, su primera clave derecha se COPIA al padre; al dividir un
//   nodo guía, la del medio sube y no se repite. Mínimo de una hoja: ⌈(m−1)/2⌉.
//
// Cada paso trae la foto entera del árbol, el estado de los nodos marcados, el
// camino, las claves destacadas (la que sube, baja o se copia), el mensaje (con
// el porqué), la línea del programa del árbol B (el B+ no tiene C++: solo
// simulador y teoría) y las variables.
//
// Lógica pura: sin DOM, sin azar, sin reloj. Fuera de los topes lanza ErrorArbol
// antes de generar nada.

import {
  comprobarClaves,
  comprobarOperaciones,
  cuentaClaves,
  ErrorArbol,
  etiquetaOperacion,
  lista,
  MAX_PASOS_ARBOL,
  type EstadoNodo,
  type Estados,
  type NombresLinea,
  type OperacionClave,
  type Variables,
} from './arbol-comun.ts';
import type { EjemploArbol } from './abb.ts';
import { en } from './lista-numeros.ts';

/** Órdenes admitidos (lista blanca). */
export const ORDENES_ARBOL_B = [3, 4] as const;
export type OrdenArbolB = (typeof ORDENES_ARBOL_B)[number];

/** Topes de ocupación de un orden: máximo y mínimos (la raíz puede tener menos). */
export interface Ocupacion {
  readonly max: number;
  /** Árbol B (todos los nodos) y nodos guía del B+: ⌈m/2⌉ − 1. */
  readonly min: number;
  /** Hojas del B+: ⌈(m − 1)/2⌉. */
  readonly minHoja: number;
}

export function ocupacion(m: OrdenArbolB): Ocupacion {
  return { max: m - 1, min: Math.ceil(m / 2) - 1, minHoja: Math.ceil((m - 1) / 2) };
}

/** Líneas del programa del árbol B por función (`ArbolB.cpp` en el Hito 7, B). */
export const LINEAS_ARBOL_B = {
  insertar: ['busca', 'repetida', 'baja', 'hoja', 'desborde', 'divide', 'nuevaRaiz'],
  buscar: ['encontrada', 'noEsta', 'baja'],
  eliminar: [
    'baja',
    'noEsta',
    'quitaHoja',
    'sucesor',
    'subdesborde',
    'prestaIzq',
    'prestaDer',
    'fusionIzq',
    'fusionDer',
    'raizVacia',
  ],
} as const;

export type LineaArbolB = NombresLinea<typeof LINEAS_ARBOL_B>;

// ---------------------------------------------------------------------------
// Nodos y fotos

/** Nodo de trabajo (mutable; nunca sale del motor). Sin hijos, es una hoja. */
interface NodoM {
  readonly id: number;
  k: number[];
  c: NodoM[] | null;
  /** B+: la hoja siguiente (el enlace entre hojas); en el B, siempre null. */
  sig: NodoM | null;
}

/** Foto de un nodo en un paso: copia propia. */
export interface NodoMulti {
  readonly id: number;
  readonly claves: readonly number[];
  /** null si es hoja. */
  readonly hijos: readonly NodoMulti[] | null;
  /** B+: el id de la hoja siguiente (null en la última y en todo el árbol B). */
  readonly siguiente: number | null;
}

function foto(n: NodoM): NodoMulti {
  return {
    id: n.id,
    claves: [...n.k],
    hijos: n.c ? n.c.map(foto) : null,
    siguiente: n.sig ? n.sig.id : null,
  };
}

function idsDe(n: NodoMulti, ids: Set<number>): Set<number> {
  ids.add(n.id);
  for (const h of n.hijos ?? []) idsDe(h, ids);
  return ids;
}

export interface PasoArbolM<L extends string> {
  /** Árbol B o B+ (`bmas`) y su orden. */
  readonly tipo: 'b' | 'bmas';
  readonly m: OrdenArbolB;
  /** Foto del árbol (la raíz puede ser una hoja vacía). */
  readonly arbol: NodoMulti;
  readonly estados: Estados;
  /** Nodos por los que ya pasó la operación (sin los que tienen estado en este paso). */
  readonly camino: readonly number[];
  /** Claves que se mueven en este paso: la que se inserta, sube, baja, se copia o se quita. */
  readonly destacadas: readonly number[];
  readonly mensaje: string;
  /** Línea del programa del árbol B; null en los pasos de resumen y en todo el B+. */
  readonly linea: L | null;
  readonly operacion: number;
  readonly etiqueta: string;
  readonly variables: Variables;
}

export type PasoArbolB = PasoArbolM<LineaArbolB>;
export type PasoArbolBMas = PasoArbolM<never>;

class SesionM<L extends string> {
  raiz: NodoM;
  readonly pasos: PasoArbolM<L>[] = [];
  readonly o: Ocupacion;
  private ultimoId = 0;
  private operacion = -1;
  private etiqueta = 'Inicio';
  private base: Variables = {};
  private camino: number[] = [];

  readonly tipo: 'b' | 'bmas';
  readonly m: OrdenArbolB;

  constructor(tipo: 'b' | 'bmas', m: OrdenArbolB) {
    this.tipo = tipo;
    this.m = m;
    this.o = ocupacion(m);
    this.raiz = this.nodo([], null);
  }

  nodo(k: number[], c: NodoM[] | null): NodoM {
    this.ultimoId++;
    return { id: this.ultimoId, k, c, sig: null };
  }

  empezar(etiqueta: string, base: Variables): void {
    this.operacion++;
    this.etiqueta = etiqueta;
    this.base = { ...base };
    this.camino = [];
  }

  paso(
    estados: Record<number, EstadoNodo>,
    mensaje: string,
    linea: L | null,
    destacadas: readonly number[] = [],
    variables: Variables = {},
  ): void {
    if (this.pasos.length >= MAX_PASOS_ARBOL) {
      throw new ErrorArbol('Demasiados pasos para mostrar.');
    }
    const arbol = foto(this.raiz);
    const presentes = idsDe(arbol, new Set());
    this.pasos.push({
      tipo: this.tipo,
      m: this.m,
      arbol,
      estados: { ...estados },
      camino: this.camino.filter((id) => presentes.has(id) && !(id in estados)),
      destacadas: [...destacadas],
      mensaje,
      linea,
      operacion: this.operacion,
      etiqueta: this.etiqueta,
      variables: { ...this.base, ...variables },
    });
    for (const [id, e] of Object.entries(estados)) {
      const n = Number(id);
      if (e === 'paso' && !this.camino.includes(n)) this.camino.push(n);
    }
  }
}

const uno = (n: NodoM, e: EstadoNodo): Record<number, EstadoNodo> => ({ [n.id]: e });

/** Hijos de un nodo interno (falla en voz alta si es hoja: sería un error del motor). */
function hijos(n: NodoM): NodoM[] {
  if (!n.c) throw new Error('Se esperaba un nodo interno.');
  return n.c;
}

/** Posición de la primera clave ≥ x (por dónde bajar en el B). */
function posicion(n: NodoM, x: number): number {
  let i = 0;
  while (i < n.k.length && en(n.k, i) < x) i++;
  return i;
}

/** «entre 10 y 20», «antes de 10», «después de 30». */
function hueco(n: NodoM, i: number): string {
  const izq = n.k[i - 1];
  const der = n.k[i];
  if (izq === undefined && der === undefined) return 'en el único hijo';
  if (izq === undefined) return `antes de ${String(der)}`;
  if (der === undefined) return `después de ${String(izq)}`;
  return `entre ${String(izq)} y ${String(der)}`;
}

function inicio<L extends string>(s: SesionM<L>, claves: readonly number[]): void {
  const { max, min, minHoja } = s.o;
  const reglas =
    s.tipo === 'b'
      ? `Con orden m = ${String(s.m)}, cada nodo guarda como máximo m − 1 = ${cuentaClaves(max)} y, salvo la raíz, como mínimo ⌈m/2⌉ − 1 = ${String(min)}.`
      : `Con orden m = ${String(s.m)}, cada nodo guarda como máximo m − 1 = ${cuentaClaves(max)}; salvo la raíz, una hoja tiene como mínimo ⌈(m − 1)/2⌉ = ${String(minHoja)} y un nodo guía ⌈m/2⌉ − 1 = ${String(min)}.`;
  s.paso(
    {},
    `Árbol vacío. ${reglas} Con «Siguiente →» se insertan las claves una por una, en este orden: ${claves.join(', ')}.`,
    null,
  );
}

// ---------------------------------------------------------------------------
// Árbol B

type SesionB = SesionM<LineaArbolB>;

function insertarB(s: SesionB, x: number): void {
  const { max } = s.o;
  let n = s.raiz;
  const pila: [NodoM, number][] = [];
  for (;;) {
    const i = posicion(n, x);
    if (n.k[i] === x) {
      s.paso(
        uno(n, 'paso'),
        `${String(x)} ya está en ${lista(n.k)}: no se repiten claves, no se inserta.`,
        'insertar.repetida',
        [x],
      );
      return;
    }
    if (!n.c) {
      s.paso(
        uno(n, 'paso'),
        `Llegué a una hoja ${lista(n.k)}. En un árbol B siempre se inserta en una hoja: aquí va el ${String(x)}.`,
        'insertar.busca',
      );
      break;
    }
    s.paso(
      uno(n, 'paso'),
      `En ${lista(n.k)}: ${String(x)} va ${hueco(n, i)} → bajo por el hijo ${String(i + 1)}.`,
      'insertar.baja',
    );
    pila.push([n, i]);
    n = en(n.c, i);
  }
  n.k.splice(posicion(n, x), 0, x);
  s.paso(
    uno(n, 'nuevo'),
    `Se inserta ${String(x)} en su lugar, en orden: ${lista(n.k)}.`,
    'insertar.hoja',
    [x],
  );
  while (n.k.length > max) {
    const medio = Math.floor(n.k.length / 2);
    const sube = en(n.k, medio);
    s.paso(
      uno(n, 'problema'),
      `¡Desborde! ${lista(n.k)} tiene ${cuentaClaves(n.k.length)} y el máximo es m − 1 = ${String(max)}. Hay que dividirlo: la clave del medio, ${String(sube)}, sube ${n === s.raiz ? 'a una raíz nueva (este nodo es la raíz)' : 'al padre'}, porque deja a su izquierda las menores y a su derecha las mayores y así separa a los dos nodos nuevos.${s.m === 4 ? ' Con m = 4 hay dos claves centrales: sube la de la derecha (medio = m / 2 = 2).' : ''}`,
      'insertar.desborde',
      [sube],
      { medio },
    );
    const der = s.nodo(n.k.slice(medio + 1), n.c ? n.c.slice(medio + 1) : null);
    n.k = n.k.slice(0, medio);
    if (n.c) n.c = n.c.slice(0, medio + 1);
    const arriba = pila.pop();
    let padre: NodoM;
    if (arriba) {
      const [p, i] = arriba;
      padre = p;
      p.k.splice(i, 0, sube);
      hijos(p).splice(i + 1, 0, der);
    } else {
      padre = s.nodo([sube], [n, der]);
      s.raiz = padre;
    }
    const raizNueva = !arriba;
    s.paso(
      { [n.id]: 'mueve', [der.id]: 'mueve', [padre.id]: 'resultado' },
      `División: sube ${String(sube)}; a la izquierda queda ${lista(n.k)} y a la derecha ${lista(der.k)}.${raizNueva ? ` Como era la raíz, se crea una raíz nueva con ${String(sube)}: el árbol B crece por arriba, y por eso todas las hojas siguen al mismo nivel.` : ` El padre recibe la clave: ${lista(padre.k)}.`}`,
      raizNueva ? 'insertar.nuevaRaiz' : 'insertar.divide',
      [sube],
      { medio },
    );
    n = padre;
  }
  s.paso({}, `Ningún nodo supera ${cuentaClaves(max)}: inserción terminada.`, null);
}

function buscarB(s: SesionB, x: number): void {
  let n = s.raiz;
  for (;;) {
    const i = posicion(n, x);
    if (n.k[i] === x) {
      s.paso(
        uno(n, 'encontrado'),
        `${String(x)} está en ${lista(n.k)}: ✓ encontrado.`,
        'buscar.encontrada',
        [x],
      );
      return;
    }
    if (!n.c) {
      s.paso(
        uno(n, 'paso'),
        `La hoja ${lista(n.k)} no tiene el ${String(x)} y ya no hay por dónde bajar: no está.`,
        'buscar.noEsta',
      );
      return;
    }
    s.paso(
      uno(n, 'paso'),
      `En ${lista(n.k)} no está; ${String(x)} va ${hueco(n, i)} → bajo por el hijo ${String(i + 1)}.`,
      'buscar.baja',
    );
    n = en(n.c, i);
  }
}

function eliminarB(s: SesionB, x: number): void {
  const { min } = s.o;

  const arreglar = (p: NodoM, i: number): void => {
    const c = hijos(p);
    const ch = en(c, i);
    if (ch.k.length >= min) return;
    s.paso(
      uno(ch, 'problema'),
      `Subdesborde: ${lista(ch.k)} quedó con ${cuentaClaves(ch.k.length)} y el mínimo (salvo la raíz) es ⌈m/2⌉ − 1 = ${String(min)}. Primero se intenta pedir prestado a un hermano vecino que tenga claves de sobra; si ninguno puede, se fusiona con uno.`,
      'eliminar.subdesborde',
    );
    const izq = i > 0 ? en(c, i - 1) : null;
    const der = i < c.length - 1 ? en(c, i + 1) : null;
    const consecuencia =
      p === s.raiz
        ? 'El padre es la raíz: pierde una clave y un hijo; si queda vacía, el árbol pierde un nivel.'
        : 'El padre pierde una clave y un hijo, y puede quedar él en subdesborde: se revisa hacia arriba.';
    if (izq && izq.k.length > min) {
      const baja = en(p.k, i - 1);
      const sube = en(izq.k, izq.k.length - 1);
      ch.k.unshift(baja);
      p.k[i - 1] = sube;
      izq.k.pop();
      if (izq.c) {
        hijos(ch).unshift(en(izq.c, izq.c.length - 1));
        izq.c.pop();
      }
      s.paso(
        { [ch.id]: 'resultado', [izq.id]: 'mueve', [p.id]: 'mueve' },
        `Préstamo del hermano izquierdo, que tiene claves de sobra. No se pasa su clave directo (el separador del padre quedaría mal): gira por el padre. La mayor del hermano (${String(sube)}) sube al padre y el separador (${String(baja)}) baja a este nodo: ${lista(ch.k)}.`,
        'eliminar.prestaIzq',
        [sube, baja],
      );
    } else if (der && der.k.length > min) {
      const baja = en(p.k, i);
      const sube = en(der.k, 0);
      ch.k.push(baja);
      p.k[i] = sube;
      der.k.shift();
      if (der.c) {
        hijos(ch).push(en(der.c, 0));
        der.c.shift();
      }
      s.paso(
        { [ch.id]: 'resultado', [der.id]: 'mueve', [p.id]: 'mueve' },
        `Préstamo del hermano derecho, que tiene claves de sobra. Gira por el padre: la menor del hermano (${String(sube)}) sube al padre y el separador (${String(baja)}) baja a este nodo: ${lista(ch.k)}.`,
        'eliminar.prestaDer',
        [sube, baja],
      );
    } else if (izq) {
      const sep = en(p.k, i - 1);
      izq.k = [...izq.k, sep, ...ch.k];
      if (izq.c) izq.c = [...izq.c, ...hijos(ch)];
      p.k.splice(i - 1, 1);
      c.splice(i, 1);
      s.paso(
        { [izq.id]: 'resultado', [p.id]: 'mueve' },
        `Fusión con el hermano izquierdo: ningún hermano tiene claves de sobra. Se juntan el hermano, el separador ${String(sep)} que baja del padre y lo que queda de este nodo: ${lista(izq.k)}. ${consecuencia}`,
        'eliminar.fusionIzq',
        [sep],
      );
    } else if (der) {
      const sep = en(p.k, i);
      ch.k = [...ch.k, sep, ...der.k];
      if (ch.c) ch.c = [...ch.c, ...hijos(der)];
      p.k.splice(i, 1);
      c.splice(i + 1, 1);
      s.paso(
        { [ch.id]: 'resultado', [p.id]: 'mueve' },
        `Fusión con el hermano derecho: ningún hermano tiene claves de sobra. Se juntan este nodo, el separador ${String(sep)} que baja del padre y el hermano: ${lista(ch.k)}. ${consecuencia}`,
        'eliminar.fusionDer',
        [sep],
      );
    } else {
      throw new Error('eliminarB: nodo sin hermanos');
    }
  };

  /** Borra `clave` del subárbol de `n`; devuelve si estaba. */
  const borrar = (n: NodoM, clave: number): boolean => {
    const i = posicion(n, clave);
    if (n.k[i] === clave) {
      if (!n.c) {
        s.paso(
          uno(n, 'problema'),
          `Encontré ${String(clave)} en la hoja ${lista(n.k)}: se quita directamente.`,
          'eliminar.quitaHoja',
          [clave],
        );
        n.k.splice(i, 1);
        return true;
      }
      let suc = en(n.c, i + 1);
      while (suc.c) suc = en(suc.c, 0);
      const vs = en(suc.k, 0);
      s.paso(
        { [n.id]: 'problema', [suc.id]: 'mueve' },
        `${String(clave)} está en un nodo interno: quitarlo dejaría dos hijos con un solo separador. Se reemplaza por su sucesor, la menor clave del subárbol derecho (${String(vs)}), que separa igual de bien y vive en una hoja, donde quitarla es fácil.`,
        'eliminar.sucesor',
        [clave, vs],
      );
      n.k[i] = vs;
      s.paso(
        { [n.id]: 'resultado', [suc.id]: 'problema' },
        `Ahora el nodo dice ${lista(n.k)}. Falta borrar el ${String(vs)} original, que está en una hoja.`,
        'eliminar.sucesor',
        [vs],
      );
      borrar(en(n.c, i + 1), vs);
      arreglar(n, i + 1);
      return true;
    }
    if (!n.c) {
      s.paso(
        uno(n, 'paso'),
        `La hoja ${lista(n.k)} no tiene el ${String(clave)}: no está, no hay nada que eliminar.`,
        'eliminar.noEsta',
      );
      return false;
    }
    s.paso(
      uno(n, 'paso'),
      `Busco ${String(clave)}: en ${lista(n.k)} va ${hueco(n, i)} → bajo por el hijo ${String(i + 1)}.`,
      'eliminar.baja',
    );
    const estaba = borrar(en(n.c, i), clave);
    arreglar(n, i);
    return estaba;
  };

  if (!borrar(s.raiz, x)) return;
  if (s.raiz.k.length === 0 && s.raiz.c) {
    s.raiz = en(s.raiz.c, 0);
    s.paso(
      {},
      'La raíz quedó vacía: su único hijo pasa a ser la raíz nueva. El árbol B pierde un nivel por arriba, así que todas las hojas siguen al mismo nivel.',
      'eliminar.raizVacia',
    );
  }
  s.paso(
    {},
    `Eliminación terminada: todos los nodos (salvo la raíz) tienen al menos ${cuentaClaves(min)}.`,
    null,
  );
}

// ---------------------------------------------------------------------------
// Árbol B+

type SesionBMas = SesionM<never>;

/** Por dónde bajar en un nodo guía del B+: si x ≥ la guía, a su derecha. */
function hijoGuia(n: NodoM, x: number): number {
  let i = 0;
  while (i < n.k.length && x >= en(n.k, i)) i++;
  return i;
}

function bajarGuias(s: SesionBMas, x: number, pila: [NodoM, number][] | null): NodoM {
  let n = s.raiz;
  while (n.c) {
    const i = hijoGuia(n, x);
    s.paso(
      uno(n, 'paso'),
      `Nodo guía ${lista(n.k)}: si ${String(x)} es mayor o igual que una guía, va a su derecha → bajo por el hijo ${String(i + 1)}.`,
      null,
    );
    pila?.push([n, i]);
    n = en(n.c, i);
  }
  return n;
}

function insertarBMas(s: SesionBMas, x: number): void {
  const { max } = s.o;
  const pila: [NodoM, number][] = [];
  const hoja = bajarGuias(s, x, pila);
  if (hoja.k.includes(x)) {
    s.paso(
      uno(hoja, 'paso'),
      `${String(x)} ya está en la hoja ${lista(hoja.k)}: no se repite.`,
      null,
      [x],
    );
    return;
  }
  hoja.k.splice(posicion(hoja, x), 0, x);
  s.paso(
    uno(hoja, 'nuevo'),
    `Se inserta ${String(x)} en la hoja: ${lista(hoja.k)}. En un B+ todos los datos viven en las hojas.`,
    null,
    [x],
  );
  let cur = hoja;
  let esHoja = true;
  while (cur.k.length > max) {
    s.paso(
      uno(cur, 'problema'),
      `¡Desborde! ${lista(cur.k)} tiene ${cuentaClaves(cur.k.length)} y el máximo es m − 1 = ${String(max)}. Se divide ${esHoja ? 'la hoja' : 'el nodo guía'}.`,
      null,
    );
    const medio = Math.floor(cur.k.length / 2);
    let sube: number;
    let der: NodoM;
    if (esHoja) {
      der = s.nodo(cur.k.slice(medio), null);
      cur.k = cur.k.slice(0, medio);
      sube = en(der.k, 0);
      der.sig = cur.sig;
      cur.sig = der;
    } else {
      sube = en(cur.k, medio);
      der = s.nodo(cur.k.slice(medio + 1), hijos(cur).slice(medio + 1));
      cur.k = cur.k.slice(0, medio);
      cur.c = hijos(cur).slice(0, medio + 1);
    }
    const arriba = pila.pop();
    let padre: NodoM;
    if (arriba) {
      const [p, i] = arriba;
      padre = p;
      p.k.splice(i, 0, sube);
      hijos(p).splice(i + 1, 0, der);
    } else {
      padre = s.nodo([sube], [cur, der]);
      s.raiz = padre;
    }
    s.paso(
      { [cur.id]: 'mueve', [der.id]: 'mueve', [padre.id]: 'resultado' },
      esHoja
        ? `División de hoja: izquierda ${lista(cur.k)}, derecha ${lista(der.k)}. La primera clave de la derecha, ${String(sube)}, se COPIA al padre como guía y también se queda en la hoja: los datos viven solo en las hojas, así que no puede salir de ahí. Las dos hojas quedan enlazadas: ${lista(cur.k)} → ${lista(der.k)}.${arriba ? '' : ' Como era la raíz, se crea una raíz nueva: el árbol crece por arriba.'}`
        : `División de nodo guía: ${String(sube)} SUBE al padre y no se repite (como en el árbol B): arriba solo hay copias que orientan, y una guía basta para separar ${lista(cur.k)} de ${lista(der.k)}.${arriba ? '' : ' Como era la raíz, se crea una raíz nueva: el árbol crece por arriba.'}`,
      null,
      [sube],
    );
    cur = padre;
    esHoja = false;
  }
  s.paso({}, 'Inserción terminada.', null);
}

function buscarBMas(s: SesionBMas, x: number): void {
  const hoja = bajarGuias(s, x, null);
  const esta = hoja.k.includes(x);
  s.paso(
    uno(hoja, esta ? 'encontrado' : 'paso'),
    esta
      ? `${String(x)} está en la hoja ${lista(hoja.k)}: ✓ encontrado. En un B+ toda búsqueda termina en una hoja, aunque la clave aparezca antes como guía.`
      : `La hoja ${lista(hoja.k)} no tiene el ${String(x)}: no está.`,
    null,
    esta ? [x] : [],
  );
}

function eliminarBMas(s: SesionBMas, x: number): void {
  const { min, minHoja } = s.o;
  const pila: [NodoM, number][] = [];
  const hoja = bajarGuias(s, x, pila);
  const p0 = hoja.k.indexOf(x);
  if (p0 < 0) {
    s.paso(
      uno(hoja, 'paso'),
      `La hoja ${lista(hoja.k)} no tiene el ${String(x)}: no hay nada que eliminar.`,
      null,
    );
    return;
  }
  s.paso(
    uno(hoja, 'problema'),
    `Se quita ${String(x)} de la hoja. Si ${String(x)} también aparece en un nodo guía, puede quedarse allí: sigue separando bien a izquierda y derecha.`,
    null,
    [x],
  );
  hoja.k.splice(p0, 1);
  let cur = hoja;
  let esHoja = true;
  let arriba = pila.pop();
  while (arriba) {
    const minimo = esHoja ? minHoja : min;
    if (cur.k.length >= minimo) break;
    const [padre, i] = arriba;
    const c = hijos(padre);
    s.paso(
      uno(cur, 'problema'),
      `Subdesborde: ${lista(cur.k)} tiene ${cuentaClaves(cur.k.length)} y el mínimo de ${esHoja ? 'una hoja es ⌈(m − 1)/2⌉' : 'un nodo guía es ⌈m/2⌉ − 1'} = ${String(minimo)}. Primero se pide prestado a un hermano con claves de sobra; si ninguno puede, se fusiona.`,
      null,
    );
    const izq = i > 0 ? en(c, i - 1) : null;
    const der = i < c.length - 1 ? en(c, i + 1) : null;
    if (izq && izq.k.length > minimo) {
      let movidas: number[];
      if (esHoja) {
        const pasa = en(izq.k, izq.k.length - 1);
        izq.k.pop();
        cur.k.unshift(pasa);
        padre.k[i - 1] = pasa;
        movidas = [pasa];
      } else {
        const baja = en(padre.k, i - 1);
        const sube = en(izq.k, izq.k.length - 1);
        cur.k.unshift(baja);
        padre.k[i - 1] = sube;
        izq.k.pop();
        hijos(cur).unshift(en(hijos(izq), hijos(izq).length - 1));
        hijos(izq).pop();
        movidas = [sube, baja];
      }
      s.paso(
        { [cur.id]: 'resultado', [izq.id]: 'mueve', [padre.id]: 'mueve' },
        esHoja
          ? `Préstamo del hermano izquierdo: su última clave pasa a esta hoja y la guía del padre se actualiza a ${String(en(cur.k, 0))}, la primera de esta hoja, para seguir separando bien.`
          : `Préstamo del hermano izquierdo, girando por el padre (como en el árbol B): la guía ${String(movidas[1])} baja a este nodo y la mayor del hermano, ${String(movidas[0])}, sube a guiar.`,
        null,
        movidas,
      );
      break;
    }
    if (der && der.k.length > minimo) {
      let movidas: number[];
      if (esHoja) {
        const pasa = en(der.k, 0);
        der.k.shift();
        cur.k.push(pasa);
        padre.k[i] = en(der.k, 0);
        movidas = [pasa, en(der.k, 0)];
      } else {
        const baja = en(padre.k, i);
        const sube = en(der.k, 0);
        cur.k.push(baja);
        padre.k[i] = sube;
        der.k.shift();
        hijos(cur).push(en(hijos(der), 0));
        hijos(der).shift();
        movidas = [sube, baja];
      }
      s.paso(
        { [cur.id]: 'resultado', [der.id]: 'mueve', [padre.id]: 'mueve' },
        esHoja
          ? `Préstamo del hermano derecho: su primera clave pasa a esta hoja y la guía del padre pasa a ser ${String(padre.k[i])}, la nueva primera de esa hoja.`
          : `Préstamo del hermano derecho, girando por el padre: la guía ${String(movidas[1])} baja a este nodo y la menor del hermano, ${String(movidas[0])}, sube a guiar.`,
        null,
        movidas,
      );
      break;
    }
    let a: NodoM;
    let b: NodoM;
    let si: number;
    if (izq) [a, b, si] = [izq, cur, i - 1];
    else if (der) [a, b, si] = [cur, der, i];
    else throw new Error('eliminarBMas: nodo sin hermanos');
    const sep = en(padre.k, si);
    if (esHoja) {
      a.k = [...a.k, ...b.k];
      a.sig = b.sig;
    } else {
      a.k = [...a.k, sep, ...b.k];
      a.c = [...hijos(a), ...hijos(b)];
    }
    padre.k.splice(si, 1);
    c.splice(si + 1, 1);
    s.paso(
      { [a.id]: 'resultado', [padre.id]: 'mueve' },
      esHoja
        ? `Fusión: ningún hermano tiene claves de sobra, así que se unen las dos hojas (${lista(a.k)}) y se quita del padre la guía ${String(sep)}, que ya no separa nada. El enlace entre hojas salta a la siguiente.${padre === s.raiz ? ' El padre es la raíz: si queda sin guías, el árbol pierde un nivel.' : ' El padre puede quedar en subdesborde: se revisa hacia arriba.'}`
        : `Fusión de nodos guía: ningún hermano puede prestar. Se unen bajando del padre la guía ${String(sep)}, que queda entre las dos mitades: ${lista(a.k)}. ${padre === s.raiz ? 'El padre es la raíz: pierde una guía; si queda sin guías, el árbol pierde un nivel.' : 'El padre pierde una guía y puede quedar él en subdesborde.'}`,
      null,
      [sep],
    );
    cur = padre;
    esHoja = false;
    arriba = pila.pop();
  }
  if (s.raiz.c && s.raiz.k.length === 0) {
    s.raiz = en(s.raiz.c, 0);
    s.paso(
      {},
      'La raíz quedó sin guías: su único hijo es la raíz nueva y el árbol pierde un nivel por arriba.',
      null,
    );
  }
  s.paso({}, 'Eliminación terminada.', null);
}

// ---------------------------------------------------------------------------
// Entrada pública

function comprobarOrden(m: unknown): OrdenArbolB {
  const elegido = ORDENES_ARBOL_B.find((o) => o === m);
  if (elegido === undefined) throw new ErrorArbol('El orden debe ser 3 o 4.');
  return elegido;
}

function correr<L extends string>(
  s: SesionM<L>,
  claves: readonly number[],
  ops: readonly OperacionClave[],
  hacer: Readonly<Record<OperacionClave['tipo'], (x: number) => void>>,
): PasoArbolM<L>[] {
  inicio(s, claves);
  for (const x of claves) {
    s.empezar(`Insertar ${String(x)}`, { x });
    hacer.insertar(x);
  }
  for (const op of ops) {
    s.empezar(etiquetaOperacion(op), { x: op.clave });
    hacer[op.tipo](op.clave);
  }
  return s.pasos;
}

/** Pasos del árbol B de orden m: el paso 0, la inserción de cada clave y cada operación. */
export function pasosArbolB(m: unknown, claves: unknown, operaciones: unknown = []): PasoArbolB[] {
  const orden = comprobarOrden(m);
  const c = comprobarClaves(claves);
  const ops = comprobarOperaciones(operaciones, false);
  const s: SesionB = new SesionM<LineaArbolB>('b', orden);
  return correr(s, c, ops, {
    insertar: (x) => {
      insertarB(s, x);
    },
    buscar: (x) => {
      buscarB(s, x);
    },
    eliminar: (x) => {
      eliminarB(s, x);
    },
  });
}

/** Pasos del árbol B+ de orden m: el paso 0, la inserción de cada clave y cada operación. */
export function pasosArbolBMas(
  m: unknown,
  claves: unknown,
  operaciones: unknown = [],
): PasoArbolBMas[] {
  const orden = comprobarOrden(m);
  const c = comprobarClaves(claves);
  const ops = comprobarOperaciones(operaciones, false);
  const s: SesionBMas = new SesionM<never>('bmas', orden);
  return correr(s, c, ops, {
    insertar: (x) => {
      insertarBMas(s, x);
    },
    buscar: (x) => {
      buscarBMas(s, x);
    },
    eliminar: (x) => {
      eliminarBMas(s, x);
    },
  });
}

export interface EjemploArbolM extends EjemploArbol<OperacionClave> {
  readonly m: OrdenArbolB;
}

/** Ejemplos del HTML («Documento» es aquí «Ejemplo de clase»; el de orden 5 queda fuera, T5). */
export const EJEMPLOS_ARBOL_B: readonly EjemploArbolM[] = [
  {
    nombre: 'Ejemplo de clase',
    m: 3,
    claves: [10, 20, 5, 6, 12, 30, 7, 17, 3, 25],
    operaciones: [],
  },
  {
    nombre: 'Con eliminaciones',
    m: 3,
    claves: [10, 20, 5, 6, 12, 30, 7, 17, 3, 25],
    operaciones: [
      { tipo: 'eliminar', clave: 25 },
      { tipo: 'eliminar', clave: 6 },
      { tipo: 'eliminar', clave: 10 },
      { tipo: 'eliminar', clave: 3 },
    ],
  },
  { nombre: 'Crecer: 1…8', m: 3, claves: [1, 2, 3, 4, 5, 6, 7, 8], operaciones: [] },
];

export const EJEMPLOS_ARBOL_B_MAS: readonly EjemploArbolM[] = [
  {
    nombre: 'Ejemplo de clase',
    m: 3,
    claves: [10, 20, 5, 6, 12, 30, 7, 17, 3, 25],
    operaciones: [],
  },
  {
    nombre: 'Con eliminaciones',
    m: 3,
    claves: [10, 20, 5, 6, 12, 30, 7, 17, 3, 25],
    operaciones: [
      { tipo: 'eliminar', clave: 25 },
      { tipo: 'eliminar', clave: 6 },
      { tipo: 'eliminar', clave: 10 },
    ],
  },
  { nombre: 'Crecer: 1…8', m: 3, claves: [1, 2, 3, 4, 5, 6, 7, 8], operaciones: [] },
  { nombre: 'Orden 4', m: 4, claves: [5, 15, 25, 35, 45, 55, 20, 30, 40], operaciones: [] },
];
