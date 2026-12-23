// Motor de la tabla de crecimiento (3.2.3 y 3.2.5): valores exactos, el camino
// por logaritmos igual al exacto donde se cruzan, el formato, el tiempo a 10⁹
// operaciones por segundo, las cotas con n₀ y las entradas hostiles.

import { describe, expect, it } from 'vitest';
import {
  ErrorCrecimiento,
  FUNCIONES_CRECIMIENTO,
  LIMITE_EXACTO,
  N_TABLA,
  agruparCifras,
  evaluarPolinomio,
  formatoCantidad,
  menorN0,
  operaciones,
  superindice,
  tablaCrecimiento,
  tiempoA1e9,
  type Cantidad,
} from '../src/engines/crecimiento.ts';

const factorial = (n: number): bigint => {
  let r = 1n;
  for (let k = 2n; k <= BigInt(n); k++) r *= k;
  return r;
};
/** Una cantidad exacta; su log10 (lo usa el tiempo para elegir la unidad), si cabe en un Number. */
const exacta = (x: bigint): Cantidad => ({
  entero: x,
  real: null,
  log10: x === 0n ? Number.NEGATIVE_INFINITY : Math.log10(Number(x)),
});

describe('operaciones', () => {
  it('cuentas exactas con BigInt', () => {
    expect(operaciones('n', 1000).entero).toBe(1000n);
    expect(operaciones('n2', 1000).entero).toBe(1_000_000n);
    expect(operaciones('n3', 1_000_000).entero).toBe(10n ** 18n);
    expect(operaciones('exp', 64).entero).toBe(18_446_744_073_709_551_616n);
    expect(operaciones('fact', 20).entero).toBe(2_432_902_008_176_640_000n);
    expect(operaciones('fact', 100).entero).toBe(factorial(100));
  });

  it('log₂ n es exacto en las potencias de 2 y real en las demás', () => {
    expect(operaciones('log', 1024).entero).toBe(10n);
    expect(operaciones('nlog', 1024).entero).toBe(10_240n);
    expect(operaciones('log', 1).entero).toBe(0n);
    expect(operaciones('nlog', 1).entero).toBe(0n);
    const l = operaciones('log', 10);
    expect(l.entero).toBeNull();
    expect(l.real).toBeCloseTo(3.321928, 6);
    expect(operaciones('nlog', 1000).real).toBeCloseTo(9965.784, 3);
  });

  it('más allá del límite exacto, 2ⁿ y n! salen del logaritmo y dan el mismo texto que el entero', () => {
    // 300 n seguidos de cada uno: alguno cae cerca de un redondeo (3001! empieza por 1,2496…).
    for (let n = LIMITE_EXACTO.exp + 1; n <= LIMITE_EXACTO.exp + 300; n++) {
      const porLog = operaciones('exp', n);
      expect(porLog.entero).toBeNull();
      expect(formatoCantidad(porLog)).toBe(formatoCantidad(exacta(2n ** BigInt(n))));
      expect(tiempoA1e9(porLog)).toBe(
        tiempoA1e9({ ...exacta(2n ** BigInt(n)), log10: porLog.log10 }),
      );
    }
    let f = factorial(LIMITE_EXACTO.fact);
    for (let n = LIMITE_EXACTO.fact + 1; n <= LIMITE_EXACTO.fact + 300; n++) {
      f *= BigInt(n);
      const porLog = operaciones('fact', n);
      expect(porLog.entero).toBeNull();
      expect(formatoCantidad(porLog)).toBe(formatoCantidad(exacta(f)));
    }
  });

  it('los gigantes de un millón coinciden con su valor conocido', () => {
    expect(formatoCantidad(operaciones('exp', 1_000_000))).toBe('≈ 9,9 · 10³⁰¹⁰²⁹');
    expect(formatoCantidad(operaciones('fact', 1_000_000))).toBe('≈ 8,3 · 10⁵⁵⁶⁵⁷⁰⁸');
  });

  it.each([
    [0],
    [-1],
    [1_000_001],
    [2.5],
    [Number.NaN],
    [Number.POSITIVE_INFINITY],
    ['10'],
    [null],
    [undefined],
    [[10]],
    [10n],
  ])('rechaza n = %p', (n) => {
    expect(() => operaciones('n', n)).toThrow(ErrorCrecimiento);
  });

  it.each([['cubo'], ['toString'], ['__proto__'], [''], [null], [1]])(
    'rechaza la función %p',
    (f) => {
      expect(() => operaciones(f, 10)).toThrow(ErrorCrecimiento);
    },
  );
});

describe('formato', () => {
  it('agrupa de tres en tres desde cinco cifras', () => {
    expect(agruparCifras('6000')).toBe('6000');
    expect(agruparCifras('10000')).toBe('10 000');
    expect(agruparCifras('1048576')).toBe('1 048 576');
    expect(() => agruparCifras('1,5')).toThrow(ErrorCrecimiento);
  });

  it('superíndices de varias cifras', () => {
    expect(superindice(0)).toBe('⁰');
    expect(superindice(157)).toBe('¹⁵⁷');
    expect(() => superindice(-1)).toThrow(ErrorCrecimiento);
    expect(() => superindice(1.5)).toThrow(ErrorCrecimiento);
  });

  it('exacto hasta 7 cifras, potencia de 10 exacta, y si no «≈ m,m · 10ᵉ»', () => {
    expect(formatoCantidad(exacta(9_999_999n))).toBe('9 999 999');
    expect(formatoCantidad(exacta(10n ** 12n))).toBe('10¹²');
    expect(formatoCantidad(exacta(2_432_902_008_176_640_000n))).toBe('≈ 2,4 · 10¹⁸');
    // Redondeo que sube de exponente: 9,96 · 10⁹ → 1,0 · 10¹⁰.
    expect(formatoCantidad(exacta(9_960_000_000n))).toBe('≈ 1,0 · 10¹⁰');
    expect(formatoCantidad(exacta(12_345_678n))).toBe('≈ 1,2 · 10⁷');
  });

  it('los reales llevan «≈» y tres cifras significativas', () => {
    expect(formatoCantidad(operaciones('log', 10))).toBe('≈ 3,32');
    expect(formatoCantidad(operaciones('nlog', 10))).toBe('≈ 33,2');
    expect(formatoCantidad(operaciones('nlog', 100))).toBe('≈ 664');
    expect(formatoCantidad(operaciones('nlog', 1000))).toBe('≈ 9966');
    expect(formatoCantidad(operaciones('nlog', 1_000_000))).toBe('≈ 2,0 · 10⁷');
  });
});

describe('tiempoA1e9', () => {
  it.each([
    ['n', 10, '10 ns'],
    ['n3', 10, '1 µs'],
    ['exp', 10, '≈ 1,0 µs'],
    ['exp', 20, '≈ 1,0 ms'],
    ['n3', 1000, '1 s'],
    ['n2', 1_000_000, '≈ 17 min'],
    ['exp', 50, '≈ 13 días'],
    ['fact', 20, '≈ 77 años'],
    ['n3', 1_000_000, '≈ 32 años'],
    ['exp', 100, '≈ 4,0 · 10¹³ años'],
    ['log', 1, '0 ns'],
    ['log', 10, '≈ 3,3 ns'],
    // 999 950 884 ns: redondeado ya es un segundo, así que sube de unidad.
    ['n2', 31_622, '≈ 1,0 s'],
  ] as const)('%s con n = %i tarda %s', (f, n, esperado) => {
    expect(tiempoA1e9(operaciones(f, n))).toBe(esperado);
  });

  it('un día y un año exactos van en singular; el año es juliano (365,25 días)', () => {
    const dia = 86_400_000_000_000n;
    expect(tiempoA1e9(exacta(dia))).toBe('1 día');
    expect(tiempoA1e9(exacta(2n * dia))).toBe('2 días');
    expect(tiempoA1e9(exacta((dia * 36_525n) / 100n))).toBe('1 año');
    expect(tiempoA1e9(exacta(365n * dia))).toBe('365 días');
    expect(tiempoA1e9(exacta(1_000_000_000n))).toBe('1 s');
  });

  it('no se desborda con los gigantes', () => {
    expect(tiempoA1e9(operaciones('fact', 1000))).toBe('≈ 1,3 · 10²⁵⁵¹ años');
    expect(tiempoA1e9(operaciones('exp', 1_000_000))).toMatch(/^≈ \d,\d · 10[⁰-⁹¹²³]+ años$/u);
  });
});

describe('tablaCrecimiento', () => {
  const tabla = tablaCrecimiento();

  it('una fila por n de la teoría, con las 7 funciones en orden', () => {
    expect(tabla.map((f) => f.n)).toEqual([...N_TABLA]);
    expect(tabla.map((f) => f.nTexto)).toEqual(['10', '20', '50', '100', '1000', '10⁶']);
    for (const fila of tabla) {
      expect(fila.celdas.map((c) => c.funcion)).toEqual([...FUNCIONES_CRECIMIENTO]);
    }
  });

  it('en cada fila, cada función crece más que la anterior (desde n = 10)', () => {
    for (const n of N_TABLA) {
      const logs = FUNCIONES_CRECIMIENTO.map((f) => operaciones(f, n).log10);
      for (let i = 1; i < logs.length; i++) {
        expect(logs[i]).toBeGreaterThan(logs[i - 1] ?? Number.POSITIVE_INFINITY);
      }
    }
  });

  it('las cifras que cita la teoría', () => {
    const celda = (n: number, f: string) =>
      tabla.find((x) => x.n === n)?.celdas.find((c) => c.funcion === f);
    expect(celda(20, 'fact')).toEqual({
      funcion: 'fact',
      operaciones: '≈ 2,4 · 10¹⁸',
      tiempo: '≈ 77 años',
    });
    expect(celda(1_000_000, 'n2')).toEqual({
      funcion: 'n2',
      operaciones: '10¹²',
      tiempo: '≈ 17 min',
    });
    expect(celda(1_000_000, 'nlog')?.tiempo).toBe('≈ 20 ms');
  });

  it('rechaza listas vacías, largas o con un n fuera de rango', () => {
    expect(() => tablaCrecimiento([])).toThrow(ErrorCrecimiento);
    expect(() => tablaCrecimiento(Array.from({ length: 13 }, () => 10))).toThrow(ErrorCrecimiento);
    expect(() => tablaCrecimiento([10, 0])).toThrow(ErrorCrecimiento);
  });
});

describe('cotas con n₀ (3n² + 5n + 2 frente a n²)', () => {
  const f = [3, 5, 2] as const;
  const g = [1, 0, 0] as const;

  it('el polinomio vale lo que debe', () => {
    expect(evaluarPolinomio(f, 5)).toBe(102n);
    expect(evaluarPolinomio(f, 6)).toBe(140n);
  });

  it('c = 4 da n₀ = 6 (en 5: 102 > 100; en 6: 140 ≤ 144); c = 10 da n₀ = 1', () => {
    expect(menorN0(f, g, 4, 10_000)).toBe(6);
    expect(evaluarPolinomio(f, 5) > 4n * evaluarPolinomio(g, 5)).toBe(true);
    expect(evaluarPolinomio(f, 6) <= 4n * evaluarPolinomio(g, 6)).toBe(true);
    expect(menorN0(f, g, 10, 10_000)).toBe(1);
  });

  it('con c = 3 no hay n₀: 3n² + 5n + 2 siempre pasa a 3n²', () => {
    expect(menorN0(f, g, 3, 10_000)).toBeNull();
  });

  it('n² no es O(n): para cada c, n² pasa a c · n desde n = c + 1', () => {
    for (const c of [1, 10, 100, 1000]) {
      expect(menorN0([1, 0, 0], [1, 0], c, 10_000)).toBeNull();
    }
  });

  it.each([
    [[], g, 4],
    [[0, 1], g, 4],
    [[1, 2, 3, 4, 5], g, 4],
    [[1.5], g, 4],
    [[-1, 0], g, 4],
    [[1001], g, 4],
    [f, g, 0],
    [f, g, 1001],
    [f, g, 2.5],
  ])('rechaza %p, %p, c = %p', (p, q, c) => {
    expect(() => menorN0(p, q, c, 100)).toThrow(ErrorCrecimiento);
  });

  it('rechaza un rango fuera de tope', () => {
    expect(() => menorN0(f, g, 4, 0)).toThrow(ErrorCrecimiento);
    expect(() => menorN0(f, g, 4, 10_001)).toThrow(ErrorCrecimiento);
  });
});
