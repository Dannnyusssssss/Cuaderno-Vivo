// Motor de recurrencias (3.2.6): definición igual a forma cerrada en todo el
// dominio, el catálogo de la teoría (atado a los motores de Hanói y del árbol de
// llamadas), la tabla por niveles, el teorema maestro y las entradas hostiles.

import { describe, expect, it } from 'vitest';
import { arbolDeFibonacci } from '../src/engines/arbol-llamadas.ts';
import { torresDeHanoi } from '../src/engines/hanoi.ts';
import {
  CATALOGO_RECURRENCIAS,
  ErrorRecurrencia,
  TOPES_RECURRENCIAS,
  comprobarRecurrencia,
  cotaTheta,
  formaCerrada,
  niveles,
  teoremaMaestro,
  textoRecurrencia,
  valor,
  type Recurrencia,
} from '../src/engines/recurrencias.ts';

const { binaria, mezcla, hanoi, factorial, suma, fibonacci } = CATALOGO_RECURRENCIAS;

/** Todas las recurrencias de la lista blanca, cada una con todos sus n. */
function* dominio(): Generator<[Recurrencia, number]> {
  const d = TOPES_RECURRENCIAS.divide;
  for (let a = 1; a <= d.aMax; a++)
    for (let b: number = d.bMin; b <= d.bMax; b++)
      for (let p = 0; p <= d.pMax; p++)
        for (let c = 1; c <= d.cMax; c++)
          for (let t1 = 0; t1 <= d.t1Max; t1++)
            for (let n = 1; n <= d.nMax; n *= b) yield [{ forma: 'divide', a, b, c, p, t1 }, n];
  const r = TOPES_RECURRENCIAS.resta;
  for (let a = 1; a <= r.aMax; a++)
    for (let p = 0; p <= (a === 1 ? r.pMax : 0); p++)
      for (let c = 1; c <= r.cMax; c++)
        for (let t1 = 0; t1 <= r.t1Max; t1++)
          for (let n = 1; n <= r.nMax; n++) yield [{ forma: 'resta', a, c, p, t1 }, n];
  const f = TOPES_RECURRENCIAS.fibonacci;
  for (let c = 0; c <= f.cMax; c++)
    for (let t1 = 0; t1 <= f.t1Max; t1++)
      if (c + t1 > 0) for (let n = 0; n <= f.nMax; n++) yield [{ forma: 'fibonacci', c, t1 }, n];
}

describe('definición frente a forma cerrada', () => {
  it('coinciden en todo el dominio de la lista blanca', () => {
    let casos = 0;
    for (const [r, n] of dominio()) {
      if (valor(r, n) !== formaCerrada(r, n)) {
        throw new Error(`No coinciden: ${JSON.stringify(r)} con n = ${String(n)}`);
      }
      casos++;
    }
    expect(casos).toBeGreaterThan(170_000);
  });

  it('la suma de los niveles es T(n) en «divide» y «resta»', () => {
    for (const [r, n] of dominio()) {
      if (r.forma === 'fibonacci' || (r.forma === 'resta' && n > 20)) continue;
      const total = niveles(r, n).reduce((s, x) => s + x.costoNivel, 0n);
      if (total !== valor(r, n)) {
        throw new Error(`Niveles: ${JSON.stringify(r)} con n = ${String(n)}`);
      }
    }
  });
});

describe('el catálogo de la teoría', () => {
  it('binaria: log₂ n + 1 comparaciones', () => {
    for (let k = 0; k <= 20; k++) expect(valor(binaria, 2 ** k)).toBe(BigInt(k + 1));
  });

  it('mezcla: n log₂ n con T(1) = 0', () => {
    for (let k = 0; k <= 20; k++) expect(valor(mezcla, 2 ** k)).toBe(BigInt(2 ** k * k));
  });

  it('Hanói: 2ⁿ − 1, los mismos movimientos que el motor de Hanói', () => {
    for (let n = 1; n <= 64; n++) expect(valor(hanoi, n)).toBe(2n ** BigInt(n) - 1n);
    for (let n = 1; n <= 4; n++) {
      expect(valor(hanoi, n)).toBe(BigInt(torresDeHanoi(n).movimientos.length));
    }
  });

  it('factorial: n llamadas; suma: n(n + 1)/2', () => {
    for (let n = 1; n <= 64; n++) {
      expect(valor(factorial, n)).toBe(BigInt(n));
      expect(valor(suma, n)).toBe(BigInt((n * (n + 1)) / 2));
    }
  });

  it('Fibonacci: 2 · fib(n + 1) − 1 llamadas, las mismas que dibuja el árbol de llamadas', () => {
    const fib = [0n, 1n];
    for (let k = 2; k <= 92; k++) fib.push((fib[k - 1] ?? 0n) + (fib[k - 2] ?? 0n));
    for (let n = 0; n <= 90; n++) expect(valor(fibonacci, n)).toBe(2n * (fib[n + 1] ?? 0n) - 1n);
    for (let n = 1; n <= 6; n++) {
      expect(valor(fibonacci, n)).toBe(BigInt(arbolDeFibonacci(n).llamadas.length));
    }
    // fib(46) cabe en un int; sus llamadas, no: 5 942 430 145.
    expect(valor(fibonacci, 46)).toBe(5_942_430_145n);
  });

  it('textos', () => {
    expect(textoRecurrencia(binaria)).toBe('T(n) = T(n/2) + 1, T(1) = 1');
    expect(textoRecurrencia(mezcla)).toBe('T(n) = 2 · T(n/2) + n, T(1) = 0');
    expect(textoRecurrencia(hanoi)).toBe('T(n) = 2 · T(n − 1) + 1, T(1) = 1');
    expect(textoRecurrencia(suma)).toBe('T(n) = T(n − 1) + n, T(1) = 1');
    expect(textoRecurrencia(fibonacci)).toBe('T(n) = T(n − 1) + T(n − 2) + 1, T(0) = T(1) = 1');
    expect(textoRecurrencia({ forma: 'divide', a: 4, b: 2, c: 3, p: 2, t1: 1 })).toBe(
      'T(n) = 4 · T(n/2) + 3n², T(1) = 1',
    );
    expect(textoRecurrencia({ forma: 'fibonacci', c: 0, t1: 1 })).toBe(
      'T(n) = T(n − 1) + T(n − 2), T(0) = T(1) = 1',
    );
  });

  it('cotas Θ', () => {
    expect(cotaTheta(binaria)).toBe('Θ(log n)');
    expect(cotaTheta(mezcla)).toBe('Θ(n log n)');
    expect(cotaTheta(hanoi)).toBe('Θ(2ⁿ)');
    expect(cotaTheta(factorial)).toBe('Θ(n)');
    expect(cotaTheta(suma)).toBe('Θ(n²)');
    expect(cotaTheta(fibonacci)).toBe('Θ(φⁿ)');
    expect(cotaTheta({ forma: 'resta', a: 1, c: 1, p: 3, t1: 1 })).toBe('Θ(n⁴)');
    expect(cotaTheta({ forma: 'resta', a: 3, c: 1, p: 0, t1: 1 })).toBe('Θ(3ⁿ)');
  });
});

describe('niveles', () => {
  it('mezcla con n = 8: tres niveles de costo 8 y las hojas en 0', () => {
    expect(niveles(mezcla, 8)).toEqual([
      { nivel: 0, llamadas: 1n, tamano: 8, costoLlamada: 8n, costoNivel: 8n, hojas: false },
      { nivel: 1, llamadas: 2n, tamano: 4, costoLlamada: 4n, costoNivel: 8n, hojas: false },
      { nivel: 2, llamadas: 4n, tamano: 2, costoLlamada: 2n, costoNivel: 8n, hojas: false },
      { nivel: 3, llamadas: 8n, tamano: 1, costoLlamada: 0n, costoNivel: 0n, hojas: true },
    ]);
  });

  it('Hanói con n = 3: 1, 2 y 4 llamadas', () => {
    expect(niveles(hanoi, 3).map((x) => [x.llamadas, x.tamano, x.costoNivel])).toEqual([
      [1n, 3, 1n],
      [2n, 2, 2n],
      [4n, 1, 4n],
    ]);
  });

  it('n = 1: un solo nivel, el de la hoja', () => {
    expect(niveles(mezcla, 1)).toEqual([
      { nivel: 0, llamadas: 1n, tamano: 1, costoLlamada: 0n, costoNivel: 0n, hojas: true },
    ]);
  });

  it('Fibonacci no tiene tabla por niveles', () => {
    expect(() => niveles(fibonacci, 5)).toThrow(ErrorRecurrencia);
  });
});

describe('teorema maestro (forma simplificada: a frente a bᵖ)', () => {
  it.each([
    [{ a: 1, b: 2, p: 0 }, 2, '1 = 2⁰', 'Θ(log n)'],
    [{ a: 2, b: 2, p: 1 }, 2, '2 = 2¹', 'Θ(n log n)'],
    [{ a: 4, b: 2, p: 2 }, 2, '4 = 2²', 'Θ(n² log n)'],
    [{ a: 1, b: 2, p: 1 }, 3, '1 < 2¹', 'Θ(n)'],
    [{ a: 2, b: 2, p: 2 }, 3, '2 < 2²', 'Θ(n²)'],
    [{ a: 4, b: 2, p: 1 }, 1, '4 > 2¹', 'Θ(n²)'],
    [{ a: 8, b: 2, p: 2 }, 1, '8 > 2²', 'Θ(n³)'],
    [{ a: 2, b: 2, p: 0 }, 1, '2 > 2⁰', 'Θ(n)'],
  ] as const)('%o: caso %i (%s) ⇒ %s', (abp, caso, comparacion, theta) => {
    const t = teoremaMaestro({ forma: 'divide', c: 1, t1: 1, ...abp });
    expect(t.caso).toBe(caso);
    expect(t.comparacion).toBe(comparacion);
    expect(t.theta).toBe(theta);
  });

  it('con k no entero, se nombra antes: k = log₂ 3 ≈ 1,58', () => {
    expect(teoremaMaestro({ forma: 'divide', a: 3, b: 2, c: 1, p: 1, t1: 1 })).toEqual({
      caso: 1,
      comparacion: '3 > 2¹',
      k: 'log₂ 3',
      kAproximado: '1,58',
      theta: 'Θ(nᵏ)',
    });
  });

  it('solo para «divide»', () => {
    expect(() => teoremaMaestro(hanoi)).toThrow(ErrorRecurrencia);
    expect(() => teoremaMaestro(fibonacci)).toThrow(ErrorRecurrencia);
  });

  it('la cota coincide con el crecimiento: T(2n)/T(n) se acerca a lo que dice Θ', () => {
    // Caso 1 con Θ(n²): al duplicar n, T se multiplica por casi 4.
    const r = { forma: 'divide', a: 4, b: 2, c: 1, p: 1, t1: 1 } as const;
    const cociente = Number(valor(r, 2 ** 20)) / Number(valor(r, 2 ** 19));
    expect(cociente).toBeCloseTo(4, 3);
  });
});

describe('validación (lista blanca y topes)', () => {
  it.each([
    [null],
    [undefined],
    [[1, 2]],
    ['divide'],
    [{}],
    [{ forma: 'otra' }],
    [{ forma: 'divide', a: 2, b: 2, c: 1, p: 1 }],
    [{ forma: 'divide', a: 2, b: 2, c: 1, p: 1, t1: 0, extra: 1 }],
    [{ forma: 'divide', a: 9, b: 2, c: 1, p: 1, t1: 0 }],
    [{ forma: 'divide', a: 2, b: 1, c: 1, p: 1, t1: 0 }],
    [{ forma: 'divide', a: 2, b: 5, c: 1, p: 1, t1: 0 }],
    [{ forma: 'divide', a: 2, b: 2, c: 0, p: 1, t1: 0 }],
    [{ forma: 'divide', a: 2, b: 2, c: 1, p: 4, t1: 0 }],
    [{ forma: 'divide', a: 2, b: 2, c: 1, p: 1, t1: 10 }],
    [{ forma: 'divide', a: 2.5, b: 2, c: 1, p: 1, t1: 0 }],
    [{ forma: 'divide', a: '2', b: 2, c: 1, p: 1, t1: 0 }],
    [{ forma: 'resta', a: 2, c: 1, p: 1, t1: 1 }],
    [{ forma: 'resta', a: 4, c: 1, p: 0, t1: 1 }],
    [{ forma: 'resta', a: 1, c: 1, p: 0, t1: 1, b: 2 }],
    [{ forma: 'fibonacci', c: 0, t1: 0 }],
    [{ forma: 'fibonacci', c: 10, t1: 1 }],
    [JSON.parse('{"forma":"fibonacci","c":1,"t1":1,"__proto__":{"a":1}}')],
  ])('rechaza %p', (r) => {
    expect(() => comprobarRecurrencia(r)).toThrow(ErrorRecurrencia);
  });

  it.each([
    [mezcla, 0],
    [mezcla, 6],
    [mezcla, 2 ** 21],
    [{ forma: 'divide', a: 1, b: 3, c: 1, p: 0, t1: 1 }, 12],
    [hanoi, 0],
    [hanoi, 65],
    [fibonacci, -1],
    [fibonacci, 91],
    [hanoi, 2.5],
    [hanoi, '3'],
    [hanoi, Number.NaN],
  ])('rechaza n fuera del dominio: %o con %p', (r, n) => {
    expect(() => valor(r, n)).toThrow(ErrorRecurrencia);
    expect(() => formaCerrada(r, n)).toThrow(ErrorRecurrencia);
  });
});
