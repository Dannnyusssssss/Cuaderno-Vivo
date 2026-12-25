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
import {
  comprobarParametros,
  lista,
  puntosDeCurva,
  v,
  type DistribucionBase,
} from './catalogo-comun.ts';

export { ErrorDeCampo } from './catalogo-comun.ts';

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

export interface Distribucion extends DistribucionBase {
  readonly media: (p: readonly number[]) => number;
  readonly varianza: (p: readonly number[]) => number;
  /** Extremos del ejemplo al elegirla. */
  readonly a: number;
  readonly b: number;
  /** Qué cuenta o mide X. */
  readonly nota: string;
}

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

/** Comprueba los parámetros contra la lista blanca y los topes. Lanza un RangeError claro. */
export const parametrosValidos = (
  nombre: NombreDistribucion,
  valores: readonly unknown[],
): number[] => comprobarParametros(CATALOGO[nombre], valores);

/** Barras que caben en el dibujo de una discreta: los topes de los parámetros no dan más. */
export const BARRAS_MAXIMAS = 130;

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
  return puntosDeCurva(d, p);
}
