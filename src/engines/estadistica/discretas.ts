// Distribuciones discretas con los mismos argumentos que R (d… = f(x), masa;
// p… = F(q), acumulada; q… = cuantil). La prueba diferencial de check:r las
// compara con R. Las combinaciones y factoriales se calculan en logaritmos
// sumando términos (exacto hasta el redondeo, sin tablas de coeficientes).
//
// Ojo, como en R: la geométrica y la binomial negativa cuentan FRACASOS antes
// del éxito (o del éxito número `size`), no ensayos.

import {
  ENTERO_MAXIMO,
  TASA_MAXIMA,
  X_MAXIMO,
  entero,
  positivo,
  probabilidad,
  real,
} from './validacion.ts';

/** log(n!) sumando logaritmos. */
export function logFactorial(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i += 1) s += Math.log(i);
  return s;
}

/** log C(n, k) = log(n! / (k!(n − k)!)), sumando log((n − k + i)/i). */
export function logCombinaciones(n: number, k: number): number {
  if (k < 0 || k > n) return Number.NEGATIVE_INFINITY;
  const m = Math.min(k, n - k);
  let s = 0;
  for (let i = 1; i <= m; i += 1) s += Math.log((n - m + i) / i);
  return s;
}

/** C(n, k) (nCx). Exacto para resultados menores que 2^53. */
export function combinaciones(n: number, k: number): number {
  const nn = entero(n, 'n');
  const kk = entero(k, 'k');
  if (kk > nn) return 0;
  const m = Math.min(kk, nn - kk);
  let c = 1;
  // Cada paso es un entero (producto de i consecutivos entre i!): sin redondeo
  // mientras el resultado quepa en 2^53.
  for (let i = 1; i <= m; i += 1) c = (c * (nn - m + i)) / i;
  return c;
}

/** Cuantil discreto: el menor x del soporte con F(x) ≥ p (con la holgura de R). */
function cuantilDiscreto(
  p: number,
  desde: number,
  hasta: number,
  F: (x: number) => number,
): number {
  const objetivo = p * (1 - 64 * Number.EPSILON);
  for (let x = desde; x <= hasta; x += 1) if (F(x) >= objetivo) return x;
  return hasta;
}

/** Suma de una masa en el rango [desde, hasta] (enteros). */
function sumar(desde: number, hasta: number, f: (x: number) => number): number {
  let s = 0;
  for (let x = desde; x <= hasta; x += 1) s += f(x);
  return Math.min(1, s);
}

/**
 * Cola superior de una masa sin cota de soporte: suma desde `desde` hasta que,
 * pasada la moda, los términos ya no cambian la suma.
 */
function sumarCola(desde: number, modo: number, f: (x: number) => number): number {
  let s = 0;
  for (let x = desde; x <= desde + X_MAXIMO; x += 1) {
    const termino = f(x);
    s += termino;
    if (x > modo && termino <= s * 1e-17) break;
  }
  return Math.min(1, s);
}

/** Valor de q para una acumulada discreta: el entero de abajo, como R. */
const piso = (q: unknown) => Math.floor(real(q, 'q'));

// ---------------------------------------------------------------------------
// Uniforme discreta en los enteros a, a + 1, …, b

export function dUniformeDiscreta(x: number, a: number, b: number): number {
  const lo = entero(a, 'a', -X_MAXIMO, X_MAXIMO);
  const hi = entero(b, 'b', lo, X_MAXIMO);
  const v = real(x, 'x');
  return Number.isInteger(v) && v >= lo && v <= hi ? 1 / (hi - lo + 1) : 0;
}

// ---------------------------------------------------------------------------
// Bernoulli (binomial con un solo ensayo)

export function dBernoulli(x: number, p: number): number {
  return dbinom(x, 1, p);
}

// ---------------------------------------------------------------------------
// Binomial: X = número de éxitos en `size` ensayos con probabilidad `prob`

export function dbinom(x: number, size: number, prob: number): number {
  const n = entero(size, 'size');
  const p = probabilidad(prob, 'prob');
  const v = real(x, 'x');
  if (!Number.isInteger(v) || v < 0 || v > n) return 0;
  if (p === 0) return v === 0 ? 1 : 0;
  if (p === 1) return v === n ? 1 : 0;
  return Math.exp(logCombinaciones(n, v) + v * Math.log(p) + (n - v) * Math.log1p(-p));
}

export function pbinom(q: number, size: number, prob: number, colaInferior = true): number {
  const n = entero(size, 'size');
  const p = probabilidad(prob, 'prob');
  const k = piso(q);
  const f = (x: number) => dbinom(x, n, p);
  if (colaInferior) return k < 0 ? 0 : k >= n ? 1 : sumar(0, k, f);
  return k < 0 ? 1 : k >= n ? 0 : sumar(k + 1, n, f);
}

export function qbinom(prob: number, size: number, p: number): number {
  const q = probabilidad(prob, 'p');
  const n = entero(size, 'size');
  const pp = probabilidad(p, 'prob');
  return cuantilDiscreto(q, 0, n, (x) => pbinom(x, n, pp));
}

// ---------------------------------------------------------------------------
// Hipergeométrica, con los argumentos de R: dhyper(x, m, n, k)
//   m = éxitos en la población (R en clase), n = fracasos (N − R), k = tamaño de la muestra

export function dhyper(x: number, m: number, n: number, k: number): number {
  const exitos = entero(m, 'm');
  const fracasos = entero(n, 'n');
  const tam = entero(k, 'k', 0, exitos + fracasos);
  const v = real(x, 'x');
  if (!Number.isInteger(v) || v < Math.max(0, tam - fracasos) || v > Math.min(tam, exitos))
    return 0;
  return Math.exp(
    logCombinaciones(exitos, v) +
      logCombinaciones(fracasos, tam - v) -
      logCombinaciones(exitos + fracasos, tam),
  );
}

export function phyper(q: number, m: number, n: number, k: number, colaInferior = true): number {
  const exitos = entero(m, 'm');
  const fracasos = entero(n, 'n');
  const tam = entero(k, 'k', 0, exitos + fracasos);
  const lo = Math.max(0, tam - fracasos);
  const hi = Math.min(tam, exitos);
  const c = piso(q);
  const f = (x: number) => dhyper(x, exitos, fracasos, tam);
  if (colaInferior) return c < lo ? 0 : c >= hi ? 1 : sumar(lo, c, f);
  return c < lo ? 1 : c >= hi ? 0 : sumar(c + 1, hi, f);
}

// ---------------------------------------------------------------------------
// Poisson: X = número de éxitos en el intervalo, con tasa media `lambda`

export function dpois(x: number, lambda: number): number {
  const l = real(lambda, 'lambda', 0, TASA_MAXIMA);
  const v = real(x, 'x');
  if (!Number.isInteger(v) || v < 0) return 0;
  if (v > X_MAXIMO) throw new RangeError(`«x» debe ser como mucho ${String(X_MAXIMO)}.`);
  if (l === 0) return v === 0 ? 1 : 0;
  return Math.exp(v * Math.log(l) - l - logFactorial(v));
}

export function ppois(q: number, lambda: number, colaInferior = true): number {
  const l = real(lambda, 'lambda', 0, TASA_MAXIMA);
  const k = piso(q);
  if (k < 0) return colaInferior ? 0 : 1;
  if (k > X_MAXIMO) throw new RangeError(`«q» debe ser como mucho ${String(X_MAXIMO)}.`);
  if (l === 0) return colaInferior ? 1 : 0;
  // Recurrencia en logaritmos: log f(x) = log f(x − 1) + log λ − log x.
  let logf = -l;
  let s = Math.exp(logf);
  for (let x = 1; x <= k; x += 1) {
    logf += Math.log(l) - Math.log(x);
    s += Math.exp(logf);
  }
  const inferior = Math.min(1, s);
  if (colaInferior) return inferior;
  // Cola superior: sumar desde k + 1 (no 1 − F, que pierde precisión en la cola).
  let logg = logf;
  let anterior = k;
  return sumarCola(k + 1, l, (x) => {
    for (let i = anterior + 1; i <= x; i += 1) logg += Math.log(l) - Math.log(i);
    anterior = x;
    return Math.exp(logg);
  });
}

export function qpois(p: number, lambda: number): number {
  const q = probabilidad(p, 'p');
  const l = real(lambda, 'lambda', 0, TASA_MAXIMA);
  if (q === 1) return Number.POSITIVE_INFINITY;
  return cuantilDiscreto(q, 0, X_MAXIMO, (x) => ppois(x, l));
}

// ---------------------------------------------------------------------------
// Geométrica (como R): X = número de fracasos antes del primer éxito

export function dgeom(x: number, prob: number): number {
  const p = probabilidad(prob, 'prob');
  if (p === 0) throw new RangeError('«prob» debe ser mayor que 0.');
  const v = real(x, 'x');
  if (!Number.isInteger(v) || v < 0) return 0;
  return p * Math.exp(v * Math.log1p(-p));
}

export function pgeom(q: number, prob: number, colaInferior = true): number {
  const p = probabilidad(prob, 'prob');
  if (p === 0) throw new RangeError('«prob» debe ser mayor que 0.');
  const k = piso(q);
  if (k < 0) return colaInferior ? 0 : 1;
  const superior = Math.exp((k + 1) * Math.log1p(-p));
  return colaInferior ? -Math.expm1((k + 1) * Math.log1p(-p)) : superior;
}

// ---------------------------------------------------------------------------
// Binomial negativa (como R): X = número de fracasos antes del éxito número `size`

export function dnbinom(x: number, size: number, prob: number): number {
  const r = entero(size, 'size', 1, ENTERO_MAXIMO);
  const p = probabilidad(prob, 'prob');
  if (p === 0) throw new RangeError('«prob» debe ser mayor que 0.');
  const v = real(x, 'x');
  if (!Number.isInteger(v) || v < 0) return 0;
  if (v > X_MAXIMO) throw new RangeError(`«x» debe ser como mucho ${String(X_MAXIMO)}.`);
  if (p === 1) return v === 0 ? 1 : 0;
  return Math.exp(logCombinaciones(v + r - 1, v) + r * Math.log(p) + v * Math.log1p(-p));
}

export function pnbinom(q: number, size: number, prob: number, colaInferior = true): number {
  const r = entero(size, 'size', 1, ENTERO_MAXIMO);
  const p = positivo(probabilidad(prob, 'prob'), 'prob', 1);
  const k = piso(q);
  if (k < 0) return colaInferior ? 0 : 1;
  if (k > X_MAXIMO) throw new RangeError(`«q» debe ser como mucho ${String(X_MAXIMO)}.`);
  const f = (x: number) => dnbinom(x, r, p);
  if (colaInferior) return sumar(0, k, f);
  return sumarCola(k + 1, ((r - 1) * (1 - p)) / p, f);
}
