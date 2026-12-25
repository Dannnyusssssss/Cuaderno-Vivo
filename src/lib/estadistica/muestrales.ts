// Catálogo de las distribuciones que salen del muestreo (Unidad 2): t de Student,
// χ² y F, con sus grados de libertad y sus topes, la f.d.p., la f.d.a., el cuantil y
// la llamada de R que da lo mismo. Va aparte del catálogo de la Unidad 1 porque el
// explorador de distribuciones no las ofrece. Lógica pura sobre el motor de
// Estadística (src/engines/estadistica/), que check:r compara con R.

import { dchisq, df, dt, pchisq, pf, pt, qchisq, qf, qt } from '../../engines/estadistica/index.ts';
import {
  comprobarParametros,
  lista,
  puntosDeCurva,
  v,
  type DistribucionBase,
  type Parametro,
} from './catalogo-comun.ts';

export const MUESTRALES = ['t', 'chi-cuadrado', 'f'] as const;
export type NombreMuestral = (typeof MUESTRALES)[number];

export interface Muestral extends DistribucionBase {
  /** El valor que deja debajo la probabilidad `q`. */
  readonly cuantil: (q: number, p: readonly number[]) => number;
}

/** Tope de los grados de libertad en la interfaz (el motor admite más). */
const GL_INTERFAZ = 1000;

const grados = (clave: string, rotulo: string, entero: boolean, inicial: number): Parametro => ({
  clave,
  rotulo,
  min: 1,
  max: GL_INTERFAZ,
  entero,
  inicial,
});

/** Del 0 a donde queda un 0,5 % por encima; si la curva está lejos del 0, empieza cerca de ella. */
function rangoPositivo(cuantil: (q: number) => number, tope: number): readonly [number, number] {
  const hasta = Math.min(cuantil(0.995), tope);
  const desde = cuantil(0.0005);
  return [desde < hasta / 4 ? 0 : desde, hasta];
}

export const CATALOGO_MUESTRALES: Readonly<Record<NombreMuestral, Muestral>> = {
  t: {
    nombre: 't de Student',
    tipo: 'continua',
    // Con decimales: los grados de libertad de Welch no son enteros.
    parametros: [grados('gl', 'gl (grados de libertad)', false, 9)],
    f: (x, p) => dt(x, v(p, 0)),
    F: (q, p, inferior) => pt(q, v(p, 0), inferior),
    cuantil: (q, p) => qt(q, v(p, 0)),
    soporte: () => [-Infinity, Infinity],
    rango: (p) => {
      const medio = Math.min(8, Math.max(4, qt(0.999, v(p, 0))));
      return [-medio, medio];
    },
    sufijoR: 't',
    argumentosR: (p) => lista(v(p, 0)),
  },
  'chi-cuadrado': {
    nombre: 'Chi cuadrado',
    tipo: 'continua',
    parametros: [grados('gl', 'gl (grados de libertad)', true, 9)],
    f: (x, p) => dchisq(x, v(p, 0)),
    F: (q, p, inferior) => pchisq(q, v(p, 0), inferior),
    cuantil: (q, p) => qchisq(q, v(p, 0)),
    soporte: () => [0, Infinity],
    rango: (p) => rangoPositivo((q) => qchisq(q, v(p, 0)), Infinity),
    sufijoR: 'chisq',
    argumentosR: (p) => lista(v(p, 0)),
  },
  f: {
    nombre: 'F de Fisher',
    tipo: 'continua',
    parametros: [
      grados('gl1', 'gl₁ (numerador)', true, 9),
      grados('gl2', 'gl₂ (denominador)', true, 11),
    ],
    f: (x, p) => df(x, v(p, 0), v(p, 1)),
    F: (q, p, inferior) => pf(q, v(p, 0), v(p, 1), inferior),
    cuantil: (q, p) => qf(q, v(p, 0), v(p, 1)),
    soporte: () => [0, Infinity],
    // Con pocos grados de libertad la cola no termina nunca: el dibujo se corta en 12.
    rango: (p) => rangoPositivo((q) => qf(q, v(p, 0), v(p, 1)), 12),
    sufijoR: 'f',
    argumentosR: (p) => lista(v(p, 0), v(p, 1)),
  },
};

export const esMuestral = (valor: unknown): valor is NombreMuestral =>
  typeof valor === 'string' && (MUESTRALES as readonly string[]).includes(valor);

/** Comprueba los grados de libertad y da los puntos de la curva. Lanza un RangeError claro. */
export function puntosDeMuestral(
  nombre: NombreMuestral,
  parametros: readonly unknown[],
): { x: number[]; y: number[] } {
  const d = CATALOGO_MUESTRALES[nombre];
  return puntosDeCurva(d, comprobarParametros(d, parametros));
}
