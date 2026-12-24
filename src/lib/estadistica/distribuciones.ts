// Catálogo de las distribuciones notables de la Unidad 1 para el explorador y los
// gráficos: parámetros con sus topes, f.d.p., f.d.a., esperanza, varianza y la
// llamada de R que da lo mismo. Lógica pura sobre el motor de Estadística
// (src/engines/estadistica/), que check:r compara con R.

import {
  dbinom,
  dexp,
  dgeom,
  dhyper,
  dnorm,
  dpois,
  dunif,
  pbinom,
  pexp,
  pgeom,
  phyper,
  pnorm,
  ppois,
  punif,
} from '../../engines/estadistica/index.ts';
import { literal } from './entrada-datos.ts';

export const DISTRIBUCIONES = [
  'binomial',
  'geometrica',
  'hipergeometrica',
  'poisson',
  'uniforme',
  'normal',
  'exponencial',
] as const;
export type NombreDistribucion = (typeof DISTRIBUCIONES)[number];

export interface Parametro {
  /** Clave del campo (minúsculas): «n», «p», «tasa». */
  readonly clave: string;
  /** Lo que lee el lector: «n (ensayos)». */
  readonly rotulo: string;
  readonly min: number;
  readonly max: number;
  readonly entero: boolean;
  readonly inicial: number;
}

export interface Distribucion {
  readonly nombre: string;
  readonly tipo: 'discreta' | 'continua';
  readonly parametros: readonly Parametro[];
  /** Comprobación entre parámetros: el error y el campo que hay que corregir, o null si valen. */
  readonly revisar?: (p: readonly number[]) => { texto: string; campo: string } | null;
  readonly f: (x: number, p: readonly number[]) => number;
  /** P(X ≤ q), o P(X > q) con `inferior` en false. */
  readonly F: (q: number, p: readonly number[], inferior: boolean) => number;
  readonly media: (p: readonly number[]) => number;
  readonly varianza: (p: readonly number[]) => number;
  /** Menor y mayor valor posible de X (±Infinity si no hay tope). */
  readonly soporte: (p: readonly number[]) => readonly [number, number];
  /** Primer y último valor que muestra el gráfico. */
  readonly rango: (p: readonly number[]) => readonly [number, number];
  /** Sufijo de las funciones de R: «binom» → dbinom, pbinom. */
  readonly sufijoR: string;
  /** Los argumentos de R tras el primero: «10, 0.3». */
  readonly argumentosR: (p: readonly number[]) => string;
  /** Extremos del ejemplo al elegirla. */
  readonly a: number;
  readonly b: number;
  /** Qué cuenta o mide X. */
  readonly nota: string;
}

/** Valor i de los parámetros (ya comprobados: siempre está). */
const v = (p: readonly number[], i: number): number => p[i] ?? Number.NaN;
const lista = (...valores: number[]): string => valores.map(literal).join(', ');

export const CATALOGO: Readonly<Record<NombreDistribucion, Distribucion>> = {
  binomial: {
    nombre: 'Binomial',
    tipo: 'discreta',
    parametros: [
      { clave: 'n', rotulo: 'n (ensayos)', min: 1, max: 100, entero: true, inicial: 8 },
      {
        clave: 'p',
        rotulo: 'p (probabilidad de éxito)',
        min: 0.01,
        max: 0.99,
        entero: false,
        inicial: 0.35,
      },
    ],
    f: (x, p) => dbinom(x, v(p, 0), v(p, 1)),
    F: (q, p, inferior) => pbinom(q, v(p, 0), v(p, 1), inferior),
    media: (p) => v(p, 0) * v(p, 1),
    varianza: (p) => v(p, 0) * v(p, 1) * (1 - v(p, 1)),
    soporte: (p) => [0, v(p, 0)],
    rango: (p) => [0, v(p, 0)],
    sufijoR: 'binom',
    argumentosR: (p) => lista(v(p, 0), v(p, 1)),
    a: 2,
    b: 4,
    nota: 'X cuenta los éxitos en n ensayos independientes con la misma p.',
  },
  geometrica: {
    nombre: 'Geométrica',
    tipo: 'discreta',
    parametros: [
      {
        clave: 'p',
        rotulo: 'p (probabilidad de éxito)',
        min: 0.05,
        max: 0.99,
        entero: false,
        inicial: 0.25,
      },
    ],
    f: (x, p) => dgeom(x, v(p, 0)),
    F: (q, p, inferior) => pgeom(q, v(p, 0), inferior),
    media: (p) => (1 - v(p, 0)) / v(p, 0),
    varianza: (p) => (1 - v(p, 0)) / v(p, 0) ** 2,
    soporte: () => [0, Infinity],
    rango: (p) => [0, Math.max(5, Math.ceil(Math.log(0.002) / Math.log(1 - v(p, 0))))],
    sufijoR: 'geom',
    argumentosR: (p) => lista(v(p, 0)),
    a: 0,
    b: 3,
    nota: 'X cuenta los fracasos antes del primer éxito, como R. Los ensayos son X + 1.',
  },
  hipergeometrica: {
    nombre: 'Hipergeométrica',
    tipo: 'discreta',
    parametros: [
      { clave: 'poblacion', rotulo: 'N (población)', min: 2, max: 1000, entero: true, inicial: 20 },
      {
        clave: 'exitos',
        rotulo: 'R (éxitos en la población)',
        min: 0,
        max: 1000,
        entero: true,
        inicial: 6,
      },
      { clave: 'muestra', rotulo: 'n (muestra)', min: 1, max: 60, entero: true, inicial: 5 },
    ],
    revisar: (p) =>
      v(p, 1) > v(p, 0) || v(p, 2) > v(p, 0)
        ? {
            texto: 'R y n no pueden ser mayores que N.',
            campo: v(p, 1) > v(p, 0) ? 'exitos' : 'muestra',
          }
        : null,
    f: (x, p) => dhyper(x, v(p, 1), v(p, 0) - v(p, 1), v(p, 2)),
    F: (q, p, inferior) => phyper(q, v(p, 1), v(p, 0) - v(p, 1), v(p, 2), inferior),
    media: (p) => (v(p, 2) * v(p, 1)) / v(p, 0),
    varianza: (p) => {
      const q = v(p, 1) / v(p, 0);
      return v(p, 2) * q * (1 - q) * ((v(p, 0) - v(p, 2)) / (v(p, 0) - 1));
    },
    soporte: (p) => [Math.max(0, v(p, 2) - (v(p, 0) - v(p, 1))), Math.min(v(p, 2), v(p, 1))],
    rango: (p) => [
      Math.max(0, v(p, 2) - (v(p, 0) - v(p, 1))),
      Math.max(1, Math.min(v(p, 2), v(p, 1))),
    ],
    sufijoR: 'hyper',
    argumentosR: (p) => lista(v(p, 1), v(p, 0) - v(p, 1), v(p, 2)),
    a: 1,
    b: 2,
    nota: 'X cuenta los éxitos en una muestra sin reposición. En R van los éxitos, los fracasos (N − R) y la muestra.',
  },
  poisson: {
    nombre: 'Poisson',
    tipo: 'discreta',
    parametros: [
      {
        clave: 'tasa',
        rotulo: 'λ (media por intervalo)',
        min: 0.1,
        max: 50,
        entero: false,
        inicial: 6,
      },
    ],
    f: (x, p) => dpois(x, v(p, 0)),
    F: (q, p, inferior) => ppois(q, v(p, 0), inferior),
    media: (p) => v(p, 0),
    varianza: (p) => v(p, 0),
    soporte: () => [0, Infinity],
    rango: (p) => {
      const ancho = 4 * Math.sqrt(v(p, 0));
      return [
        Math.max(0, Math.floor(v(p, 0) - ancho)),
        Math.max(4, Math.ceil(v(p, 0) + ancho + 1)),
      ];
    },
    sufijoR: 'pois',
    argumentosR: (p) => lista(v(p, 0)),
    a: 4,
    b: 7,
    nota: 'X cuenta los eventos en un intervalo. λ y X hablan del mismo intervalo.',
  },
  uniforme: {
    nombre: 'Uniforme',
    tipo: 'continua',
    parametros: [
      {
        clave: 'min',
        rotulo: 'a (mínimo)',
        min: -100_000,
        max: 100_000,
        entero: false,
        inicial: 0,
      },
      {
        clave: 'max',
        rotulo: 'b (máximo)',
        min: -100_000,
        max: 100_000,
        entero: false,
        inicial: 12,
      },
    ],
    // 1,001 − 1 no da 0,001 exacto en coma flotante: la comparación lleva tolerancia.
    revisar: (p) =>
      v(p, 1) - v(p, 0) < 0.001 - 1e-9
        ? { texto: 'El máximo debe ser mayor que el mínimo (por 0,001 o más).', campo: 'max' }
        : null,
    f: (x, p) => dunif(x, v(p, 0), v(p, 1)),
    F: (q, p, inferior) => punif(q, v(p, 0), v(p, 1), inferior),
    media: (p) => (v(p, 0) + v(p, 1)) / 2,
    varianza: (p) => (v(p, 1) - v(p, 0)) ** 2 / 12,
    soporte: (p) => [v(p, 0), v(p, 1)],
    rango: (p) => {
      const aire = (v(p, 1) - v(p, 0)) * 0.15;
      return [v(p, 0) - aire, v(p, 1) + aire];
    },
    sufijoR: 'unif',
    argumentosR: (p) => lista(v(p, 0), v(p, 1)),
    a: 3,
    b: 9,
    nota: 'Todos los valores entre a y b tienen la misma densidad, 1/(b − a).',
  },
  normal: {
    nombre: 'Normal',
    tipo: 'continua',
    parametros: [
      {
        clave: 'media',
        rotulo: 'μ (media)',
        min: -100_000,
        max: 100_000,
        entero: false,
        inicial: 500,
      },
      {
        clave: 'desviacion',
        rotulo: 'σ (desviación estándar)',
        min: 0.001,
        max: 100_000,
        entero: false,
        inicial: 8,
      },
    ],
    f: (x, p) => dnorm(x, v(p, 0), v(p, 1)),
    F: (q, p, inferior) => pnorm(q, v(p, 0), v(p, 1), inferior),
    media: (p) => v(p, 0),
    varianza: (p) => v(p, 1) ** 2,
    soporte: () => [-Infinity, Infinity],
    rango: (p) => [v(p, 0) - 4 * v(p, 1), v(p, 0) + 4 * v(p, 1)],
    sufijoR: 'norm',
    argumentosR: (p) => lista(v(p, 0), v(p, 1)),
    a: 494,
    b: 510,
    nota: 'R pide la desviación estándar σ, no la varianza σ².',
  },
  exponencial: {
    nombre: 'Exponencial',
    tipo: 'continua',
    parametros: [
      {
        clave: 'tasa',
        rotulo: 'λ (tasa)',
        min: 0.001,
        max: 1000,
        entero: false,
        inicial: 0.1,
      },
    ],
    f: (x, p) => dexp(x, v(p, 0)),
    F: (q, p, inferior) => pexp(q, v(p, 0), inferior),
    media: (p) => 1 / v(p, 0),
    varianza: (p) => 1 / v(p, 0) ** 2,
    soporte: () => [0, Infinity],
    rango: (p) => [0, 6 / v(p, 0)],
    sufijoR: 'exp',
    argumentosR: (p) => lista(v(p, 0)),
    a: 5,
    b: 15,
    nota: 'X mide el tiempo o la distancia entre dos eventos de Poisson. La media es 1/λ.',
  },
};

export const esDistribucion = (valor: unknown): valor is NombreDistribucion =>
  typeof valor === 'string' && (DISTRIBUCIONES as readonly string[]).includes(valor);

/** Un valor que no vale, con la clave del campo que hay que corregir. */
export class ErrorDeCampo extends RangeError {
  readonly campo: string;
  constructor(mensaje: string, campo: string) {
    super(mensaje);
    this.name = 'ErrorDeCampo';
    this.campo = campo;
  }
}

/** Comprueba los parámetros contra la lista blanca y los topes. Lanza un RangeError claro. */
export function parametrosValidos(
  nombre: NombreDistribucion,
  valores: readonly unknown[],
): number[] {
  const d = CATALOGO[nombre];
  if (valores.length !== d.parametros.length) {
    throw new RangeError(
      `${d.nombre} lleva ${String(d.parametros.length)} parámetro${d.parametros.length === 1 ? '' : 's'}.`,
    );
  }
  const p = d.parametros.map((parametro, i) => {
    const valor = valores[i];
    const simbolo = parametro.rotulo.split(' ')[0] ?? '';
    if (typeof valor !== 'number' || !Number.isFinite(valor)) {
      throw new ErrorDeCampo(`${simbolo} debe ser un número.`, parametro.clave);
    }
    if (parametro.entero && !Number.isInteger(valor)) {
      throw new ErrorDeCampo(`${simbolo} debe ser un número entero.`, parametro.clave);
    }
    if (valor < parametro.min || valor > parametro.max) {
      const texto = (x: number) => literal(x).replace('-', '−').replace('.', ',');
      throw new ErrorDeCampo(
        `${simbolo} debe estar entre ${texto(parametro.min)} y ${texto(parametro.max)}.`,
        parametro.clave,
      );
    }
    return valor;
  });
  const problema = d.revisar?.(p) ?? null;
  if (problema !== null) throw new ErrorDeCampo(problema.texto, problema.campo);
  return p;
}

/** Barras que caben en el dibujo de una discreta: los topes de los parámetros no dan más. */
export const BARRAS_MAXIMAS = 130;
const PUNTOS_CURVA = 160;

/**
 * Los puntos (x, f(x)) del gráfico: todos los enteros del rango en una discreta
 * (sin las colas que no se verían) y la curva en una continua. En la uniforme,
 * los saltos en a y b se dibujan con dos puntos casi juntos.
 */
export function puntosDeGrafico(
  nombre: NombreDistribucion,
  p: readonly number[],
): { x: number[]; y: number[] } {
  const d = CATALOGO[nombre];
  const [desde, hasta] = d.rango(p);
  if (d.tipo === 'discreta') {
    const todos = Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
    const maximo = Math.max(...todos.map((x) => d.f(x, p)));
    const visibles = todos.filter((x) => d.f(x, p) >= maximo * 1e-3);
    const x = todos.length <= 21 ? todos : visibles;
    return { x, y: x.map((valor) => d.f(valor, p)) };
  }
  if (nombre === 'uniforme') {
    const [a, b] = [v(p, 0), v(p, 1)];
    const paso = (b - a) * 1e-6;
    const x = [desde, a - paso, a, b, b + paso, hasta];
    return { x, y: x.map((valor) => d.f(valor, p)) };
  }
  const x = Array.from(
    { length: PUNTOS_CURVA + 1 },
    (_, i) => desde + ((hasta - desde) * i) / PUNTOS_CURVA,
  );
  return { x, y: x.map((valor) => d.f(valor, p)) };
}
