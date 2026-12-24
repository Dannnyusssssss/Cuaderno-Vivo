// Motor numérico de Estadística sin R: valores de referencia (salidas de R 4.6.1
// con datos propios y valores clásicos de tablas), casos borde y el borde de
// validación. La comparación masiva contra R la hace check:r.

import { describe, expect, it } from 'vitest';
import * as m from '../../src/engines/estadistica/index.ts';

const A = [12, 15, 15, 17, 18, 19, 21, 22, 22, 22, 25, 41];
function cerca(obtenido: number, esperado: number, rel = 1e-9): void {
  expect(Math.abs(obtenido - esperado)).toBeLessThanOrEqual(1e-13 + rel * Math.abs(esperado));
}

describe('descriptiva (contra R)', () => {
  it('centro, dispersión y moda', () => {
    expect(m.media(A)).toBe(20.75);
    expect(m.mediana(A)).toBe(20);
    expect(m.mediana([3, 1, 2])).toBe(2);
    expect(m.modas(A)).toEqual([22]);
    expect(m.modas([1, 1, 2, 2, 3])).toEqual([1, 2]);
    expect(m.modas([1, 2, 3])).toEqual([]);
    expect(m.rango(A)).toBe(29);
    cerca(m.desviacion(A), 7.387028, 1e-7);
  });

  it('tres maneras de calcular Q1 dan tres valores distintos', () => {
    // a mano p·(n + 1) = type 6; quantile() por defecto = type 7; boxplot usa fivenum (16).
    expect(m.cuantilManual(A, 0.25)).toBe(15.5);
    expect(m.cuantilR(A, 0.25)).toBe(16.5);
    expect(m.cuantilManual(A, 0.1)).toBeCloseTo(12.9, 12);
    expect(m.cuantilR(A, 0.1)).toBe(15);
    expect(m.cuantilManual(A, 0.5)).toBe(m.mediana(A));
    expect(m.cuantilR(A, 0.5)).toBe(m.mediana(A));
    expect(m.cuantilManual(A, 0)).toBe(12);
    expect(m.cuantilManual(A, 1)).toBe(41);
    expect(m.rangoIntercuartilico(A)).toBe(5.5);
  });

  it('psych::describe', () => {
    const d = m.describir(A);
    expect(d.n).toBe(12);
    expect(d.trimmed).toBe(19.6);
    cerca(d.mad, 3.7065);
    cerca(d.skew, 1.500338, 1e-6);
    cerca(d.kurtosis, 1.947836, 1e-6);
    cerca(d.se, 2.132451, 1e-6);
  });

  it('correlación', () => {
    cerca(m.correlacion([1, 2, 3, 4], [2, 4, 6, 8]), 1);
    cerca(m.correlacion([1, 2, 3, 4], [8, 6, 4, 2]), -1);
    expect(() => m.correlacion([1, 1, 1], [1, 2, 3])).toThrow(/constante/);
    expect(() => m.correlacion([1, 2], [1, 2, 3])).toThrow(/mismo largo/);
  });
});

describe('discretas', () => {
  it('valores de referencia', () => {
    cerca(m.dbinom(2, 5, 0.1), 0.0729);
    cerca(m.pbinom(2, 5, 0.1), 0.99144);
    expect(m.qbinom(0.5, 10, 0.5)).toBe(5);
    cerca(m.dhyper(3, 7, 3, 5), 5 / 12);
    expect(m.dhyper(1, 7, 3, 5)).toBe(0); // fuera del soporte: hacen falta al menos 2 éxitos
    cerca(m.dpois(15, 10), 0.0347180696306842, 1e-12);
    cerca(m.ppois(1, 2, false), 0.593994150290162, 1e-12);
    expect(m.qpois(0.5, 3)).toBe(3);
    cerca(m.dgeom(0, 0.3), 0.3);
    cerca(m.dgeom(2, 0.3), 0.3 * 0.49);
    cerca(m.pgeom(2, 0.3), 1 - 0.7 ** 3);
    cerca(m.dnbinom(0, 3, 0.5), 0.125);
    cerca(m.dBernoulli(1, 0.1), 0.1);
    cerca(m.dUniformeDiscreta(3, 1, 6), 1 / 6);
    expect(m.dUniformeDiscreta(7, 1, 6)).toBe(0);
  });

  it('las masas suman 1 y las colas se complementan', () => {
    const suma = (f: (x: number) => number, n: number) =>
      Array.from({ length: n + 1 }, (_, x) => f(x)).reduce((s, v) => s + v, 0);
    cerca(
      suma((x) => m.dbinom(x, 40, 0.37), 40),
      1,
      1e-12,
    );
    cerca(
      suma((x) => m.dhyper(x, 12, 9, 10), 10),
      1,
      1e-12,
    );
    cerca(m.ppois(4, 3.2) + m.ppois(4, 3.2, false), 1, 1e-12);
    cerca(m.pnbinom(6, 3, 0.4) + m.pnbinom(6, 3, 0.4, false), 1, 1e-12);
    cerca(m.pbinom(7, 20, 0.3) + m.pbinom(7, 20, 0.3, false), 1, 1e-12);
  });

  it('casos borde como R', () => {
    expect(m.dbinom(2.5, 5, 0.1)).toBe(0);
    expect(m.dbinom(0, 5, 0)).toBe(1);
    expect(m.dbinom(5, 5, 1)).toBe(1);
    expect(m.pbinom(-1, 5, 0.1)).toBe(0);
    expect(m.pbinom(2.7, 5, 0.1)).toBe(m.pbinom(2, 5, 0.1));
    expect(m.pbinom(9, 5, 0.1)).toBe(1);
    expect(m.dpois(0, 0)).toBe(1);
    expect(m.qpois(1, 2)).toBe(Number.POSITIVE_INFINITY);
    expect(m.combinaciones(5, 2)).toBe(10);
    expect(m.combinaciones(10, 5)).toBe(252);
    expect(m.combinaciones(3, 5)).toBe(0);
  });

  it('valida sus argumentos', () => {
    expect(() => m.dbinom(1, 5, 1.2)).toThrow(/«prob»/);
    expect(() => m.dbinom(1, 2.5, 0.5)).toThrow(/entero/);
    expect(() => m.dbinom(1, 20_000, 0.5)).toThrow(/«size»/);
    expect(() => m.dhyper(1, 3, 3, 7)).toThrow(/«k»/);
    expect(() => m.dpois(1, -1)).toThrow(/«lambda»/);
    expect(() => m.dgeom(1, 0)).toThrow(/mayor que 0/);
    expect(() => m.dbinom(Number.NaN, 5, 0.5)).toThrow(/«x»/);
    expect(() => m.pbinom('2' as unknown as number, 5, 0.5)).toThrow(/«q»/);
  });
});

describe('continuas', () => {
  it('normal: valores clásicos', () => {
    cerca(m.pnorm(1.96), 0.9750021048517795, 1e-13);
    cerca(m.qnorm(0.975), 1.959963984540054, 1e-13);
    cerca(m.pnorm(-10), 7.619853024160527e-24, 1e-12);
    cerca(m.pnorm(10, 0, 1, false), 7.619853024160527e-24, 1e-12);
    cerca(m.pnorm(110, 100, 10), m.pnorm(1));
    expect(m.pnorm(0)).toBe(0.5);
    cerca(m.qnorm(0.5, 70, 8), 70);
    expect(m.qnorm(0)).toBe(Number.NEGATIVE_INFINITY);
    expect(m.qnorm(1)).toBe(Number.POSITIVE_INFINITY);
    cerca(m.dnorm(0), 1 / Math.sqrt(2 * Math.PI), 1e-15);
  });

  it('pnorm y qnorm son inversas, también en las colas', () => {
    for (const p of [1e-300, 1e-20, 1e-6, 0.01, 0.3, 0.5, 0.7, 0.99, 0.999999]) {
      cerca(m.pnorm(m.qnorm(p)), p, 1e-11);
    }
  });

  it('erfc a ambos lados del cambio de método (z = 2)', () => {
    cerca(m.erfc(1.9999999999), m.erfc(2.0000000001), 1e-9);
    cerca(m.erfc(2), 0.004677734981047266, 1e-13);
    cerca(m.erfc(-1), 2 - m.erfc(1), 1e-15);
  });

  it('uniforme y exponencial', () => {
    cerca(m.punif(8.8, 7, 10), 0.6);
    cerca(m.punif(9.5, 7, 10) - m.punif(7.4, 7, 10), 0.7);
    expect(m.punif(6, 7, 10)).toBe(0);
    expect(m.dunif(8, 7, 10)).toBeCloseTo(1 / 3, 15);
    cerca(m.qunif(0.5, 7, 10), 8.5);
    cerca(m.pexp(212.5, 0.01), 0.880567, 1e-6);
    cerca(m.pexp(1, 2, false), Math.exp(-2));
    cerca(m.qexp(m.pexp(3, 0.5), 0.5), 3);
    expect(m.pexp(-1, 2)).toBe(0);
  });

  it('valida sus argumentos', () => {
    expect(() => m.punif(1, 5, 5)).toThrow(/mayor que «min»/);
    expect(() => m.pnorm(1, 0, 0)).toThrow(/«sd»/);
    expect(() => m.pexp(1, 0)).toThrow(/«rate»/);
    expect(() => m.qnorm(1.5)).toThrow(/«p»/);
    expect(() => m.pnorm(Number.POSITIVE_INFINITY)).toThrow(/«q»/);
  });
});

describe('borde de validación', () => {
  it('muestras: tipo, tamaño y valores', () => {
    expect(() => m.media([])).toThrow(/de 1 a 5000/);
    expect(() => m.media('1 2' as unknown as number[])).toThrow(/lista/);
    expect(() => m.media([1, Number.NaN])).toThrow(/«datos\[2\]»/);
    expect(() => m.media(Array(5001).fill(1))).toThrow(/de 1 a 5000/);
    expect(() => m.varianza([3])).toThrow(/de 2 a 5000/);
    expect(() => m.media([1e10])).toThrow(/«datos\[1\]»/);
  });
});
