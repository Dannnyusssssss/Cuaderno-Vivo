// Motores de ordenación del Hito 6 (barras y cubetas). Las cifras de referencia
// (pasos y arreglo final de cada ejemplo) salen de ejecutar los generadores del
// HTML «Ordenamientos a lápiz y papel» con los mismos ejemplos; además se
// comparó paso a paso (arreglo, línea, comparados, movidos, fijos, marcadores,
// variables, pivote, tramo, salto, hueco y cubetas) sin ninguna diferencia.

import { describe, expect, it } from 'vitest';
import {
  ALGORITMOS_CUBETAS,
  EJEMPLOS_CUBETAS,
  ErrorCubetas,
  LINEAS_CUBETAS,
  MAX_PASOS_CUBETAS,
  NUM_CUBETAS,
  pasosCubetas,
  TOPES_CUBETAS,
  type AlgoritmoCubetas,
} from '../src/engines/cubetas.ts';
import {
  ALGORITMOS_BARRAS,
  EJEMPLOS_BARRAS,
  ErrorOrdenacion,
  LINEAS_BARRAS,
  MAX_PASOS_BARRAS,
  pasosBarras,
  type AlgoritmoBarras,
} from '../src/engines/ordenacion.ts';

/** [algoritmo, ejemplo, pasos, final] del HTML original. */
const REFERENCIAS_BARRAS: readonly [AlgoritmoBarras, string, number, number[]][] = [
  ['intercambio', 'Ejemplo de clase', 46, [1, 2, 3, 5, 8, 9]],
  ['intercambio', 'Inverso', 67, [1, 2, 3, 4, 5, 6]],
  ['intercambio', 'Ya ordenado', 16, [1, 2, 3, 4, 5]],
  ['burbuja', 'Ejemplo de clase', 61, [1, 2, 3, 5, 8, 9]],
  ['burbuja', 'Casi ordenado (mira la bandera)', 19, [1, 2, 3, 4, 5]],
  ['burbuja', 'Inverso (peor caso)', 89, [1, 2, 3, 4, 5, 6]],
  ['quicksort', 'Ejemplo de clase', 102, [3, 9, 10, 27, 38, 43, 82]],
  ['quicksort', 'Ejemplo corto', 90, [1, 2, 3, 5, 8, 9]],
  ['quicksort', 'Repetidos', 71, [1, 4, 4, 4, 7, 7]],
  ['shellsort', 'Ejemplo de clase', 114, [4, 8, 12, 17, 23, 26, 31, 45]],
  ['shellsort', 'Desordenado', 111, [1, 3, 4, 5, 6, 7, 8, 9]],
  ['shellsort', 'Inverso', 126, [1, 2, 3, 4, 5, 6, 7, 8]],
];

const REFERENCIAS_CUBETAS: readonly [AlgoritmoCubetas, string, number, number[]][] = [
  ['distribucion', 'Ejemplo de clase', 55, [0, 1, 2, 3, 3, 5, 7, 8, 9, 9]],
  ['distribucion', 'Repetidos', 40, [1, 2, 2, 3, 3, 4, 8]],
  ['distribucion', 'Pocos valores', 38, [0, 0, 0, 1, 1, 2, 2]],
  ['radix', 'Ejemplo de clase', 122, [2, 24, 45, 66, 75, 90, 170, 802]],
  ['radix', 'Tres dígitos', 109, [329, 355, 436, 457, 657, 720, 839]],
  ['radix', 'Un solo dígito', 38, [1, 2, 3, 5, 8, 9]],
];

const ordenado = (a: readonly number[]) => [...a].sort((p, q) => p - q);
const SIN_HTML = /<[a-z/]|&[a-z]+;/i;

describe('barras: mismos pasos y mismo final que el HTML con sus ejemplos', () => {
  it('cada algoritmo trae sus tres ejemplos', () => {
    for (const alg of ALGORITMOS_BARRAS) expect(EJEMPLOS_BARRAS[alg]).toHaveLength(3);
    expect(REFERENCIAS_BARRAS).toHaveLength(12);
  });

  it.each(REFERENCIAS_BARRAS)('%s · %s: %i pasos', (alg, ejemplo, total, final) => {
    const valores = EJEMPLOS_BARRAS[alg].find((e) => e.nombre === ejemplo)?.valores;
    expect(valores).toBeDefined();
    const pasos = pasosBarras(alg, valores);
    expect(pasos).toHaveLength(total);
    expect(pasos.at(-1)?.arreglo).toEqual(final);
    expect(pasos.at(-1)?.linea).toBe('end');
  });
});

describe('barras: invariantes en todos los pasos', () => {
  const casos: number[][] = [
    [5, 3, 8, 1, 9, 2],
    [1],
    [2, 1],
    [7, 7, 7],
    [0, 0, 0, 0],
    [99, 0, 99, 0, 50, 1, 98, 2, 97, 3],
    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
  ];
  for (const alg of ALGORITMOS_BARRAS) {
    it.each(casos)(`${alg} con %j`, (...valores) => {
      const pasos = pasosBarras(alg, valores);
      const n = valores.length;
      expect(pasos.length).toBeLessThanOrEqual(MAX_PASOS_BARRAS);
      expect(pasos.at(-1)?.arreglo).toEqual(ordenado(valores));
      expect(pasos.at(-1)?.fijos).toEqual(Array.from({ length: n }, (_, k) => k));
      const lineas: readonly string[] = LINEAS_BARRAS[alg];
      for (const p of pasos) {
        expect(lineas).toContain(p.linea);
        expect(p.arreglo).toHaveLength(n);
        expect(p.mensaje.length).toBeGreaterThan(0);
        expect(p.mensaje).not.toMatch(SIN_HTML);
        for (const pos of [...p.compara, ...p.mueve, ...p.fijos]) {
          expect(pos).toBeGreaterThanOrEqual(0);
          expect(pos).toBeLessThan(n);
        }
        // Los dedos i y j de quicksort pueden pasarse un lugar (j = −1, i = n), como en el HTML.
        for (const pos of Object.values(p.marcas)) {
          expect(pos).toBeGreaterThanOrEqual(-1);
          expect(pos).toBeLessThanOrEqual(n);
        }
        if (p.tramo) expect(p.tramo[0]).toBeLessThanOrEqual(p.tramo[1]);
        if (p.pivote !== null) expect(p.variables['pivote']).toBeDefined();
      }
      // Fuera del intercambio en tres pasos, el arreglo es siempre una permutación de la entrada.
      for (const p of pasos.filter((q) => q.linea !== 's2' && q.linea !== 'shift')) {
        if (p.hueco === null) expect(ordenado(p.arreglo)).toEqual(ordenado(valores));
      }
    });
  }

  it('intercambio: n(n − 1)/2 comparaciones sin importar el arreglo', () => {
    for (const v of [
      [1, 2, 3, 4, 5, 6],
      [6, 5, 4, 3, 2, 1],
    ]) {
      expect(pasosBarras('intercambio', v).filter((p) => p.linea === 'cmp')).toHaveLength(15);
    }
  });

  it('burbuja: la bandera corta en cuanto una pasada no intercambia', () => {
    const pasos = pasosBarras('burbuja', [1, 2, 3, 4, 5]);
    expect(pasos.filter((p) => p.linea === 'reset')).toHaveLength(1);
    expect(pasos.at(-2)?.mensaje).toContain('no hizo ningún intercambio');
  });

  it('quicksort: guarda el valor del pivote y sigue su posición tras cada intercambio', () => {
    for (const p of pasosBarras('quicksort', [38, 27, 43, 3, 9, 82, 10])) {
      if (p.pivote !== null && p.linea !== 's2') {
        expect(p.arreglo[p.pivote]).toBe(p.variables['pivote']);
      }
    }
  });

  it('shellsort: saltos n/2, n/4… hasta 1; el hueco es la posición de temp', () => {
    const pasos = pasosBarras('shellsort', [23, 12, 45, 8, 31, 17, 4, 26]);
    expect(pasos.filter((p) => p.linea === 'fors').map((p) => p.salto)).toEqual([4, 2, 1]);
    expect(pasos.find((p) => p.linea === 'temp')?.hueco).toBe(4);
    expect(pasos.every((p) => !p.mensaje.includes('color'))).toBe(true);
  });
});

describe('barras: entradas que el motor no admite', () => {
  it.each([
    ['no es una lista', '5 3 8'],
    ['lista vacía', []],
    ['11 números', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
    ['un 100', [5, 100]],
    ['un negativo', [5, -1]],
    ['un decimal', [5, 1.5]],
    ['NaN', [Number.NaN]],
    ['infinito', [Infinity]],
    ['un texto dentro', [5, '3']],
    ['null', null],
  ])('lanza ErrorOrdenacion con %s', (_n, entrada) => {
    expect(() => pasosBarras('quicksort', entrada)).toThrow(ErrorOrdenacion);
  });

  it('un algoritmo desconocido', () => {
    expect(() => pasosBarras('seleccion' as AlgoritmoBarras, [1])).toThrow(ErrorOrdenacion);
  });

  it('no modifica la lista que recibe', () => {
    const valores = [5, 3, 8];
    pasosBarras('burbuja', valores);
    expect(valores).toEqual([5, 3, 8]);
  });
});

describe('cubetas: mismos pasos y mismo final que el HTML con sus ejemplos', () => {
  it.each(REFERENCIAS_CUBETAS)('%s · %s: %i pasos', (alg, ejemplo, total, final) => {
    const valores = EJEMPLOS_CUBETAS[alg].find((e) => e.nombre === ejemplo)?.valores;
    expect(valores).toBeDefined();
    const pasos = pasosCubetas(alg, valores);
    expect(pasos).toHaveLength(total);
    expect(pasos.at(-1)?.arreglo).toEqual(final);
  });
});

describe('cubetas: invariantes', () => {
  const casos: Record<AlgoritmoCubetas, number[][]> = {
    distribucion: [[7, 3, 9, 0, 5, 3, 8, 1, 9, 2], [0], [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]],
    radix: [
      [170, 45, 75, 90, 802, 24, 2, 66],
      [0],
      [0, 0, 0],
      [999, 0, 500, 1, 10, 100, 99, 909, 90, 9],
    ],
  };
  for (const alg of ALGORITMOS_CUBETAS) {
    it.each(casos[alg])(`${alg} con %j`, (...valores) => {
      const pasos = pasosCubetas(alg, valores);
      expect(pasos.length).toBeLessThanOrEqual(MAX_PASOS_CUBETAS);
      expect(pasos.at(-1)?.arreglo).toEqual(ordenado(valores));
      const lineas: readonly string[] = LINEAS_CUBETAS[alg];
      for (const p of pasos) {
        expect(lineas).toContain(p.linea);
        expect(p.cubetas).toHaveLength(NUM_CUBETAS);
        expect(p.mensaje).not.toMatch(SIN_HTML);
        if (p.cubeta !== null) expect(p.cubeta).toBeLessThan(NUM_CUBETAS);
      }
      // Al terminar de repartir, cada valor está en una sola cubeta (radix con todo
      // en 0 no reparte: no hace ninguna pasada).
      const lleno = pasos.filter((p) => p.linea === 'enc').at(valores.length - 1);
      if (alg === 'distribucion' || Math.max(...valores) > 0) {
        expect(lleno?.cubetas.flat().sort((p, q) => p - q)).toEqual(ordenado(valores));
      }
    });
  }

  it('radix: una pasada por cifra del mayor y colas estables (frente = el primero que entró)', () => {
    const pasos = pasosCubetas('radix', [170, 45, 75, 90, 802, 24, 2, 66]);
    expect(pasos.filter((p) => p.linea === 'exp')).toHaveLength(4); // 3 pasadas + la que termina
    const repartido = pasos.filter((p) => p.linea === 'enc')[7];
    expect(repartido?.cubetas[0]).toEqual([170, 90]);
    expect(repartido?.cubetas[2]).toEqual([802, 2]);
    expect(repartido?.cubetas[5]).toEqual([45, 75]);
  });

  it('radix con todo en 0: ninguna pasada, y el mensaje lo dice', () => {
    const pasos = pasosCubetas('radix', [0, 0, 0]);
    expect(pasos.filter((p) => p.linea === 'd')).toHaveLength(0);
    expect(pasos.find((p) => p.linea === 'mayor')?.mensaje).toContain('ninguna pasada');
  });
});

describe('cubetas: entradas que el motor no admite', () => {
  it.each([
    ['distribucion', [3, 10]],
    ['distribucion', Array.from({ length: 13 }, () => 1)],
    ['radix', [1000]],
    ['radix', [-1]],
    ['radix', Array.from({ length: 11 }, () => 1)],
    ['radix', 'texto'],
    ['radix', []],
  ] as const)('%s con %j lanza ErrorCubetas', (alg, entrada) => {
    expect(() => pasosCubetas(alg, entrada)).toThrow(ErrorCubetas);
  });

  it('los topes son los del HTML', () => {
    expect(TOPES_CUBETAS.distribucion.max).toBe(9);
    expect(TOPES_CUBETAS.radix.max).toBe(999);
  });
});

describe('cada paso es dueño de sus datos (nada compartido entre pasos)', () => {
  it('barras: mutar un paso no cambia los demás', () => {
    const pasos = pasosBarras('quicksort', [38, 27, 43, 3, 9, 82, 10]);
    const antes = JSON.stringify(pasos);
    for (let k = 1; k < pasos.length; k++) {
      const [a, b] = [pasos[k - 1], pasos[k]];
      expect(a?.arreglo).not.toBe(b?.arreglo);
      expect(a?.fijos).not.toBe(b?.fijos);
      expect(a?.marcas).not.toBe(b?.marcas);
      expect(a?.variables).not.toBe(b?.variables);
    }
    const primero = pasos[0] as unknown as { arreglo: number[]; marcas: Record<string, number> };
    primero.arreglo.reverse();
    primero.marcas['x'] = 99;
    expect(JSON.stringify(pasos.slice(1))).toBe(
      JSON.stringify((JSON.parse(antes) as unknown[]).slice(1)),
    );
  });

  it('cubetas: mutar un paso no cambia los demás', () => {
    const pasos = pasosCubetas('radix', [170, 45, 75, 90, 802, 24, 2, 66]);
    const antes = JSON.stringify(pasos.slice(1));
    const primero = pasos[0] as unknown as { arreglo: number[]; cubetas: number[][] };
    primero.arreglo.push(1);
    primero.cubetas[0]?.push(1);
    expect(JSON.stringify(pasos.slice(1))).toBe(antes);
  });
});

describe('entradas raras que el motor no debe aceptar en silencio', () => {
  it('un arreglo disperso (con huecos) se rechaza', () => {
    const disperso: number[] = [];
    disperso[1] = 5;
    expect(() => pasosBarras('burbuja', disperso)).toThrow(ErrorOrdenacion);
    expect(() => pasosCubetas('distribucion', disperso)).toThrow(ErrorCubetas);
  });

  it('un objeto con forma de lista no es una lista', () => {
    expect(() => pasosBarras('burbuja', { length: 2, 0: 1, 1: 2 })).toThrow(ErrorOrdenacion);
  });

  it('-0 se trata como 0', () => {
    expect(pasosBarras('intercambio', [-0, 3])[0]?.arreglo).toEqual([0, 3]);
    expect(Object.is(pasosBarras('intercambio', [-0, 3])[0]?.arreglo[0], 0)).toBe(true);
  });
});

describe('mensajes ajustados al caso', () => {
  it('burbuja con un solo número no dice que se completaron 0 pasadas', () => {
    const pasos = pasosBarras('burbuja', [4]);
    expect(pasos.at(-2)?.mensaje).toBe(
      'Con un solo número no hay pares que comparar: ya está ordenado.',
    );
  });

  it('shellsort no promete «casi no hubo movimientos» (falso con el inverso)', () => {
    expect(pasosBarras('shellsort', [8, 7, 6, 5, 4, 3, 2, 1]).at(-1)?.mensaje).not.toContain(
      'casi no hubo',
    );
  });
});

describe('mensaje final de burbuja', () => {
  // La bandera solo ahorra pasadas si los menores ya están cerca del inicio:
  // con 2 3 4 5 1 el 1 avanza un lugar por pasada y se hacen las n − 1.
  const final = (e: number[]): string => pasosBarras('burbuja', e).at(-1)?.mensaje ?? '';

  it('dice cuántas pasadas ahorró la bandera cuando corta antes', () => {
    expect(final([1, 2, 3, 4, 5])).toBe('¡Ordenado en 1 pasada de 4! La bandera ahorró 3 pasadas.');
    expect(final([2, 1, 3, 4, 5])).toBe(
      '¡Ordenado en 2 pasadas de 4! La bandera ahorró 2 pasadas.',
    );
  });

  it('no promete ahorro cuando hace todas las pasadas', () => {
    for (const e of [
      [2, 3, 4, 5, 1],
      [5, 4, 3, 2, 1],
    ]) {
      expect(final(e)).toBe(
        '¡Ordenado! Hizo las 4 pasadas: con estos datos, la bandera no ahorró ninguna.',
      );
    }
    // La última pasada posible no cambia nada: cambio queda en false, pero no ahorró ninguna.
    expect(final([1, 3, 2])).toBe(
      '¡Ordenado! Hizo las 2 pasadas: con estos datos, la bandera no ahorró ninguna.',
    );
    expect(final([2, 1])).toContain('su única pasada');
    expect(final([1, 2])).toContain('su única pasada');
    expect(final([7])).toContain('ninguna pasada');
    for (const e of [[2, 3, 4, 5, 1], [1, 2], [7]]) expect(final(e)).not.toMatch(/pocas pasadas/);
  });
});

describe('mensaje final de intercambio', () => {
  it('la fórmula n(n − 1)/2 no se parte en dos renglones', () => {
    const m = pasosBarras('intercambio', [3, 1, 2]).at(-1)?.mensaje ?? '';
    expect(m).toContain('n(n − 1)/2');
    expect(m).not.toContain('n(n − 1)/2');
  });
});
