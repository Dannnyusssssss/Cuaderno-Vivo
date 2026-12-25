// Catálogo de t, χ² y F: sus curvas para los gráficos, sus topes y la llamada de R.
// Los valores del motor se comprueban en motor.test.ts y, contra R, en check:r.

import { describe, expect, it } from 'vitest';
import { puntosDeCurva } from '../../src/lib/estadistica/catalogo-comun.ts';
import { DISTRIBUCIONES, ErrorDeCampo } from '../../src/lib/estadistica/distribuciones.ts';
import {
  CATALOGO_MUESTRALES,
  MUESTRALES,
  esMuestral,
  puntosDeMuestral,
  type NombreMuestral,
} from '../../src/lib/estadistica/muestrales.ts';

/** Grados de libertad de cada una, con los topes. */
const GRADOS: Readonly<Record<NombreMuestral, readonly number[][]>> = {
  t: [[1], [1.5], [9], [30.43], [1000]],
  'chi-cuadrado': [[1], [2], [3], [40], [1000]],
  f: [
    [1, 1],
    [1, 1000],
    [2, 5],
    [9, 11],
    [1000, 1],
    [1000, 1000],
  ],
};

describe('catálogo de t, χ² y F', () => {
  it('no cambia las distribuciones que ofrece el explorador', () => {
    expect(DISTRIBUCIONES).toHaveLength(7);
    for (const nombre of MUESTRALES) {
      expect(DISTRIBUCIONES as readonly string[]).not.toContain(nombre);
      expect(esMuestral(nombre)).toBe(true);
    }
    for (const otro of ['normal', 'T', '', null, 3]) expect(esMuestral(otro)).toBe(false);
  });

  it.each(MUESTRALES)('%s: la curva se puede dibujar con cualquier grado de libertad', (nombre) => {
    const d = CATALOGO_MUESTRALES[nombre];
    for (const p of GRADOS[nombre]) {
      const { x, y } = puntosDeMuestral(nombre, p);
      const [desde, hasta] = d.rango(p);
      expect(x.length, p.join()).toBeGreaterThanOrEqual(160);
      expect([...x, ...y].every(Number.isFinite), p.join()).toBe(true);
      expect(y.every((valor) => valor >= 0)).toBe(true);
      expect(x.at(-1)).toBeCloseTo(hasta, 9);
      // Se ve la mayor parte del área (menos cuando la cola no termina nunca).
      const area = d.F(hasta, p, true) - (desde === 0 ? 0 : d.F(desde, p, true));
      expect(area, p.join()).toBeGreaterThan(p.includes(1) ? 0.7 : 0.94);
      // La punta de la curva cae dentro del dibujo, no en un borde (salvo la que baja desde 0).
      const punta = y.indexOf(Math.max(...y));
      if ((p[0] ?? 0) > 2 || nombre === 't') {
        expect(punta).toBeGreaterThan(2);
        expect(punta).toBeLessThan(x.length - 40);
      }
    }
  });

  it('con 1 grado de libertad, χ² y F empiezan después del pico infinito', () => {
    for (const [nombre, p] of [
      ['chi-cuadrado', [1]],
      ['f', [1, 8]],
    ] as const) {
      expect(CATALOGO_MUESTRALES[nombre].f(0, p)).toBe(Number.POSITIVE_INFINITY);
      const { x, y } = puntosDeMuestral(nombre, p);
      expect(x[0]).toBeGreaterThan(0);
      expect(x[0]).toBeLessThan(0.1);
      expect(Math.max(...y)).toBe(y[0]);
    }
    expect(puntosDeMuestral('chi-cuadrado', [2]).x[0]).toBe(0);
  });

  it('un NaN de la densidad no se quita en silencio: llega al gráfico, que lo rechaza', () => {
    const rota = {
      ...CATALOGO_MUESTRALES.t,
      f: (x: number) => (x > 0 ? Number.NaN : 1),
      rango: () => [-1, 1] as const,
    };
    const { x, y } = puntosDeCurva(rota, [9]);
    expect(x).toHaveLength(161);
    expect(y.filter(Number.isNaN)).toHaveLength(80);
  });

  it('cuantil y acumulada son inversas', () => {
    for (const nombre of MUESTRALES) {
      const d = CATALOGO_MUESTRALES[nombre];
      const p = d.parametros.map((parametro) => parametro.inicial);
      for (const q of [0.01, 0.5, 0.975]) expect(d.F(d.cuantil(q, p), p, true)).toBeCloseTo(q, 10);
      expect(d.F(1.3, p, true) + d.F(1.3, p, false)).toBeCloseTo(1, 12);
    }
  });

  it('la llamada de R lleva los grados de libertad con punto decimal', () => {
    const llamada = (nombre: NombreMuestral, p: number[]) => {
      const d = CATALOGO_MUESTRALES[nombre];
      return `p${d.sufijoR}(2, ${d.argumentosR(p)})`;
    };
    expect(llamada('t', [17.35])).toBe('pt(2, 17.35)');
    expect(llamada('chi-cuadrado', [9])).toBe('pchisq(2, 9)');
    expect(llamada('f', [9, 11])).toBe('pf(2, 9, 11)');
  });

  it('comprueba los grados de libertad y dice qué campo corregir', () => {
    const falla = (nombre: NombreMuestral, p: readonly unknown[]): unknown => {
      try {
        puntosDeMuestral(nombre, p);
      } catch (e: unknown) {
        return e;
      }
      return undefined;
    };
    for (const [nombre, p, campo, mensaje] of [
      ['t', [0.5], 'gl', /gl debe estar entre 1 y 1000/],
      ['t', ['9'], 'gl', /número/],
      ['chi-cuadrado', [2.5], 'gl', /entero/],
      ['chi-cuadrado', [1001], 'gl', /entre 1 y 1000/],
      ['f', [3, 0], 'gl2', /gl₂/],
      ['f', [Number.NaN, 3], 'gl1', /gl₁/],
    ] as const) {
      const error = falla(nombre, p);
      expect(error, `${nombre}(${p.join()})`).toBeInstanceOf(ErrorDeCampo);
      expect((error as ErrorDeCampo).campo).toBe(campo);
      expect((error as ErrorDeCampo).message).toMatch(mensaje);
    }
    expect(falla('f', [3])).toBeInstanceOf(RangeError);
  });
});
