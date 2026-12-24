// Estadística descriptiva de una muestra, con las mismas reglas que R o que el
// cálculo a mano de clase, según se diga en cada función. La prueba diferencial
// de check:r las compara con R.

import { muestra, probabilidad } from './validacion.ts';

const ordenar = (x: readonly number[]) => [...x].sort((a, b) => a - b);
const suma = (x: readonly number[]) => x.reduce((s, v) => s + v, 0);
const en = (x: readonly number[], i: number) => x[i] ?? Number.NaN;

/** Media muestral x̄ = Σx / n. */
export function media(datos: readonly number[]): number {
  const x = muestra(datos);
  return suma(x) / x.length;
}

/** Mediana (el dato central, o el promedio de los dos centrales). */
export function mediana(datos: readonly number[]): number {
  const x = ordenar(muestra(datos));
  const n = x.length;
  return n % 2 === 1 ? en(x, (n - 1) / 2) : (en(x, n / 2 - 1) + en(x, n / 2)) / 2;
}

/**
 * Modas: los valores que más se repiten, de menor a mayor. Si ninguno se repite,
 * no hay moda (lista vacía).
 */
export function modas(datos: readonly number[]): number[] {
  const x = muestra(datos);
  const veces = new Map<number, number>();
  for (const v of x) veces.set(v, (veces.get(v) ?? 0) + 1);
  const maximo = Math.max(...veces.values());
  if (maximo === 1) return [];
  return [...veces.entries()]
    .filter(([, c]) => c === maximo)
    .map(([v]) => v)
    .sort((a, b) => a - b);
}

/** Rango: máximo − mínimo. */
export function rango(datos: readonly number[]): number {
  const x = muestra(datos);
  return Math.max(...x) - Math.min(...x);
}

/** Varianza muestral s² = Σ(x − x̄)² / (n − 1), como var() de R. */
export function varianza(datos: readonly number[]): number {
  const x = muestra(datos, 'datos', 2);
  const m = suma(x) / x.length;
  return suma(x.map((v) => (v - m) ** 2)) / (x.length - 1);
}

/** Desviación estándar muestral s = √s², como sd() de R. */
export function desviacion(datos: readonly number[]): number {
  return Math.sqrt(varianza(datos));
}

/**
 * Cuantil «a mano», como en clase: posición h = p·(n + 1) en los datos ordenados,
 * interpolando entre los dos vecinos (es quantile(x, p, type = 6) de R). Por
 * debajo de la primera posición da el mínimo; por encima de la última, el máximo.
 */
export function cuantilManual(datos: readonly number[], p: number): number {
  const x = ordenar(muestra(datos));
  const q = probabilidad(p, 'p');
  const n = x.length;
  const h = q * (n + 1);
  if (h <= 1) return en(x, 0);
  if (h >= n) return en(x, n - 1);
  const k = Math.floor(h);
  return en(x, k - 1) + (h - k) * (en(x, k) - en(x, k - 1));
}

/**
 * Cuantil como quantile(x, p) de R por defecto (type = 7): posición
 * h = (n − 1)·p + 1. Puede diferir del cálculo a mano.
 */
export function cuantilR(datos: readonly number[], p: number): number {
  const x = ordenar(muestra(datos));
  const q = probabilidad(p, 'p');
  const h = (x.length - 1) * q;
  const k = Math.floor(h);
  return en(x, k) + (h - k) * ((x[k + 1] ?? en(x, k)) - en(x, k));
}

/** Rango intercuartílico Q3 − Q1 con la regla de R por defecto (IQR()). */
export function rangoIntercuartilico(datos: readonly number[]): number {
  return cuantilR(datos, 0.75) - cuantilR(datos, 0.25);
}

/**
 * Coeficiente de asimetría como psych::describe (type = 3):
 * b₁ = Σ(x − x̄)³ / (n·s³). Cercano a 0: simétrico.
 */
export function asimetria(datos: readonly number[]): number {
  const x = muestra(datos, 'datos', 2);
  const m = suma(x) / x.length;
  const s = desviacion(x);
  return suma(x.map((v) => (v - m) ** 3)) / (x.length * s ** 3);
}

/**
 * Coeficiente de curtosis (exceso) como psych::describe (type = 3):
 * b₂ = Σ(x − x̄)⁴ / (n·s⁴) − 3. Cercano a 0: forma de campana normal.
 */
export function curtosis(datos: readonly number[]): number {
  const x = muestra(datos, 'datos', 2);
  const m = suma(x) / x.length;
  const s = desviacion(x);
  return suma(x.map((v) => (v - m) ** 4)) / (x.length * s ** 4) - 3;
}

/** Media recortada como mean(x, trim) de R (por defecto, el 10 % de cada lado). */
export function mediaRecortada(datos: readonly number[], recorte = 0.1): number {
  const x = ordenar(muestra(datos));
  const r = probabilidad(recorte, 'recorte');
  if (r >= 0.5) return mediana(x);
  const n = x.length;
  const bajo = Math.floor(n * r);
  return media(x.slice(bajo, n - bajo));
}

/** Desviación absoluta mediana escalada, como mad() de R (constante 1,4826). */
export function mad(datos: readonly number[]): number {
  const x = muestra(datos);
  const centro = mediana(x);
  return 1.4826 * mediana(x.map((v) => Math.abs(v - centro)));
}

export interface Resumen {
  readonly n: number;
  readonly mean: number;
  readonly sd: number;
  readonly median: number;
  readonly trimmed: number;
  readonly mad: number;
  readonly min: number;
  readonly max: number;
  readonly range: number;
  readonly skew: number;
  readonly kurtosis: number;
  readonly se: number;
}

/** Las columnas de psych::describe(x) para una variable. */
export function describir(datos: readonly number[]): Resumen {
  const x = muestra(datos, 'datos', 2);
  const sd = desviacion(x);
  return {
    n: x.length,
    mean: media(x),
    sd,
    median: mediana(x),
    trimmed: mediaRecortada(x),
    mad: mad(x),
    min: Math.min(...x),
    max: Math.max(...x),
    range: rango(x),
    skew: asimetria(x),
    kurtosis: curtosis(x),
    se: sd / Math.sqrt(x.length),
  };
}

/** Coeficiente de correlación lineal de Pearson, como cor(x, y) de R. */
export function correlacion(xs: readonly number[], ys: readonly number[]): number {
  const x = muestra(xs, 'x', 2);
  const y = muestra(ys, 'y', 2);
  if (x.length !== y.length) throw new RangeError('«x» e «y» deben tener el mismo largo.');
  const mx = suma(x) / x.length;
  const my = suma(y) / y.length;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  x.forEach((v, i) => {
    const dx = v - mx;
    const dy = en(y, i) - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  });
  if (sxx === 0 || syy === 0) throw new RangeError('Una variable constante no tiene correlación.');
  return sxy / Math.sqrt(sxx * syy);
}
