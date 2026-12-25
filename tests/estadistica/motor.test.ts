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

describe('t, χ² y F (contra R 4.6.2)', () => {
  it('densidades, también en el borde x = 0', () => {
    cerca(m.dt(1.3, 7), 0.16209295508952071);
    cerca(m.dt(0, 1), 1 / Math.PI);
    cerca(m.dt(-25, 3.6), 2.5962317808824981e-6);
    cerca(m.dt(2, 10_000), 0.054000412160239042);
    cerca(m.dchisq(3.2, 5), 0.15368893726785562);
    cerca(m.dchisq(900, 1000), 0.00067929589628741539);
    expect([1, 2, 3].map((gl) => m.dchisq(0, gl))).toEqual([Infinity, 0.5, 0]);
    cerca(m.df(1.7, 6, 11), 0.23793802819770538);
    cerca(m.df(50, 4, 9), 3.2344885867012052e-7);
    expect([1, 2, 3].map((gl) => m.df(0, gl, 8))).toEqual([Infinity, 1, 0]);
    expect([m.dchisq(-1, 3), m.df(-1, 3, 3)]).toEqual([0, 0]);
    // El menor número mayor que 0: v/2 sería 0 y 1/w no cabría en un número.
    cerca(m.dchisq(5e-324, 2), 0.5);
    cerca(m.df(5e-324, 1, 1), 1 / (Math.PI * Math.sqrt(5e-324)));
  });

  it('acumuladas, con error relativo también en las colas lejanas', () => {
    const relativo = (obtenido: number, esperado: number) => {
      expect(Math.abs(obtenido / esperado - 1)).toBeLessThan(1e-9);
    };
    relativo(m.pt(2.262157, 9), 0.9749999933477842);
    relativo(m.pt(-40, 5), 9.2059810858864758e-8);
    relativo(m.pt(12, 33.7, false), 5.1293515188209312e-14);
    relativo(m.pt(1e6, 1, false), 3.1830988618368455e-7);
    expect(m.pt(0, 4)).toBe(0.5);
    relativo(m.pchisq(3.841459, 1), 0.95000000534680429);
    relativo(m.pchisq(200, 10, false), 1.6139305336977309e-37);
    relativo(m.pchisq(1e-8, 4), 1.2499999958333336e-17);
    relativo(m.pchisq(10_300, 10_000, false), 0.017638117447345399);
    relativo(m.pf(3.5, 4, 10), 0.95081185967506854);
    relativo(m.pf(400, 3, 12, false), 2.7509098106618313e-12);
    relativo(m.pf(1e-6, 1, 30), 0.00079126423351490952);
    relativo(m.pf(1.05, 10_000, 10_000, false), 0.0073573382358560948);
    expect([m.pchisq(0, 3), m.pchisq(-2, 3, false), m.pf(-2, 3, 3)]).toEqual([0, 1, 0]);
  });

  it('cuantiles', () => {
    cerca(m.qt(0.975, 9), 2.2621571627982049);
    cerca(m.qt(0.995, 12.4), 3.0366932634708359);
    cerca(m.qt(0.05, 1), -6.3137515146750438);
    cerca(m.qt(1e-10, 3), -2225.7692846830946);
    cerca(m.qchisq(0.025, 19), 8.9065164819879712);
    cerca(m.qchisq(0.975, 19), 32.852326861729708);
    cerca(m.qchisq(0.99, 1), 6.6348966010212127);
    cerca(m.qf(0.05, 7, 11), 0.27754361814355732);
    cerca(m.qf(0.95, 7, 11), 3.0123303430431001);
    cerca(m.qf(0.975, 1, 4), 12.2178626330711);
    expect([m.qt(0, 5), m.qt(0.5, 5), m.qt(1, 5)]).toEqual([-Infinity, 0, Infinity]);
    expect([m.qchisq(0, 5), m.qchisq(1, 5)]).toEqual([0, Infinity]);
    expect([m.qf(0, 5, 5), m.qf(1, 5, 5)]).toEqual([0, Infinity]);
    // Exacto: tan²(πp/2). R pierde aquí las últimas cifras (da 2,46736e-12).
    cerca(m.qf(1e-6, 1, 1) / Math.tan((Math.PI * 1e-6) / 2) ** 2, 1);
  });

  it('en todos los topes: acumulada y cuantil son inversas y las colas se complementan', () => {
    const grados = [1, 1.5, 2, 9, 30.43, 1000, m.GL_MAXIMO];
    // Con 1 grado de libertad, el cuantil de 1e-9 ya ronda −3e8: cerca del tope de entrada.
    const probabilidades = [1e-9, 0.005, 0.05, 0.3, 0.7, 0.95, 0.995];
    for (const gl of grados) {
      for (const p of probabilidades) {
        cerca(m.pt(m.qt(p, gl), gl), p);
        cerca(m.pchisq(m.qchisq(p, gl), gl), p);
        for (const gl2 of grados) {
          const x = m.qf(p, gl, gl2);
          cerca(m.pf(x, gl, gl2), p);
          cerca(m.pf(x, gl, gl2) + m.pf(x, gl, gl2, false), 1);
        }
      }
    }
  });

  it('relaciones entre ellas y con la normal', () => {
    for (const x of [0.2, 1.4, 5]) {
      cerca(m.pf(x * x, 1, 12), 1 - 2 * m.pt(x, 12, false)); // T² es F(1, gl)
      cerca(m.pchisq(x * x, 1), 1 - 2 * m.pnorm(x, 0, 1, false)); // Z² es χ²(1)
      cerca(m.pchisq(x, 2), m.pexp(x, 0.5));
      cerca(m.pf(x, 5, 8), m.pf(1 / x, 8, 5, false));
      cerca(m.pt(-x, 6), m.pt(x, 6, false));
    }
    expect(Math.abs(m.qt(0.975, 10_000) - m.qnorm(0.975))).toBeLessThan(3e-4);
  });

  it('un cuantil que pasa del tope de las acumuladas se rechaza, no se calcula mal', () => {
    cerca(m.qt(1e-12, 1), -318309886183.79);
    expect(() => m.pt(m.qt(1e-12, 1), 1)).toThrow(RangeError);
    // Con los niveles de significación y los grados de la interfaz queda muy lejos.
    expect(Math.abs(m.qt(0.005, 1))).toBeLessThan(100);
    expect(m.qf(0.995, 1, 1)).toBeLessThan(20_000);
  });

  it('valida sus argumentos', () => {
    expect(() => m.pt(1, 0.5)).toThrow(/«df» debe ser un número entre 1 y 10000/);
    expect(() => m.qchisq(0.5, 10_001)).toThrow(/«df»/);
    expect(() => m.pf(1, 0, 5)).toThrow(/«df1»/);
    expect(() => m.df(1, 5, Number.NaN)).toThrow(/«df2»/);
    expect(() => m.qf(1.2, 5, 5)).toThrow(/«p»/);
    expect(() => m.dt(Number.POSITIVE_INFINITY, 5)).toThrow(/«x»/);
    expect(() => m.pchisq('3' as unknown as number, 5)).toThrow(/«q»/);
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
