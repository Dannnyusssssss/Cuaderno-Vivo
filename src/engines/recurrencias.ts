// Motor de recurrencias (DOMAIN.md §3, 3.2.6): el valor exacto de T(n) por su
// definición, el mismo valor por su forma cerrada (otro camino: un test
// comprueba que coinciden en todo el dominio), la tabla por niveles del árbol de
// llamadas, la cota Θ y el caso del teorema maestro.
//
// Lista blanca de tres formas, con coeficientes enteros pequeños:
//   divide     T(n) = a · T(n/b) + c · nᵖ,           T(1) = t₁, n potencia de b
//   resta      T(n) = a · T(n − 1) + c · nᵖ,         T(1) = t₁
//   fibonacci  T(n) = T(n − 1) + T(n − 2) + c,       T(0) = T(1) = t₁
// Con a ≥ 2 en «resta», solo p = 0 (Hanói); con a = 1, p de 0 a 3.
//
// Lógica pura: sin DOM, sin azar, sin reloj. Solo corre en el build. Fuera de
// la lista blanca o de los topes lanza ErrorRecurrencia antes de calcular nada.

export class ErrorRecurrencia extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorRecurrencia';
  }
}

export interface RecurrenciaDivide {
  readonly forma: 'divide';
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly p: number;
  /** T(1). */
  readonly t1: number;
}

export interface RecurrenciaResta {
  readonly forma: 'resta';
  readonly a: number;
  readonly c: number;
  readonly p: number;
  readonly t1: number;
}

export interface RecurrenciaFibonacci {
  readonly forma: 'fibonacci';
  readonly c: number;
  /** T(0) = T(1). */
  readonly t1: number;
}

export type Recurrencia = RecurrenciaDivide | RecurrenciaResta | RecurrenciaFibonacci;

/** Topes de cada forma (n: el mayor que se puede pedir). */
export const TOPES_RECURRENCIAS = {
  divide: { aMax: 8, bMin: 2, bMax: 4, pMax: 3, cMax: 9, t1Max: 9, nMax: 2 ** 20 },
  resta: { aMax: 3, pMax: 3, cMax: 9, t1Max: 9, nMax: 64 },
  fibonacci: { cMax: 9, t1Max: 9, nMax: 90 },
} as const;

/** Las recurrencias de la teoría y del C++ (cpp/…/3-2-analisis/recurrencias). */
export const CATALOGO_RECURRENCIAS = {
  /** Búsqueda binaria: comparaciones en el peor caso. log₂ n + 1. */
  binaria: { forma: 'divide', a: 1, b: 2, c: 1, p: 0, t1: 1 },
  /** Ordenación por mezcla: n log₂ n con T(1) = 0. */
  mezcla: { forma: 'divide', a: 2, b: 2, c: 1, p: 1, t1: 0 },
  /** Torres de Hanói: 2ⁿ − 1 movimientos. */
  hanoi: { forma: 'resta', a: 2, c: 1, p: 0, t1: 1 },
  /** factorial(n): n llamadas. */
  factorial: { forma: 'resta', a: 1, c: 1, p: 0, t1: 1 },
  /** Selección e intercambio: 1 + 2 + … + n = n(n + 1)/2 comparaciones (con T(1) = 1). */
  suma: { forma: 'resta', a: 1, c: 1, p: 1, t1: 1 },
  /** fib(n) recursivo: 2 · fib(n + 1) − 1 llamadas. */
  fibonacci: { forma: 'fibonacci', c: 1, t1: 1 },
} as const satisfies Readonly<Record<string, Recurrencia>>;

export type NombreRecurrencia = keyof typeof CATALOGO_RECURRENCIAS;

// ---------------------------------------------------------------------------
// Validación

const CLAVES: Readonly<Record<Recurrencia['forma'], readonly string[]>> = {
  divide: ['forma', 'a', 'b', 'c', 'p', 't1'],
  resta: ['forma', 'a', 'c', 'p', 't1'],
  fibonacci: ['forma', 'c', 't1'],
};

function entero(x: unknown, min: number, max: number, que: string): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x) || x < min || x > max) {
    throw new ErrorRecurrencia(`${que} va de ${String(min)} a ${String(max)}.`);
  }
  return x;
}

/** Valida una recurrencia: forma de la lista blanca, solo sus claves y cada número en su tope. */
export function comprobarRecurrencia(entrada: unknown): Recurrencia {
  if (typeof entrada !== 'object' || entrada === null || Array.isArray(entrada)) {
    throw new ErrorRecurrencia('La recurrencia debe ser un objeto.');
  }
  const r = entrada as Partial<Record<'forma' | 'a' | 'b' | 'c' | 'p' | 't1', unknown>>;
  const forma = r.forma;
  if (forma !== 'divide' && forma !== 'resta' && forma !== 'fibonacci') {
    throw new ErrorRecurrencia('Forma desconocida: divide, resta o fibonacci.');
  }
  // Ninguna clave de más (las que faltan las detiene `entero`, que no acepta undefined).
  if (!Object.keys(r).every((k) => CLAVES[forma].includes(k))) {
    throw new ErrorRecurrencia(`Claves de «${forma}»: ${CLAVES[forma].join(', ')}.`);
  }
  if (forma === 'divide') {
    const t = TOPES_RECURRENCIAS.divide;
    return {
      forma,
      a: entero(r.a, 1, t.aMax, 'a'),
      b: entero(r.b, t.bMin, t.bMax, 'b'),
      c: entero(r.c, 1, t.cMax, 'c'),
      p: entero(r.p, 0, t.pMax, 'p'),
      t1: entero(r.t1, 0, t.t1Max, 'T(1)'),
    };
  }
  if (forma === 'resta') {
    const t = TOPES_RECURRENCIAS.resta;
    const a = entero(r.a, 1, t.aMax, 'a');
    // Con a ≥ 2 solo p = 0: la forma cerrada de a · T(n − 1) + nᵖ no entra en la teoría.
    const p = entero(r.p, 0, a === 1 ? t.pMax : 0, a === 1 ? 'p' : 'p (con a ≥ 2)');
    return { forma, a, c: entero(r.c, 1, t.cMax, 'c'), p, t1: entero(r.t1, 0, t.t1Max, 'T(1)') };
  }
  const t = TOPES_RECURRENCIAS.fibonacci;
  const c = entero(r.c, 0, t.cMax, 'c');
  const t1 = entero(r.t1, 0, t.t1Max, 'T(1)');
  // Con los dos en 0, T(n) = 0 para todo n: no es una recurrencia que enseñe nada.
  if (c + t1 === 0) throw new ErrorRecurrencia('En «fibonacci», c y T(1) no pueden ser los dos 0.');
  return { forma, c, t1 };
}

/** Valida n para la recurrencia: en «divide», una potencia de b. Devuelve L = log_b n en «divide». */
function comprobarN(r: Recurrencia, n: unknown): { readonly n: number; readonly L: number } {
  const min = r.forma === 'fibonacci' ? 0 : 1;
  const max = TOPES_RECURRENCIAS[r.forma].nMax;
  const v = entero(n, min, max, 'n');
  if (r.forma !== 'divide') return { n: v, L: 0 };
  let L = 0;
  let m = v;
  while (m % r.b === 0) {
    m /= r.b;
    L++;
  }
  if (m !== 1) throw new ErrorRecurrencia(`n debe ser una potencia de ${String(r.b)}.`);
  return { n: v, L };
}

// ---------------------------------------------------------------------------
// Valor por la definición

const potencia = (base: bigint, e: number): bigint => base ** BigInt(e);
/** c · mᵖ */
const costo = (c: number, m: number, p: number): bigint => BigInt(c) * potencia(BigInt(m), p);

/** T(n) aplicando la recurrencia tal cual (de abajo arriba). Valida la recurrencia y n. */
export function valor(entrada: unknown, nEntrada: unknown): bigint {
  const r = comprobarRecurrencia(entrada);
  const { n, L } = comprobarN(r, nEntrada);
  if (r.forma === 'divide') {
    // T(b⁰) = t₁; T(bⁱ) = a · T(bⁱ⁻¹) + c · (bⁱ)ᵖ.
    let t = BigInt(r.t1);
    for (let i = 1; i <= L; i++) t = BigInt(r.a) * t + costo(r.c, r.b ** i, r.p);
    return t;
  }
  if (r.forma === 'resta') {
    let t = BigInt(r.t1);
    for (let m = 2; m <= n; m++) t = BigInt(r.a) * t + costo(r.c, m, r.p);
    return t;
  }
  // T(0) = T(1) = t₁: con n = 0 o 1 el ciclo no corre y `actual` ya es la respuesta.
  let anterior = BigInt(r.t1);
  let actual = BigInt(r.t1);
  for (let m = 2; m <= n; m++) [anterior, actual] = [actual, actual + anterior + BigInt(r.c)];
  return actual;
}

// ---------------------------------------------------------------------------
// Forma cerrada (otro camino)

/** 1ᵖ + 2ᵖ + … + nᵖ, por su fórmula (p de 0 a 3). */
function sumaDePotencias(n: bigint, p: number): bigint {
  const triangular = (n * (n + 1n)) / 2n;
  switch (p) {
    case 0:
      return n;
    case 1:
      return triangular;
    case 2:
      return (n * (n + 1n) * (2n * n + 1n)) / 6n;
    case 3:
      return triangular * triangular;
    default:
      throw new ErrorRecurrencia('p va de 0 a 3.');
  }
}

/** (F(k), F(k + 1)) por duplicación (F(0) = 0, F(1) = 1): no recorre los k anteriores. */
function fibonacciDoble(k: number): readonly [bigint, bigint] {
  if (k === 0) return [0n, 1n];
  const [f, g] = fibonacciDoble(Math.floor(k / 2));
  const f2 = f * (2n * g - f); // F(2m)
  const g2 = f * f + g * g; // F(2m + 1)
  return k % 2 === 0 ? [f2, g2] : [g2, f2 + g2];
}

/**
 * T(n) por su forma cerrada:
 * - divide, con n = bᴸ y q = bᵖ: t₁ · aᴸ + c · (L · nᵖ si a = q; si no, q · (aᴸ − nᵖ) / (a − q)).
 * - resta con a = 1: t₁ + c · (1ᵖ + … + nᵖ − 1).
 * - resta con a ≥ 2 (p = 0): t₁ · aⁿ⁻¹ + c · (aⁿ⁻¹ − 1) / (a − 1).
 * - fibonacci: (t₁ + c) · F(n + 1) − c.
 */
export function formaCerrada(entrada: unknown, nEntrada: unknown): bigint {
  const r = comprobarRecurrencia(entrada);
  const { n, L } = comprobarN(r, nEntrada);
  const c = BigInt(r.c);
  const t1 = BigInt(r.t1);
  if (r.forma === 'divide') {
    const a = BigInt(r.a);
    const q = potencia(BigInt(r.b), r.p);
    const aL = potencia(a, L);
    const np = potencia(BigInt(n), r.p);
    const suma = a === q ? BigInt(L) * np : (q * (aL - np)) / (a - q);
    return t1 * aL + c * suma;
  }
  if (r.forma === 'resta') {
    if (r.a === 1) return t1 + c * (sumaDePotencias(BigInt(n), r.p) - 1n);
    const a = BigInt(r.a);
    const an1 = potencia(a, n - 1);
    return t1 * an1 + (c * (an1 - 1n)) / (a - 1n);
  }
  return (t1 + c) * fibonacciDoble(n + 1)[0] - c;
}

// ---------------------------------------------------------------------------
// Tabla por niveles

export interface Nivel {
  /** 0: la llamada de arriba. */
  readonly nivel: number;
  readonly llamadas: bigint;
  /** Tamaño de cada subproblema del nivel. */
  readonly tamano: number;
  /** Lo que cuesta cada llamada del nivel sin contar sus hijas (c · tamañoᵖ; en las hojas, t₁). */
  readonly costoLlamada: bigint;
  readonly costoNivel: bigint;
  /** El último nivel: las llamadas al caso base. */
  readonly hojas: boolean;
}

/**
 * Los niveles del árbol de llamadas de «divide» y «resta» (en «fibonacci» las
 * ramas no bajan parejas: no hay tabla). La suma de `costoNivel` es T(n).
 */
export function niveles(entrada: unknown, nEntrada: unknown): readonly Nivel[] {
  const r = comprobarRecurrencia(entrada);
  if (r.forma === 'fibonacci') {
    throw new ErrorRecurrencia('Fibonacci no se resume por niveles: sus ramas no bajan parejas.');
  }
  const { n, L } = comprobarN(r, nEntrada);
  const profundidad = r.forma === 'divide' ? L : n - 1;
  const tamano = (i: number) => (r.forma === 'divide' ? n / r.b ** i : n - i);
  return Array.from({ length: profundidad + 1 }, (_, i) => {
    const llamadas = potencia(BigInt(r.a), i);
    const hojas = i === profundidad;
    const costoLlamada = hojas ? BigInt(r.t1) : costo(r.c, tamano(i), r.p);
    return {
      nivel: i,
      llamadas,
      tamano: tamano(i),
      costoLlamada,
      costoNivel: llamadas * costoLlamada,
      hojas,
    };
  });
}

// ---------------------------------------------------------------------------
// Textos, cota Θ y teorema maestro

const SUPER = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'] as const;
const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'] as const;
const sup = (d: number) => SUPER[d] ?? String(d);
const sub = (d: number) => SUB[d] ?? String(d);

/** nᵖ escrito: «1», «n», «n²». */
function textoPotencia(p: number): string {
  return p === 0 ? '1' : p === 1 ? 'n' : `n${sup(p)}`;
}

/** c · nᵖ escrito: «1», «n», «3n²». */
function textoCosto(c: number, p: number): string {
  if (p === 0) return String(c);
  return `${c === 1 ? '' : String(c)}${textoPotencia(p)}`;
}

/** «T(n) = 2 · T(n/2) + n, T(1) = 0» (como la fórmula de Hanói en la 1.2). */
export function textoRecurrencia(entrada: unknown): string {
  const r = comprobarRecurrencia(entrada);
  if (r.forma === 'fibonacci') {
    const mas = r.c === 0 ? '' : ` + ${String(r.c)}`;
    return `T(n) = T(n − 1) + T(n − 2)${mas}, T(0) = T(1) = ${String(r.t1)}`;
  }
  const llamada = r.forma === 'divide' ? `T(n/${String(r.b)})` : 'T(n − 1)';
  const factor = r.a === 1 ? '' : `${String(r.a)} · `;
  return `T(n) = ${factor}${llamada} + ${textoCosto(r.c, r.p)}, T(1) = ${String(r.t1)}`;
}

export interface TeoremaMaestro {
  /** 1: dominan las hojas (a > bᵖ); 2: todos los niveles igual (a = bᵖ); 3: domina la raíz (a < bᵖ). */
  readonly caso: 1 | 2 | 3;
  /** «a > bᵖ» con los números: «4 > 2¹». */
  readonly comparacion: string;
  /** k = log_b a, cuando importa (caso 1): «log₂ 3»; null si no. */
  readonly k: string | null;
  /** Su valor aproximado: «1,58»; null si k es entero o no importa. */
  readonly kAproximado: string | null;
  readonly theta: string;
}

/**
 * El teorema maestro en su forma simplificada, para «divide» (f(n) = c · nᵖ):
 * compara a con bᵖ. Con f polinómica la condición de regularidad del caso 3 se
 * cumple siempre (a · f(n/b) = (a/bᵖ) · f(n), con a/bᵖ < 1).
 */
export function teoremaMaestro(entrada: unknown): TeoremaMaestro {
  const r = comprobarRecurrencia(entrada);
  if (r.forma !== 'divide') {
    throw new ErrorRecurrencia('El teorema maestro es para T(n) = a · T(n/b) + f(n).');
  }
  const q = r.b ** r.p;
  const bp = `${String(r.b)}${sup(r.p)}`;
  if (r.a === q) {
    const theta = r.p === 0 ? 'Θ(log n)' : `Θ(${textoPotencia(r.p)} log n)`;
    return { caso: 2, comparacion: `${String(r.a)} = ${bp}`, k: null, kAproximado: null, theta };
  }
  if (r.a < q) {
    return {
      caso: 3,
      comparacion: `${String(r.a)} < ${bp}`,
      k: null,
      kAproximado: null,
      theta: `Θ(${textoPotencia(r.p)})`,
    };
  }
  // a > bᵖ: dominan las hojas, que son a^(log_b n) = n^(log_b a).
  // ¿a es una potencia exacta de b? Entonces k es entero (4 = 2²: k = 2).
  let m = 0;
  let bm = 1;
  while (bm < r.a) {
    bm *= r.b;
    m++;
  }
  const entero = bm === r.a ? m : null;
  const k = `log${sub(r.b)} ${String(r.a)}`;
  if (entero !== null) {
    return {
      caso: 1,
      comparacion: `${String(r.a)} > ${bp}`,
      k,
      kAproximado: null,
      theta: `Θ(${textoPotencia(entero)})`,
    };
  }
  const aprox = (Math.log(r.a) / Math.log(r.b)).toFixed(2).replace('.', ',');
  return {
    caso: 1,
    comparacion: `${String(r.a)} > ${bp}`,
    k,
    kAproximado: aprox,
    theta: 'Θ(nᵏ)',
  };
}

/** La cota Θ de cualquier forma: «Θ(n log n)», «Θ(n²)», «Θ(2ⁿ)», «Θ(φⁿ)». */
export function cotaTheta(entrada: unknown): string {
  const r = comprobarRecurrencia(entrada);
  if (r.forma === 'divide') return teoremaMaestro(r).theta;
  if (r.forma === 'fibonacci') return 'Θ(φⁿ)';
  // resta: con a = 1, la suma de c · kᵖ hasta n es Θ(nᵖ⁺¹); con a ≥ 2, Θ(aⁿ).
  return r.a === 1 ? `Θ(${textoPotencia(r.p + 1)})` : `Θ(${String(r.a)}ⁿ)`;
}
