// Motor del cambio de monedas (3.1): c(m) es la menor cantidad de monedas que pagan m.
//
// Los métodos sobre un conjunto cualquiera: voraz, tabla de programación dinámica
// y las cuentas de llamadas de cada forma de buscar. El árbol de llamadas de los
// dos conjuntos fijos está aparte, en arbol-cambio.ts: así el simulador de memoria,
// que solo usa los métodos, no descarga el dibujo.
//
// Lógica pura: sin DOM, sin azar, sin reloj y sin módulos de Node. Todo conjunto
// trae la moneda de 1, así que todo monto se puede pagar. La entrada se valida
// aquí (lista blanca y topes): fuera de ellos lanza ErrorCambio antes de generar
// nada.

import { comprobarEntero, comprobarLista, en } from './lista-numeros.ts';

export class ErrorCambio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorCambio';
  }
}

export const errorCambio = (mensaje: string) => new ErrorCambio(`Cambio de monedas: ${mensaje}`);

/** Topes de los métodos; `montoConteo`, el de contar llamadas (crecen de forma exponencial). */
export const TOPES_CAMBIO = { monedas: 4, valor: 99, monto: 99, montoConteo: 30 } as const;

/** Una copia del conjunto: de menor a mayor, sin repetir y con la moneda de 1. */
function comprobarMonedas(entrada: unknown): number[] {
  const monedas = comprobarLista(
    entrada,
    { min: 1, max: TOPES_CAMBIO.valor, minCantidad: 1, maxCantidad: TOPES_CAMBIO.monedas },
    errorCambio,
  );
  if (monedas[0] !== 1) throw errorCambio('la primera moneda es la de 1.');
  if (monedas.some((c, i) => i > 0 && c <= en(monedas, i - 1))) {
    throw errorCambio('las monedas van de menor a mayor, sin repetir.');
  }
  return monedas;
}

// ---------------------------------------------------------------------------
// Los métodos

/** Voraz: las monedas que toma, en orden (siempre la mayor que cabe). */
export function vorazDeCambio(monedas: unknown, monto: unknown): number[] {
  const conjunto = comprobarMonedas(monedas);
  let queda = comprobarEntero(monto, 0, TOPES_CAMBIO.monto, errorCambio);
  const tomadas: number[] = [];
  for (const moneda of [...conjunto].reverse()) {
    while (moneda <= queda) {
      queda -= moneda;
      tomadas.push(moneda);
    }
  }
  return tomadas;
}

/** Programación dinámica: c(0)…c(m), de abajo arriba. */
export function tablaDeCambio(monedas: unknown, monto: unknown): number[] {
  const conjunto = comprobarMonedas(monedas);
  const m = comprobarEntero(monto, 0, TOPES_CAMBIO.monto, errorCambio);
  const dp = [0];
  for (let j = 1; j <= m; j++) {
    dp.push(1 + Math.min(...conjunto.filter((c) => c <= j).map((c) => en(dp, j - c))));
  }
  return dp;
}

/** Un pago con c(m) monedas, de mayor a menor, leído de la tabla. */
export function pagoMinimo(monedas: unknown, monto: unknown): number[] {
  const conjunto = comprobarMonedas(monedas).reverse();
  const dp = tablaDeCambio(monedas, monto);
  const pago: number[] = [];
  for (let queda = dp.length - 1; queda > 0;) {
    const resto = queda;
    const moneda = conjunto.find((c) => c <= resto && en(dp, resto - c) + 1 === en(dp, resto));
    if (moneda === undefined) throw errorCambio('la tabla no cuadra.');
    pago.push(moneda);
    queda -= moneda;
  }
  return pago.sort((a, b) => b - a);
}

/** Cuántas llamadas hace cada forma de buscar c(m). */
export interface CuentasCambio {
  /** Búsqueda exhaustiva: L(m) = 1 + Σ L(m − c), con L(0) = 1. */
  readonly todas: number;
  /** Memoización: cada monto se calcula una vez y prueba todas sus monedas. */
  readonly tabla: number;
  /** Backtracking, de la moneda mayor a la menor, sin repetir combinaciones. */
  readonly sinPoda: number;
  /** El mismo backtracking, dejando lo que no puede mejorar. */
  readonly poda: number;
}

/**
 * Las cuentas para la teoría, sin generar el árbol. El tope de `montoConteo` va
 * antes de contar: con 30, la exhaustiva ya hace 2 550 408 llamadas.
 */
export function cuentasDeCambio(monedas: unknown, monto: unknown): CuentasCambio {
  const conjunto = comprobarMonedas(monedas);
  const m = comprobarEntero(monto, 0, TOPES_CAMBIO.montoConteo, errorCambio);
  const exhaustiva = [1];
  let tabla = 1;
  for (let j = 1; j <= m; j++) {
    const caben = conjunto.filter((c) => c <= j);
    exhaustiva.push(caben.reduce((suma, c) => suma + en(exhaustiva, j - c), 1));
    tabla += caben.length;
  }
  return {
    todas: en(exhaustiva, m),
    tabla,
    sinPoda: contarVueltaAtras(conjunto, m, false),
    poda: contarVueltaAtras(conjunto, m, true),
  };
}

function contarVueltaAtras(conjunto: readonly number[], monto: number, podar: boolean): number {
  const monedas = [...conjunto].reverse();
  let llamadas = 0;
  let mejor = Number.POSITIVE_INFINITY;
  const probar = (m: number, usadas: number, desde: number): void => {
    llamadas++;
    if (m === 0) {
      mejor = Math.min(mejor, usadas);
      return;
    }
    if (podar && usadas + 1 >= mejor) return;
    monedas.forEach((moneda, i) => {
      if (i >= desde && moneda <= m) probar(m - moneda, usadas + 1, i);
    });
  };
  probar(monto, 0, 0);
  return llamadas;
}
