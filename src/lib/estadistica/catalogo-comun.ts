// Lo que comparten los catálogos de distribuciones: la forma de una entrada, la
// comprobación de sus parámetros y los puntos de su curva. Está aparte para que un
// bloque vivo cargue solo el catálogo que usa.

import { literal } from './entrada-datos.ts';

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

export interface DistribucionBase {
  readonly nombre: string;
  readonly tipo: 'discreta' | 'continua';
  readonly parametros: readonly Parametro[];
  /** Comprobación entre parámetros: el error y el campo que hay que corregir, o null si valen. */
  readonly revisar?: (p: readonly number[]) => { texto: string; campo: string } | null;
  readonly f: (x: number, p: readonly number[]) => number;
  /** P(X ≤ q), o P(X > q) con `inferior` en false. */
  readonly F: (q: number, p: readonly number[], inferior: boolean) => number;
  /** Menor y mayor valor posible de X (±Infinity si no hay tope). */
  readonly soporte: (p: readonly number[]) => readonly [number, number];
  /** Primer y último valor que muestra el gráfico. */
  readonly rango: (p: readonly number[]) => readonly [number, number];
  /** Sufijo de las funciones de R: «binom» → dbinom, pbinom. */
  readonly sufijoR: string;
  /** Los argumentos de R tras el primero: «10, 0.3». */
  readonly argumentosR: (p: readonly number[]) => string;
}

/** Valor i de los parámetros (ya comprobados: siempre está). */
export const v = (p: readonly number[], i: number): number => p[i] ?? Number.NaN;
export const lista = (...valores: number[]): string => valores.map(literal).join(', ');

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
export function comprobarParametros(d: DistribucionBase, valores: readonly unknown[]): number[] {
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

const PUNTOS_CURVA = 160;

/**
 * Los puntos (x, f(x)) de la curva de una continua. Donde la densidad es infinita
 * (el 0 de χ² o F con 1 grado de libertad) no hay punto: la curva, y el área que se
 * resalte desde 0, empiezan en el siguiente. Un NaN no se quita: es un fallo del
 * cálculo y el gráfico lo rechaza.
 */
export function puntosDeCurva(
  d: DistribucionBase,
  p: readonly number[],
): { x: number[]; y: number[] } {
  const [desde, hasta] = d.rango(p);
  const puntos = Array.from({ length: PUNTOS_CURVA + 1 }, (_, i) => {
    const x = desde + ((hasta - desde) * i) / PUNTOS_CURVA;
    return { x, y: d.f(x, p) };
  }).filter(({ y }) => y !== Number.POSITIVE_INFINITY);
  return { x: puntos.map(({ x }) => x), y: puntos.map(({ y }) => y) };
}
