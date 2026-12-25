// Distribuciones que salen del muestreo, con los mismos argumentos que R: t de
// Student, χ² (chisq) y F de Fisher. d… = densidad, p… = acumulada, q… = cuantil.
//
// Las acumuladas son la gamma incompleta (χ²) y la beta incompleta (t y F),
// regularizadas: serie o fracción continua (Lentz), según cuál converja antes. Cada
// cola se calcula por su lado, sin restar de 1 lo que ya es casi 1. El cuantil busca
// por bisección en escala logarítmica, que da la misma precisión relativa en un
// valor de 1e-20 que en uno de 1e6. La excepción es qt con p casi igual a 0,5: el
// cuantil es casi 0 y hereda el redondeo de p, igual que en R. La prueba diferencial
// de check:r las compara con R, también en las colas lejanas.
//
// Las acumuladas admiten valores de hasta REAL_MAXIMO, como el resto del motor. Con
// 1 grado de libertad y p muy pequeña, un cuantil puede pasar de ahí: la acumulada lo
// rechaza con su RangeError.

import { GL_MAXIMO, probabilidad, real } from './validacion.ts';

/** Tope de vueltas de una serie o fracción. Con los topes de validación no se alcanza. */
const VUELTAS_MAXIMAS = 10_000;
const PRECISION = 1e-16;
const CASI_CERO = 1e-300;

function noConverge(): never {
  throw new Error('El cálculo de la distribución no converge.');
}

/** Grados de libertad: de 1 a GL_MAXIMO, con decimales (los de Welch no son enteros). */
const grados = (valor: number, nombre: string): number => real(valor, nombre, 1, GL_MAXIMO);

/** log Γ(x) para x > 0: serie de Stirling, tras subir x hasta 15 con Γ(x + 1) = x·Γ(x). */
function logGamma(x: number): number {
  let subida = 1;
  let z = x;
  while (z < 15) {
    subida *= z;
    z += 1;
  }
  const r = 1 / (z * z);
  const serie = (1 / 12 - r * (1 / 360 - r * (1 / 1260 - r * (1 / 1680 - r / 1188)))) / z;
  return (z - 0.5) * Math.log(z) - z + 0.5 * Math.log(2 * Math.PI) + serie - Math.log(subida);
}

const logBeta = (a: number, b: number): number => logGamma(a) + logGamma(b) - logGamma(a + b);

/** Evita dividir entre 0 en las fracciones continuas. */
const sinCero = (v: number): number => (Math.abs(v) < CASI_CERO ? CASI_CERO : v);

// ---------------------------------------------------------------------------
// Gamma incompleta regularizada (χ²)

/** P(a, x) (cola inferior) o Q(a, x) = 1 − P(a, x) (superior), con a > 0 y x > 0. */
function gammaIncompleta(a: number, x: number, inferior: boolean): number {
  const factor = Math.exp(a * Math.log(x) - x - logGamma(a));
  if (factor === 0) return x < a === inferior ? 0 : 1;
  if (x < a + 1) {
    let termino = 1 / a;
    let suma = termino;
    for (let n = 1; termino > suma * PRECISION; n += 1) {
      if (n > VUELTAS_MAXIMAS) noConverge();
      termino *= x / (a + n);
      suma += termino;
    }
    const P = factor * suma;
    return inferior ? P : 1 - P;
  }
  let b = x + 1 - a;
  let c = 1 / CASI_CERO;
  let d = 1 / sinCero(b);
  let h = d;
  for (let n = 1; ; n += 1) {
    if (n > VUELTAS_MAXIMAS) noConverge();
    const an = -n * (n - a);
    b += 2;
    d = 1 / sinCero(an * d + b);
    c = sinCero(b + an / c);
    const delta = c * d;
    h *= delta;
    if (Math.abs(delta - 1) < 4 * PRECISION) break;
  }
  const Q = factor * h;
  return inferior ? 1 - Q : Q;
}

// ---------------------------------------------------------------------------
// Beta incompleta regularizada (t y F)

/** log(w/(1 + w)) a partir de log(w), aunque w sea tan pequeño que 1/w no quepa en un número. */
const logFraccion = (logW: number): number => (logW < -40 ? logW : -Math.log1p(Math.exp(-logW)));

/** Fracción continua de I_x(a, b); converge rápido si x < (a + 1)/(a + b + 2). */
function fraccionBeta(x: number, a: number, b: number): number {
  let c = 1;
  let d = 1 / sinCero(1 - ((a + b) * x) / (a + 1));
  let h = d;
  for (let m = 1; ; m += 1) {
    if (m > VUELTAS_MAXIMAS) noConverge();
    const par = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / sinCero(1 + par * d);
    c = sinCero(1 + par / c);
    h *= c * d;
    const impar = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / sinCero(1 + impar * d);
    c = sinCero(1 + impar / c);
    const delta = c * d;
    h *= delta;
    if (Math.abs(delta - 1) < 4 * PRECISION) break;
  }
  return h;
}

/**
 * I_x(a, b) con x = 1/(1 + w) y 1 − x = w/(1 + w), donde w > 0. Recibe log(w) en
 * lugar de x: así no se pierde precisión cuando x roza 0 o 1.
 */
function betaIncompleta(logW: number, a: number, b: number): number {
  const w = Math.exp(logW);
  const x = 1 / (1 + w);
  const y = 1 / (1 + 1 / w);
  const factor = Math.exp(a * logFraccion(-logW) + b * logFraccion(logW) - logBeta(a, b));
  return x < (a + 1) / (a + b + 2)
    ? (factor * fraccionBeta(x, a, b)) / a
    : 1 - (factor * fraccionBeta(y, b, a)) / b;
}

// ---------------------------------------------------------------------------
// Cuantiles

/**
 * El x > 0 donde la cola vale p. `cola` crece con x si `creciente`; si no, decrece.
 * Bisección sobre log(x), entre el menor y el mayor número representable.
 */
function buscarCuantil(p: number, cola: (x: number) => number, creciente: boolean): number {
  let bajo = -745;
  let alto = 709;
  // El cuantil es más pequeño que cualquier número representable: 0, como en R.
  if (creciente && cola(Math.exp(bajo)) >= p) return 0;
  for (let i = 0; i < 70; i += 1) {
    const medio = (bajo + alto) / 2;
    if (cola(Math.exp(medio)) < p === creciente) bajo = medio;
    else alto = medio;
  }
  return Math.exp((bajo + alto) / 2);
}

/** Cuantil de una variable positiva, buscado en la cola más pequeña de las dos. */
function cuantilPositivo(p: number, F: (x: number, inferior: boolean) => number): number {
  if (p === 0) return 0;
  if (p === 1) return Number.POSITIVE_INFINITY;
  return p <= 0.5
    ? buscarCuantil(p, (x) => F(x, true), true)
    : buscarCuantil(1 - p, (x) => F(x, false), false);
}

// ---------------------------------------------------------------------------
// t de Student con `gl` grados de libertad

/** P(T > t) para t > 0: la mitad de I_x(gl/2, 1/2), con x = gl/(gl + t²). */
const colaT = (t: number, gl: number): number =>
  0.5 * betaIncompleta(2 * Math.log(t) - Math.log(gl), gl / 2, 0.5);

export function dt(x: number, gl: number): number {
  const n = grados(gl, 'df');
  const v = real(x, 'x');
  return Math.exp(
    -logBeta(n / 2, 0.5) - 0.5 * Math.log(n) - ((n + 1) / 2) * Math.log1p((v * v) / n),
  );
}

export function pt(q: number, gl: number, colaInferior = true): number {
  const n = grados(gl, 'df');
  const v = real(q, 'q');
  if (v === 0) return 0.5;
  const cola = colaT(Math.abs(v), n);
  return v < 0 === colaInferior ? cola : 1 - cola;
}

export function qt(p: number, gl: number): number {
  const n = grados(gl, 'df');
  const q = probabilidad(p, 'p');
  if (q === 0) return Number.NEGATIVE_INFINITY;
  if (q === 1) return Number.POSITIVE_INFINITY;
  if (q === 0.5) return 0;
  const t = buscarCuantil(Math.min(q, 1 - q), (x) => colaT(x, n), false);
  return q < 0.5 ? -t : t;
}

// ---------------------------------------------------------------------------
// χ² con `gl` grados de libertad

/** Densidad en el borde x = 0 de χ² y F: infinita, un valor o 0, según los grados. */
function enElBorde(gl: number, conDos: number): number {
  if (gl < 2) return Number.POSITIVE_INFINITY;
  return gl === 2 ? conDos : 0;
}

export function dchisq(x: number, gl: number): number {
  const n = grados(gl, 'df');
  const v = real(x, 'x');
  if (v < 0) return 0;
  if (v === 0) return enElBorde(n, 0.5);
  return 0.5 * Math.exp((n / 2 - 1) * (Math.log(v) - Math.LN2) - v / 2 - logGamma(n / 2));
}

export function pchisq(q: number, gl: number, colaInferior = true): number {
  const n = grados(gl, 'df');
  const v = real(q, 'q');
  if (v <= 0) return colaInferior ? 0 : 1;
  return gammaIncompleta(n / 2, v / 2, colaInferior);
}

export function qchisq(p: number, gl: number): number {
  const n = grados(gl, 'df');
  return cuantilPositivo(probabilidad(p, 'p'), (x, inferior) =>
    gammaIncompleta(n / 2, x / 2, inferior),
  );
}

// ---------------------------------------------------------------------------
// F de Fisher con `gl1` (numerador) y `gl2` (denominador) grados de libertad

/** P(F ≤ x) o P(F > x) para x > 0, con w = gl1·x/gl2. */
function acumuladaF(x: number, gl1: number, gl2: number, inferior: boolean): number {
  const logW = Math.log(x) + Math.log(gl1 / gl2);
  return inferior
    ? betaIncompleta(-logW, gl1 / 2, gl2 / 2)
    : betaIncompleta(logW, gl2 / 2, gl1 / 2);
}

export function df(x: number, gl1: number, gl2: number): number {
  const n1 = grados(gl1, 'df1');
  const n2 = grados(gl2, 'df2');
  const v = real(x, 'x');
  if (v < 0) return 0;
  if (v === 0) return enElBorde(n1, 1);
  const logW = Math.log(v) + Math.log(n1 / n2);
  return Math.exp(
    (n1 / 2) * logFraccion(logW) +
      (n2 / 2) * logFraccion(-logW) -
      Math.log(v) -
      logBeta(n1 / 2, n2 / 2),
  );
}

export function pf(q: number, gl1: number, gl2: number, colaInferior = true): number {
  const n1 = grados(gl1, 'df1');
  const n2 = grados(gl2, 'df2');
  const v = real(q, 'q');
  if (v <= 0) return colaInferior ? 0 : 1;
  return acumuladaF(v, n1, n2, colaInferior);
}

export function qf(p: number, gl1: number, gl2: number): number {
  const n1 = grados(gl1, 'df1');
  const n2 = grados(gl2, 'df2');
  return cuantilPositivo(probabilidad(p, 'p'), (x, inferior) => acumuladaF(x, n1, n2, inferior));
}
