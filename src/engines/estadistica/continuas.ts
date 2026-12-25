// Distribuciones continuas con los mismos argumentos que R: uniforme,
// exponencial y normal (t, χ² y F, en muestrales.ts). La normal acumulada sale de
// erfc: serie de términos positivos para |z| < 2 y fracción continua (Lentz)
// para |z| ≥ 2, sin tablas de coeficientes; el cuantil, por bisección y dos
// pasos de Newton. La prueba diferencial de check:r las compara con R.

import { TASA_MAXIMA, positivo, probabilidad, real } from './validacion.ts';

const RAIZ_PI = Math.sqrt(Math.PI);
const RAIZ_2 = Math.SQRT2;

/** erf(z) para 0 ≤ z < 2 por la serie e^{−z²}·Σ 2ⁿ z^{2n+1} / (1·3·…·(2n+1)) (sin restas). */
function erfSerie(z: number): number {
  let termino = z;
  let s = z;
  for (let n = 1; n < 200; n += 1) {
    termino *= (2 * z * z) / (2 * n + 1);
    s += termino;
    if (termino < s * 1e-17) break;
  }
  return (2 / RAIZ_PI) * Math.exp(-z * z) * s;
}

/** erfc(z) para z ≥ 2 por la fracción continua z + (1/2)/(z + 1/(z + (3/2)/(z + …))). */
function erfcFraccion(z: number): number {
  const minimo = 1e-300;
  let f = z;
  let c = z;
  let d = 0;
  for (let k = 1; k < 500; k += 1) {
    const a = k / 2;
    d = z + a * d;
    d = Math.abs(d) < minimo ? minimo : d;
    c = z + a / c;
    c = Math.abs(c) < minimo ? minimo : c;
    d = 1 / d;
    const delta = c * d;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return Math.exp(-z * z) / (RAIZ_PI * f);
}

/** Función de error complementaria erfc(z) = 1 − erf(z). */
export function erfc(z: number): number {
  if (Number.isNaN(z)) return Number.NaN;
  if (z < 0) return 2 - erfc(-z);
  if (z < 2) return 1 - erfSerie(z);
  return erfcFraccion(z);
}

// ---------------------------------------------------------------------------
// Uniforme continua en [a, b]

function extremos(min: number, max: number): [number, number] {
  const a = real(min, 'min');
  const b = real(max, 'max');
  if (!(b > a)) throw new RangeError('«max» debe ser mayor que «min».');
  return [a, b];
}

export function dunif(x: number, min = 0, max = 1): number {
  const [a, b] = extremos(min, max);
  const v = real(x, 'x');
  return v >= a && v <= b ? 1 / (b - a) : 0;
}

export function punif(q: number, min = 0, max = 1, colaInferior = true): number {
  const [a, b] = extremos(min, max);
  const v = real(q, 'q');
  const F = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a);
  return colaInferior ? F : 1 - F;
}

export function qunif(p: number, min = 0, max = 1): number {
  const [a, b] = extremos(min, max);
  return a + probabilidad(p, 'p') * (b - a);
}

// ---------------------------------------------------------------------------
// Exponencial con tasa `rate` (λ): media 1/λ

export function dexp(x: number, rate = 1): number {
  const l = positivo(rate, 'rate', TASA_MAXIMA);
  const v = real(x, 'x');
  return v < 0 ? 0 : l * Math.exp(-l * v);
}

export function pexp(q: number, rate = 1, colaInferior = true): number {
  const l = positivo(rate, 'rate', TASA_MAXIMA);
  const v = real(q, 'q');
  if (v <= 0) return colaInferior ? 0 : 1;
  return colaInferior ? -Math.expm1(-l * v) : Math.exp(-l * v);
}

export function qexp(p: number, rate = 1): number {
  const l = positivo(rate, 'rate', TASA_MAXIMA);
  const q = probabilidad(p, 'p');
  return -Math.log1p(-q) / l;
}

// ---------------------------------------------------------------------------
// Normal con media `mean` (μ) y desviación `sd` (σ)

function parametrosNormal(mean: number, sd: number): [number, number] {
  return [real(mean, 'mean'), positivo(sd, 'sd')];
}

export function dnorm(x: number, mean = 0, sd = 1): number {
  const [m, s] = parametrosNormal(mean, sd);
  const z = (real(x, 'x') - m) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

/** Φ(z) de la normal estándar: 0,5·erfc(−z/√2). */
function phi(z: number): number {
  return 0.5 * erfc(-z / RAIZ_2);
}

export function pnorm(q: number, mean = 0, sd = 1, colaInferior = true): number {
  const [m, s] = parametrosNormal(mean, sd);
  const z = (real(q, 'q') - m) / s;
  // La cola superior se calcula como Φ(−z): restar de 1 perdería precisión.
  return colaInferior ? phi(z) : phi(-z);
}

/** Cuantil de la normal estándar para p ∈ (0, 1/2]: z ≤ 0 con Φ(z) = p. */
function cuantilInferior(p: number): number {
  let bajo = -40;
  let alto = 0;
  for (let i = 0; i < 70; i += 1) {
    const medio = (bajo + alto) / 2;
    if (phi(medio) < p) bajo = medio;
    else alto = medio;
  }
  let z = (bajo + alto) / 2;
  for (let i = 0; i < 2; i += 1) {
    const densidad = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
    if (densidad === 0) break;
    z -= (phi(z) - p) / densidad;
  }
  return z;
}

export function qnorm(p: number, mean = 0, sd = 1): number {
  const [m, s] = parametrosNormal(mean, sd);
  const q = probabilidad(p, 'p');
  if (q === 0) return Number.NEGATIVE_INFINITY;
  if (q === 1) return Number.POSITIVE_INFINITY;
  const z = q <= 0.5 ? cuantilInferior(q) : -cuantilInferior(1 - q);
  return m + s * z;
}
