// Motores de verificación de la 3.1 (mochila 0/1 y n reinas) contra la fuerza
// bruta, y las cifras que escriben los programas de cpp/ (sus casos) contra los
// motores: si uno cambia, este test falla sin tener que compilar.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  TOPES_CAMBIO,
  cuentasDeCambio,
  tablaDeCambio,
  vorazDeCambio,
} from '../src/engines/cambio-monedas.ts';
import { ErrorMochila, TOPES_MOCHILA, resolverMochila } from '../src/engines/mochila.ts';
import { ErrorReinas, TOPES_REINAS, contarReinas, esSegura } from '../src/engines/reinas.ts';
import { CATALOGO_RECURRENCIAS, valor } from '../src/engines/recurrencias.ts';

/** Generador con semilla fija: los mismos datos en cada corrida. */
function semilla(s: number) {
  return (min: number, max: number) => {
    s = (Math.imul(s, 1_103_515_245) + 12_345) >>> 0;
    return min + ((s >>> 8) % (max - min + 1));
  };
}
const suma = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

/** El mayor valor probando los 2ⁿ subconjuntos. */
function mejorSubconjunto(pesos: readonly number[], valores: readonly number[], w: number): number {
  let mejor = 0;
  for (let m = 0; m < 2 ** pesos.length; m++) {
    const dentro = (_: number, i: number) => Math.floor(m / 2 ** i) % 2 === 1;
    if (suma(pesos.filter(dentro)) <= w) mejor = Math.max(mejor, suma(valores.filter(dentro)));
  }
  return mejor;
}

const HOSTILES = [-1, 1.5, Number.NaN, Infinity, '3', null, undefined, {}, [3], true];

describe('resolverMochila', () => {
  it('cada celda, contra todos los subconjuntos (200 mochilas con semilla)', () => {
    const azar = semilla(31);
    for (let caso = 0; caso < 200; caso++) {
      const n = azar(1, 6);
      const pesos = Array.from({ length: n }, () => azar(1, 9));
      const valores = Array.from({ length: n }, () => azar(0, 12));
      const capacidad = azar(0, 20);
      const r = resolverMochila(pesos, valores, capacidad);
      expect(r.tabla).toHaveLength(n + 1);
      r.tabla.forEach((fila, i) => {
        expect(fila).toHaveLength(capacidad + 1);
        fila.forEach((v, w) => {
          expect(v).toBe(mejorSubconjunto(pesos.slice(0, i), valores.slice(0, i), w));
        });
      });
      // Los elegidos son distintos, caben y suman justo lo que dice.
      expect(new Set(r.elegidos).size).toBe(r.elegidos.length);
      expect(suma(r.elegidos.map((i) => pesos[i - 1] ?? Number.NaN))).toBe(r.peso);
      expect(suma(r.elegidos.map((i) => valores[i - 1] ?? Number.NaN))).toBe(r.valor);
      expect(r.peso).toBeLessThanOrEqual(capacidad);
    }
  });

  it('un objeto entra una sola vez aunque sobre lugar', () => {
    expect(resolverMochila([2], [5], 4)).toMatchObject({ valor: 5, peso: 2, elegidos: [1] });
  });

  it.each(HOSTILES)('rechaza %s como capacidad, peso, valor o lista', (x) => {
    expect(() => resolverMochila([1], [1], x)).toThrow(ErrorMochila);
    expect(() => resolverMochila([x], [1], 5)).toThrow(ErrorMochila);
    expect(() => resolverMochila([1], [x], 5)).toThrow(ErrorMochila);
    if (!Array.isArray(x)) expect(() => resolverMochila(x, [1], 5)).toThrow(ErrorMochila);
  });

  it('los topes son exactos', () => {
    const { objetos, capacidad, peso, valor: mayor } = TOPES_MOCHILA;
    const lista = (n: number, x: number) => Array.from({ length: n }, () => x);
    const lleno = resolverMochila(lista(objetos, peso), lista(objetos, mayor), capacidad);
    expect(lleno).toMatchObject({ valor: mayor, elegidos: [1] });
    expect(resolverMochila([1], [0], 0)).toMatchObject({ valor: 0, elegidos: [] });
    for (const [p, v, w] of [
      [[], [], 5],
      [[0], [1], 5],
      [[peso + 1], [1], 5],
      [[1], [mayor + 1], 5],
      [[1], [1], capacidad + 1],
      [[1, 2], [1], 5],
      [lista(objetos + 1, 1), lista(objetos + 1, 1), 5],
    ] as const) {
      expect(() => resolverMochila(p, v, w)).toThrow(ErrorMochila);
    }
  });
});

describe('contarReinas', () => {
  /** ¿Se atacan dos reinas del tablero? */
  const valido = (t: readonly number[]) =>
    t.every((a, i) =>
      t.every((b, j) => i === j || (a !== b && Math.abs(a - b) !== Math.abs(i - j))),
    );

  it.each([1, 2, 3, 4, 5, 6])('n = %i: las soluciones de probar los nⁿ tableros', (n) => {
    const tableros = Array.from({ length: n ** n }, (_, x) =>
      Array.from({ length: n }, (_v, i) => Math.floor(x / n ** (n - 1 - i)) % n),
    );
    const buenos = tableros.filter(valido);
    const r = contarReinas(n);
    expect(r.soluciones).toBe(buenos.length);
    // Se prueba de la columna 0 a la última: la primera es la menor en orden.
    expect(r.primera).toEqual(buenos[0] ?? null);
    // Una llamada por cada comienzo de tablero sin ataques, contando el vacío.
    const comienzos = new Set(
      tableros.flatMap((t) =>
        t
          .map((_, i) => t.slice(0, i + 1))
          .filter(valido)
          .map((x) => x.join()),
      ),
    );
    expect(r.llamadas).toBe(comienzos.size + 1);
  });

  it('los valores conocidos hasta 8', () => {
    const todas = [1, 2, 3, 4, 5, 6, 7, 8].map(contarReinas);
    expect(todas.map((r) => r.soluciones)).toEqual([1, 0, 0, 2, 10, 4, 40, 92]);
    expect(todas.map((r) => r.llamadas)).toEqual([2, 3, 6, 17, 54, 153, 552, 2057]);
  });

  it('esSegura mira la columna y las dos diagonales', () => {
    expect([0, 1, 2, 3].map((c) => esSegura([1], c))).toEqual([false, false, false, true]);
    expect(esSegura([], 0)).toBe(true);
  });

  it.each([...HOSTILES, 0, TOPES_REINAS.max + 1])('rechaza n = %s', (n) => {
    expect(() => contarReinas(n)).toThrow(ErrorReinas);
  });
});

describe('los casos de cpp/ dicen lo que dan los motores', () => {
  const salida = (ejercicio: string) =>
    ['1', '2', '3']
      .map((id) =>
        readFileSync(
          `cpp/estructura-de-datos/3-1-metodologias/${ejercicio}/casos/${id}.salida.txt`,
          'utf8',
        ),
      )
      .join('\n');

  it('cambio-monedas: monedas y llamadas de cada método', () => {
    const A = [1, 3, 4];
    const B = [1, 2, 5];
    const C = [1, 5, 10, 25];
    // Lo que pide cada caso: método, conjunto y monto; monedas y llamadas de la salida.
    const PEDIDOS: [string, number[], number, number, number?][] = [
      ['exhaustiva', A, 0, 0, 1],
      ['exhaustiva', A, 6, 2, 24],
      ['exhaustiva', A, 10, 3, 168],
      ['voraz', A, 6, 3],
      ['voraz', C, 41, 4],
      ['memoizacion', A, 6, 2, 14],
      ['dinamica', A, 6, 2],
      ['vuelta atras', A, 6, 2, 8],
      ['exhaustiva', B, 6, 2, 36],
      ['exhaustiva', C, 10, 1, 34],
      ['voraz', A, 0, 0],
      ['memoizacion', B, 0, 0, 1],
      ['dinamica', A, 1, 1],
      ['vuelta atras', B, 0, 0, 1],
      ['vuelta atras', C, 5, 1, 3],
      ['voraz', A, 99, 25],
      ['memoizacion', A, 99, 25, 293],
      ['dinamica', B, 99, 21],
      ['vuelta atras', A, 99, 25, 2927],
      ['vuelta atras', C, 94, 9, 388],
      ['dinamica', C, 94, 9],
    ];
    const lineas = [
      ...salida('cambio-monedas').matchAll(
        /(exhaustiva|voraz|memoizacion|dinamica|vuelta atras)\((\d+)\): (\d+) monedas?(?:, (\d+) llamadas?)?\./gu,
      ),
    ].map(([, metodo, ...cifras]) => [
      metodo,
      ...cifras.map((x: string | undefined) => (x === undefined ? undefined : Number(x))),
    ]);
    expect(lineas).toEqual(PEDIDOS.map(([metodo, , m, total, n]) => [metodo, m, total, n]));
    for (const [metodo, conjunto, m, total, llamadas] of PEDIDOS) {
      const voraz = metodo === 'voraz';
      const minimo = tablaDeCambio(conjunto, m).at(-1);
      expect(voraz ? vorazDeCambio(conjunto, m).length : minimo).toBe(total);
      // El motor cuenta llamadas hasta 30: las de 94 y 99 quedan fijas arriba.
      if (llamadas === undefined || m > TOPES_CAMBIO.montoConteo) continue;
      const cuentas = cuentasDeCambio(conjunto, m);
      const cuenta =
        metodo === 'exhaustiva' ? 'todas' : metodo === 'memoizacion' ? 'tabla' : 'poda';
      expect(cuentas[cuenta], `${metodo}(${String(m)})`).toBe(llamadas);
    }
  });

  it('orden-mezcla: ordena, y con 8 números la mezcla mueve T(8) de la recurrencia', () => {
    const texto = salida('orden-mezcla');
    const pares = [...texto.matchAll(/Antes: +(.+)\nDespues: +(.+)\n.*: (\d+)\.\n/gu)];
    expect(pares).toHaveLength(6);
    const numeros = (t: string | undefined) => (t ?? '').split(' ').map(Number);
    for (const [, antes, despues] of pares) {
      expect(numeros(despues)).toEqual(numeros(antes).sort((a, b) => a - b));
    }
    expect(pares.map((p) => Number(p[3]))).toEqual([24, 0, 2, 12, 88, 20]);
    expect(Number(pares[0]?.[3])).toBe(Number(valor(CATALOGO_RECURRENCIAS.mezcla, 8)));
  });

  it('mochila: el ejemplo, con su tabla entera', () => {
    const r = resolverMochila([3, 4, 2, 5], [4, 5, 3, 5], 7);
    expect(r).toMatchObject({ valor: 9, peso: 7, elegidos: [1, 2] });
    const filas = r.tabla.map((f) => f.map((v) => String(v).padStart(4)).join(''));
    expect(salida('mochila')).toContain(
      `${filas.join('\n')}\nValor maximo: 9, con peso 7.\nObjetos: 1 2.`,
    );
  });

  it('mochila: valor, peso y objetos de los tres casos', () => {
    const PEDIDOS: [number[], number[], number][] = [
      [[3, 4, 2, 5], [4, 5, 3, 5], 7],
      [[1], [10], 0],
      [[4, 5, 1], [9, 9, 0], 3],
      [[2], [5], 4],
      [[10, 20, 30, 5, 5, 1, 50, 15, 7, 8], [60, 99, 99, 30, 30, 0, 99, 70, 35, 41], 50],
      [[2], [7], 10],
    ];
    const finales = [...salida('mochila').matchAll(/Valor maximo: .+\nObjetos: .+\./gu)];
    expect(finales.map(([x]) => x)).toEqual(
      PEDIDOS.map((p) => {
        const r = resolverMochila(...p);
        const objetos = r.elegidos.length === 0 ? 'ninguno' : r.elegidos.join(' ');
        return `Valor maximo: ${String(r.valor)}, con peso ${String(r.peso)}.\nObjetos: ${objetos}.`;
      }),
    );
  });

  it('reinas: soluciones, llamadas y primer tablero de cada n', () => {
    const texto = salida('reinas');
    const vistos = [...texto.matchAll(/Con n = (\d+): (\d+) solucion(?:es)?, (\d+) llamadas\./gu)];
    expect(vistos.map((v) => Number(v[1]))).toEqual([4, 5, 1, 2, 3, 6, 8]);
    for (const [linea, n, soluciones, llamadas] of vistos) {
      const r = contarReinas(Number(n));
      expect([r.soluciones, r.llamadas]).toEqual([Number(soluciones), Number(llamadas)]);
      if (r.primera === null) continue;
      const tablero = r.primera.map((c) =>
        r.primera?.map((_, x) => (x === c ? ' R' : ' .')).join(''),
      );
      expect(texto).toContain(`${linea}\nLa primera:\n${tablero.join('\n')}\n`);
    }
  });
});
