// Modelos de las colas de la 1.5 (DOMAIN.md §3): lineal con arreglo (`frente` y
// `fin`, los dos incluidos: al llegar `fin` al final dice «llena» aunque haya
// celdas libres delante), circular con arreglo (`frente`, `fin` y `cantidad`,
// con módulo), dinámica (nodos), bicola (con NodoDoble) y de prioridad (número
// menor primero; entre iguales, el que llegó antes: estable).

import {
  TOPES_ESTRUCTURAS,
  comprobarCapacidad,
  comprobarCelda,
  comprobarEntero,
  comprobarNodo,
  fallo,
  hecho,
  type Operacion,
} from './comun.ts';

// ---------------------------------------------------------------------------
// Lineal con arreglo

export interface ColaLineal {
  readonly datos: readonly (number | null)[];
  /** Índice del primero que sale. */
  readonly frente: number;
  /** Índice del último que entró; -1 al empezar. Vacía si fin < frente. */
  readonly fin: number;
}

export function colaLinealVacia(capacidad: number): ColaLineal {
  return {
    datos: Array.from({ length: comprobarCapacidad(capacidad) }, () => null),
    frente: 0,
    fin: -1,
  };
}

export const estaVaciaLineal = (c: ColaLineal): boolean => c.fin < c.frente;
/** «Llena» cuando fin llegó a la última celda, aunque queden libres las de delante (el espacio perdido). */
export const estaLlenaLineal = (c: ColaLineal): boolean => c.fin === c.datos.length - 1;
/** Celdas libres que la cola lineal ya no puede usar (antes de `frente`). */
export const celdasPerdidas = (c: ColaLineal): number => c.frente;

export function encolarLineal(c: ColaLineal, x: number): Operacion<ColaLineal> {
  const v = comprobarCelda(x);
  if (estaLlenaLineal(c)) return fallo('llena');
  const fin = c.fin + 1;
  return hecho({ ...c, datos: c.datos.map((d, k) => (k === fin ? v : d)), fin }, undefined);
}

export function desencolarLineal(c: ColaLineal): Operacion<ColaLineal, number> {
  const primero = c.datos[c.frente];
  if (estaVaciaLineal(c) || primero === undefined || primero === null) return fallo('vacia');
  return hecho({ ...c, frente: c.frente + 1 }, primero);
}

export function contenidoLineal(c: ColaLineal): readonly number[] {
  return c.datos.slice(c.frente, c.fin + 1).filter((d): d is number => d !== null);
}

// ---------------------------------------------------------------------------
// Circular con arreglo

export interface ColaCircular {
  readonly datos: readonly (number | null)[];
  readonly frente: number;
  /** Índice del último que entró; -1 al empezar (el primero va a (fin + 1) % n = 0). */
  readonly fin: number;
  readonly cantidad: number;
}

export function colaCircularVacia(capacidad: number): ColaCircular {
  return {
    datos: Array.from({ length: comprobarCapacidad(capacidad) }, () => null),
    frente: 0,
    fin: -1,
    cantidad: 0,
  };
}

export const estaVaciaCircular = (c: ColaCircular): boolean => c.cantidad === 0;
export const estaLlenaCircular = (c: ColaCircular): boolean => c.cantidad === c.datos.length;

/** `fin = (fin + 1) % n; datos[fin] = x;` (si no está llena). */
export function encolarCircular(c: ColaCircular, x: number): Operacion<ColaCircular> {
  const v = comprobarCelda(x);
  if (estaLlenaCircular(c)) return fallo('llena');
  const fin = (c.fin + 1) % c.datos.length;
  return hecho(
    {
      ...c,
      datos: c.datos.map((d, k) => (k === fin ? v : d)),
      fin,
      cantidad: c.cantidad + 1,
    },
    undefined,
  );
}

/** `x = datos[frente]; frente = (frente + 1) % n;` (si no está vacía). */
export function desencolarCircular(c: ColaCircular): Operacion<ColaCircular, number> {
  const primero = c.datos[c.frente];
  if (estaVaciaCircular(c) || primero === undefined || primero === null) return fallo('vacia');
  return hecho(
    { ...c, frente: (c.frente + 1) % c.datos.length, cantidad: c.cantidad - 1 },
    primero,
  );
}

/** Los datos que cuentan, del frente al fin, dando la vuelta. */
export function contenidoCircular(c: ColaCircular): readonly number[] {
  const n = c.datos.length;
  const dentro: number[] = [];
  for (let j = 0; j < c.cantidad; j += 1) {
    const d = c.datos[(c.frente + j) % n];
    if (d !== undefined && d !== null) dentro.push(d);
  }
  return dentro;
}

// ---------------------------------------------------------------------------
// Dinámica (nodos) y bicola (NodoDoble)

/** Del frente al fin. */
export interface ColaDinamica {
  readonly datos: readonly number[];
}

export const colaDinamicaVacia = (): ColaDinamica => ({ datos: [] });

export function encolarDinamica(c: ColaDinamica, x: number): Operacion<ColaDinamica> {
  const v = comprobarNodo(x);
  if (c.datos.length >= TOPES_ESTRUCTURAS.nodos) return fallo('llena');
  return hecho({ datos: [...c.datos, v] }, undefined);
}

export function desencolarDinamica(c: ColaDinamica): Operacion<ColaDinamica, number> {
  const [primero, ...resto] = c.datos;
  if (primero === undefined) return fallo('vacia');
  return hecho({ datos: resto }, primero);
}

/** Bicola: entra y sale por los dos extremos (del frente al fin). */
export interface Bicola {
  readonly datos: readonly number[];
}

export const bicolaVacia = (): Bicola => ({ datos: [] });
const bicolaLlena = (b: Bicola): boolean => b.datos.length >= TOPES_ESTRUCTURAS.nodosDobles;

export function insertarFrente(b: Bicola, x: number): Operacion<Bicola> {
  const v = comprobarNodo(x);
  if (bicolaLlena(b)) return fallo('llena');
  return hecho({ datos: [v, ...b.datos] }, undefined);
}

export function insertarFin(b: Bicola, x: number): Operacion<Bicola> {
  const v = comprobarNodo(x);
  if (bicolaLlena(b)) return fallo('llena');
  return hecho({ datos: [...b.datos, v] }, undefined);
}

export function eliminarFrente(b: Bicola): Operacion<Bicola, number> {
  const [primero, ...resto] = b.datos;
  if (primero === undefined) return fallo('vacia');
  return hecho({ datos: resto }, primero);
}

export function eliminarFin(b: Bicola): Operacion<Bicola, number> {
  const ultimo = b.datos.at(-1);
  if (ultimo === undefined) return fallo('vacia');
  return hecho({ datos: b.datos.slice(0, -1) }, ultimo);
}

// ---------------------------------------------------------------------------
// De prioridad (número menor primero; estable)

export interface ElementoPrioridad {
  readonly valor: number;
  readonly prioridad: number;
}

/** En el orden en que saldrán. */
export interface ColaPrioridad {
  readonly datos: readonly ElementoPrioridad[];
}

export const colaPrioridadVacia = (): ColaPrioridad => ({ datos: [] });

/**
 * Entra detrás de todos los de prioridad menor o igual (estable: entre iguales,
 * sale antes el que llegó antes). Devuelve la posición donde quedó.
 */
export function encolarPrioridad(
  c: ColaPrioridad,
  valor: number,
  prioridad: number,
): Operacion<ColaPrioridad, number> {
  const e = {
    valor: comprobarNodo(valor),
    prioridad: comprobarEntero(prioridad, 0, TOPES_ESTRUCTURAS.prioridad, 'prioridad'),
  };
  if (c.datos.length >= TOPES_ESTRUCTURAS.nodos) return fallo('llena');
  const k = c.datos.findIndex((x) => x.prioridad > e.prioridad);
  const posicion = k === -1 ? c.datos.length : k;
  return hecho({ datos: [...c.datos.slice(0, posicion), e, ...c.datos.slice(posicion)] }, posicion);
}

export function desencolarPrioridad(c: ColaPrioridad): Operacion<ColaPrioridad, ElementoPrioridad> {
  const [primero, ...resto] = c.datos;
  if (primero === undefined) return fallo('vacia');
  return hecho({ datos: resto }, primero);
}
