// Motor de la tabla de crecimiento (DOMAIN.md §3, 3.2.3 y 3.2.5): cuántas
// operaciones hacen log₂ n, n, n log₂ n, n², n³, 2ⁿ y n! para un n dado, y
// cuánto tardarían a 10⁹ operaciones por segundo (una cifra redonda: una
// máquina real hace más o menos según la operación).
//
// Valores exactos con BigInt mientras se pueden calcular enteros; 2ⁿ con
// n > 10 000 y n! con n > 3000 salen de su logaritmo (un test comprueba que los
// dos caminos dan el mismo texto donde se cruzan). Las cifras de la teoría se
// atan a este motor por test.
//
// Lógica pura: sin DOM, sin azar, sin reloj. Solo corre en el build. Fuera de
// los topes lanza ErrorCrecimiento antes de calcular nada.

export class ErrorCrecimiento extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorCrecimiento';
  }
}

export const FUNCIONES_CRECIMIENTO = ['log', 'n', 'nlog', 'n2', 'n3', 'exp', 'fact'] as const;
export type FuncionCrecimiento = (typeof FUNCIONES_CRECIMIENTO)[number];

/** Cómo se escribe cada función en la tabla (solo Unicode, sin HTML). */
export const NOMBRE_FUNCION: Readonly<Record<FuncionCrecimiento, string>> = {
  log: 'log₂ n',
  n: 'n',
  nlog: 'n log₂ n',
  n2: 'n²',
  n3: 'n³',
  exp: '2ⁿ',
  fact: 'n!',
};

/** n de 1 a un millón: la fila más grande de la tabla. */
export const TOPES_CRECIMIENTO = { nMin: 1, nMax: 1_000_000 } as const;

/** Hasta aquí 2ⁿ y n! se calculan enteros; más allá, por su logaritmo. */
export const LIMITE_EXACTO = { exp: 10_000, fact: 3000 } as const;

/** Filas de la tabla de la teoría. */
export const N_TABLA = [10, 20, 50, 100, 1000, 1_000_000] as const;

/** Operaciones por segundo que se suponen para la columna de tiempo. */
export const OPERACIONES_POR_SEGUNDO = 1_000_000_000;

/**
 * Una cantidad de operaciones: entera y exacta (`entero`), real (`real`, para
 * log₂ n y n log₂ n cuando no son enteros) o solo su logaritmo en base 10 (los
 * gigantes). `log10` siempre está (−Infinity para el 0).
 */
export interface Cantidad {
  readonly entero: bigint | null;
  readonly real: number | null;
  readonly log10: number;
}

function comprobarN(n: unknown): number {
  if (
    typeof n !== 'number' ||
    !Number.isSafeInteger(n) ||
    n < TOPES_CRECIMIENTO.nMin ||
    n > TOPES_CRECIMIENTO.nMax
  ) {
    throw new ErrorCrecimiento(
      `n va de ${String(TOPES_CRECIMIENTO.nMin)} a ${String(TOPES_CRECIMIENTO.nMax)}.`,
    );
  }
  return n;
}

function comprobarFuncion(f: unknown): FuncionCrecimiento {
  if (typeof f !== 'string' || !(FUNCIONES_CRECIMIENTO as readonly string[]).includes(f)) {
    throw new ErrorCrecimiento('Función de crecimiento desconocida.');
  }
  return f as FuncionCrecimiento;
}

/** log₁₀ de un entero positivo grande, sin pasar por Number (que se desborda). */
function log10DeEntero(x: bigint): number {
  const s = x.toString();
  const cabeza = Number(s.slice(0, 17));
  return Math.log10(cabeza) + (s.length - Math.min(s.length, 17));
}

const deEntero = (x: bigint): Cantidad => ({
  entero: x,
  real: null,
  log10: x === 0n ? Number.NEGATIVE_INFINITY : log10DeEntero(x),
});

/** log₂ n, exacto si n es potencia de 2. */
function log2(n: number): { readonly entero: bigint | null; readonly real: number } {
  const real = Math.log2(n);
  // n ≤ 10⁶ < 2²⁰: si n es potencia de 2, Math.log2 da el entero exacto.
  return { entero: 2 ** Math.round(real) === n ? BigInt(Math.round(real)) : null, real };
}

/** log₁₀(n!) por suma compensada (Kahan): el error queda muy por debajo de la cifra que se muestra. */
function log10Factorial(n: number): number {
  let suma = 0;
  let compensa = 0;
  for (let k = 2; k <= n; k++) {
    const y = Math.log10(k) - compensa;
    const t = suma + y;
    compensa = t - suma - y;
    suma = t;
  }
  return suma;
}

function factorialExacto(n: number): bigint {
  let r = 1n;
  for (let k = 2n; k <= BigInt(n); k++) r *= k;
  return r;
}

/** Las operaciones de `f` con `n` datos. Valida las dos entradas. */
export function operaciones(fEntrada: unknown, nEntrada: unknown): Cantidad {
  const f = comprobarFuncion(fEntrada);
  const n = comprobarN(nEntrada);
  const N = BigInt(n);
  switch (f) {
    case 'log': {
      const l = log2(n);
      return l.entero === null
        ? { entero: null, real: l.real, log10: Math.log10(l.real) }
        : deEntero(l.entero);
    }
    case 'nlog': {
      const l = log2(n);
      if (l.entero !== null) return deEntero(N * l.entero);
      const real = n * l.real;
      return { entero: null, real, log10: Math.log10(real) };
    }
    case 'n':
      return deEntero(N);
    case 'n2':
      return deEntero(N * N);
    case 'n3':
      return deEntero(N * N * N);
    case 'exp':
      return n <= LIMITE_EXACTO.exp
        ? deEntero(2n ** N)
        : { entero: null, real: null, log10: n * Math.log10(2) };
    case 'fact':
      return n <= LIMITE_EXACTO.fact
        ? deEntero(factorialExacto(n))
        : { entero: null, real: null, log10: log10Factorial(n) };
  }
}

// ---------------------------------------------------------------------------
// Formato

const SUPER = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'] as const;

/** «¹⁵⁷» para 157 (enteros ≥ 0). */
export function superindice(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0) throw new ErrorCrecimiento('Exponente no válido.');
  return String(n).replace(/\d/gu, (d) => SUPER[Number(d)] ?? d);
}

/** Agrupa de tres en tres con un espacio desde cinco cifras («1 000 000», «6000»). */
export function agruparCifras(digitos: string): string {
  if (!/^\d+$/.test(digitos)) throw new ErrorCrecimiento('Solo cifras.');
  if (digitos.length < 5) return digitos;
  const grupos: string[] = [];
  for (let fin = digitos.length; fin > 0; fin -= 3) {
    grupos.unshift(digitos.slice(Math.max(0, fin - 3), fin));
  }
  return grupos.join(' ');
}

/** Desde aquí (10⁷) los números se escriben como potencia de 10. */
const EXPONENTE_CIENTIFICO = 7;

/**
 * «≈ 2,4 · 10¹⁸»: `m` son las dos cifras significativas ya redondeadas (10 a
 * 100; 100 sube de exponente). Se redondea una sola vez: redondear antes a tres
 * cifras haría de 1,2496 primero 125 y después 1,3.
 */
function cientifica(mEntrada: number, exponente: number): string {
  const m = mEntrada === 100 ? 10 : mEntrada;
  const e = mEntrada === 100 ? exponente + 1 : exponente;
  return `≈ ${String(Math.floor(m / 10))},${String(m % 10)} · 10${superindice(e)}`;
}

/** Desde las cifras exactas: la tercera decide el redondeo. */
function cientificaDeCifras(tresCifras: number, exponente: number): string {
  return cientifica(Math.round(tresCifras / 10), exponente);
}

/** Desde el logaritmo: la mantisa es 10 elevado a su parte decimal. */
function cientificaDeLog(log10: number): string {
  const e = Math.floor(log10);
  return cientifica(Math.round(10 ** (log10 - e) * 10), e);
}

function decimal(x: number, decimales: number): string {
  return x.toFixed(decimales).replace('.', ',');
}

/** Un real que no es entero: «≈ 3,32», «≈ 664», «≈ 2,0 · 10⁷». */
function formatoReal(x: number): string {
  if (x >= 10 ** EXPONENTE_CIENTIFICO) return cientificaDeLog(Math.log10(x));
  // Tres cifras significativas: 3,32 · 33,2 · 664 (los umbrales evitan «10,00» y «100,0»).
  if (x >= 99.95) return `≈ ${agruparCifras(String(Math.round(x)))}`;
  return `≈ ${decimal(x, x >= 9.995 ? 1 : 2)}`;
}

/**
 * Cómo se escribe una cantidad en la tabla: exacta hasta 7 cifras («1 048 576»),
 * «10¹²» si es una potencia de 10 exacta, y si no «≈ 2,4 · 10¹⁸».
 */
export function formatoCantidad(c: Cantidad): string {
  if (c.entero !== null) {
    const s = c.entero.toString();
    if (s.length <= EXPONENTE_CIENTIFICO) return agruparCifras(s);
    if (/^10+$/.test(s)) return `10${superindice(s.length - 1)}`;
    return cientificaDeCifras(Number(s.slice(0, 3)), s.length - 1);
  }
  if (c.real !== null) return formatoReal(c.real);
  return cientificaDeLog(c.log10);
}

// ---------------------------------------------------------------------------
// Tiempo a 10⁹ operaciones por segundo (una operación = 1 ns)

/** Unidades de tiempo, de menor a mayor, con su duración en nanosegundos. */
interface Unidad {
  readonly nombre: string;
  /** Con «1» exacto: «1 día», «1 año» (los símbolos no cambian). */
  readonly singular: string;
  readonly ns: bigint;
}

const UNIDADES: readonly Unidad[] = [
  { nombre: 'ns', singular: 'ns', ns: 1n },
  { nombre: 'µs', singular: 'µs', ns: 1000n },
  { nombre: 'ms', singular: 'ms', ns: 1_000_000n },
  { nombre: 's', singular: 's', ns: 1_000_000_000n },
  { nombre: 'min', singular: 'min', ns: 60_000_000_000n },
  { nombre: 'h', singular: 'h', ns: 3_600_000_000_000n },
  { nombre: 'días', singular: 'día', ns: 86_400_000_000_000n },
  // Año juliano: 365,25 días.
  { nombre: 'años', singular: 'año', ns: 31_557_600_000_000_000n },
];

/** Cuándo se pasa a la unidad siguiente (1000 ns → µs; 60 s → min; 365,25 días → años). */
function unidadPara(log10ns: number): Unidad {
  let elegida = UNIDADES[0];
  for (const u of UNIDADES) {
    if (log10ns >= Math.log10(Number(u.ns))) elegida = u;
  }
  if (elegida === undefined) throw new ErrorCrecimiento('Sin unidades.');
  return elegida;
}

/**
 * Como `unidadPara`, pero si el valor redondeado ya llega a la unidad siguiente,
 * pasa a ella: 999 950 884 ns sale «≈ 1,0 s», no «≈ 1000 ms».
 */
function unidadConRedondeo(log10ns: number): Unidad {
  const u = unidadPara(log10ns);
  const siguiente = UNIDADES[UNIDADES.indexOf(u) + 1];
  if (siguiente === undefined) return u;
  const x = 10 ** (log10ns - Math.log10(Number(u.ns)));
  const mostrado = x < 9.95 ? Math.round(x * 10) / 10 : Math.round(x);
  return mostrado >= Number(siguiente.ns) / Number(u.ns) ? siguiente : u;
}

/** Un valor en su unidad: «≈ 3,3», «17», «≈ 77», «≈ 9,6 · 10⁴⁷». */
function formatoEnUnidad(x: number, exacto: boolean): string {
  if (x >= 10 ** EXPONENTE_CIENTIFICO) return cientificaDeLog(Math.log10(x));
  const prefijo = exacto ? '' : '≈ ';
  // Por debajo de 9,95 una cifra decimal («≈ 3,3»); el umbral evita «≈ 10,0».
  if (x < 9.95 && !exacto) return `${prefijo}${decimal(x, 1)}`;
  return `${prefijo}${agruparCifras(String(Math.round(x)))}`;
}

/**
 * El tiempo de `c` operaciones a 10⁹ por segundo: «10 ns», «≈ 1,0 ms»,
 * «≈ 17 min», «≈ 9,6 · 10⁴⁷ años». Sin «≈» solo cuando la cuenta es exacta.
 */
export function tiempoA1e9(c: Cantidad): string {
  // El 0 (log₂ 1) tiene log10 = −∞: cae en ns y sale exacto, «0 ns».
  const u = unidadConRedondeo(c.log10);
  const log10EnUnidad = c.log10 - Math.log10(Number(u.ns));
  if (c.entero !== null && c.entero % u.ns === 0n && log10EnUnidad < EXPONENTE_CIENTIFICO) {
    const enUnidad = Number(c.entero / u.ns);
    return `${formatoEnUnidad(enUnidad, true)} ${enUnidad === 1 ? u.singular : u.nombre}`;
  }
  // Por el logaritmo: 10 ** log10 se desbordaría con 1000! (más de 10³⁰⁸).
  return log10EnUnidad >= EXPONENTE_CIENTIFICO
    ? `${cientificaDeLog(log10EnUnidad)} ${u.nombre}`
    : `${formatoEnUnidad(10 ** log10EnUnidad, false)} ${u.nombre}`;
}

// ---------------------------------------------------------------------------
// La tabla

export interface CeldaCrecimiento {
  readonly funcion: FuncionCrecimiento;
  readonly operaciones: string;
  readonly tiempo: string;
}

export interface FilaCrecimiento {
  readonly n: number;
  /** «10», «1000», «10⁶». */
  readonly nTexto: string;
  readonly celdas: readonly CeldaCrecimiento[];
}

/** «10⁶» para un millón; el resto, como cantidad exacta. */
function textoDeN(n: number): string {
  return formatoCantidad(deEntero(BigInt(n))).replace(/^1 000 000$/, `10${superindice(6)}`);
}

/** Una fila por n (por defecto, las de la teoría), con las 7 funciones en orden. */
export function tablaCrecimiento(ns: readonly number[] = N_TABLA): readonly FilaCrecimiento[] {
  if (!Array.isArray(ns) || ns.length === 0 || ns.length > N_TABLA.length * 2) {
    throw new ErrorCrecimiento('Lista de n vacía o demasiado larga.');
  }
  return ns.map((nEntrada) => {
    const n = comprobarN(nEntrada);
    return {
      n,
      nTexto: textoDeN(n),
      celdas: FUNCIONES_CRECIMIENTO.map((funcion) => {
        const c = operaciones(funcion, n);
        return { funcion, operaciones: formatoCantidad(c), tiempo: tiempoA1e9(c) };
      }),
    };
  });
}

// ---------------------------------------------------------------------------
// Cotas: f(n) ≤ c · g(n) desde n₀ (3.2.3), con polinomios de coeficientes enteros

/** Topes de los polinomios de las cotas: hasta grado 3, coeficientes de 0 a 1000. */
export const TOPES_COTA = { grado: 3, coeficiente: 1000, c: 1000, hasta: 10_000 } as const;

/** Coeficientes de mayor a menor grado: [3, 5, 2] es 3n² + 5n + 2. */
export type Polinomio = readonly number[];

function comprobarPolinomio(p: unknown): Polinomio {
  if (
    !Array.isArray(p) ||
    p.length === 0 ||
    p.length > TOPES_COTA.grado + 1 ||
    !p.every(
      (x) =>
        typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x <= TOPES_COTA.coeficiente,
    ) ||
    p[0] === 0
  ) {
    throw new ErrorCrecimiento(
      `Polinomio de grado ≤ ${String(TOPES_COTA.grado)} con coeficientes de 0 a ${String(TOPES_COTA.coeficiente)} y el primero distinto de 0.`,
    );
  }
  return p as Polinomio;
}

/** El valor exacto del polinomio en n (Horner). */
export function evaluarPolinomio(p: Polinomio, n: number): bigint {
  const q = comprobarPolinomio(p);
  const N = BigInt(comprobarN(n));
  return q.reduce((acc, coef) => acc * N + BigInt(coef), 0n);
}

/**
 * El menor n₀ tal que f(n) ≤ c · g(n) para todo n de n₀ a `hasta`; null si ni
 * en `hasta` se cumple. Con 3n² + 5n + 2 y g = n²: c = 4 da 6 y c = 10 da 1.
 */
export function menorN0(
  f: Polinomio,
  g: Polinomio,
  cEntrada: number,
  hasta: number,
): number | null {
  if (!Number.isSafeInteger(cEntrada) || cEntrada < 1 || cEntrada > TOPES_COTA.c) {
    throw new ErrorCrecimiento(`c va de 1 a ${String(TOPES_COTA.c)}.`);
  }
  if (!Number.isSafeInteger(hasta) || hasta < 1 || hasta > TOPES_COTA.hasta) {
    throw new ErrorCrecimiento(`El rango llega como mucho a ${String(TOPES_COTA.hasta)}.`);
  }
  const c = BigInt(cEntrada);
  let n0: number | null = null;
  for (let n = hasta; n >= 1; n--) {
    if (evaluarPolinomio(f, n) > c * evaluarPolinomio(g, n)) break;
    n0 = n;
  }
  return n0;
}
