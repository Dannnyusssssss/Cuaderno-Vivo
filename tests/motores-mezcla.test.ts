// Motor de la ordenación externa por mezcla (Hito 6 C0). No hay HTML de origen
// para la 2.2: la referencia son dos implementaciones independientes escritas
// aquí con arreglos (reparto por posición o por bajadas y mezcla con sort), más
// cifras calculadas a mano para los ejemplos. Se comparan F tras cada pasada y el
// número de pasadas en todas las listas chicas y en listas pseudoaleatorias.

import { describe, expect, it } from 'vitest';
import {
  ALGORITMOS_MEZCLA,
  CINTAS,
  EJEMPLOS_MEZCLA,
  ErrorMezcla,
  LINEAS_MEZCLA,
  MAX_PASOS_MEZCLA,
  TOPES_MEZCLA,
  pasosMezcla,
  tramosDe,
  tramosNaturales,
  pasadasDirecta,
  type AlgoritmoMezcla,
  type EstadoCinta,
  type PasoMezcla,
} from '../src/engines/mezcla.ts';

const num = (a: number, b: number): number => a - b;
const SIN_HTML = /<[a-z/]|&[a-z]+;/i;
const plano = (c: EstadoCinta): (number | null)[] => c.tramos.flat();

/** Bajadas: un tramo nuevo empieza donde el valor baja (escrita aparte del motor). */
function corridas(v: readonly number[]): number[][] {
  const out: number[][] = [];
  let inicio = 0;
  for (let i = 1; i <= v.length; i++) {
    // Dentro del for, v[i] y v[i - 1] existen: el ?? solo calma al tipo.
    if (i === v.length || (v[i] ?? 0) < (v[i - 1] ?? 0)) {
      out.push(v.slice(inicio, i));
      inicio = i;
    }
  }
  return out;
}

/** F después de cada pasada de la mezcla directa. */
function referenciaDirecta(v: readonly number[]): number[][] {
  let f = [...v];
  const out: number[][] = [];
  for (let t = 1; t < f.length; t *= 2) {
    const f1: number[] = [];
    const f2: number[] = [];
    f.forEach((x, i) => (Math.floor(i / t) % 2 === 0 ? f1 : f2).push(x));
    const g: number[] = [];
    for (let k = 0; k * t < f1.length; k++) {
      g.push(...[...f1.slice(k * t, k * t + t), ...f2.slice(k * t, k * t + t)].sort(num));
    }
    f = g;
    out.push([...f]);
  }
  return out;
}

/** F después de cada pasada de la mezcla natural, y cuántos tramos escribió cada una. */
function referenciaNatural(v: readonly number[]): { fs: number[][]; escritos: number[] } {
  let f = [...v];
  const fs: number[][] = [];
  const escritos: number[] = [];
  let l: number;
  do {
    const f1: number[] = [];
    const f2: number[] = [];
    corridas(f).forEach((c, k) => (k % 2 === 0 ? f1 : f2).push(...c));
    const c1 = corridas(f1);
    const c2 = corridas(f2);
    l = Math.max(c1.length, c2.length);
    f = [];
    for (let k = 0; k < l; k++) f.push(...[...(c1[k] ?? []), ...(c2[k] ?? [])].sort(num));
    fs.push([...f]);
    escritos.push(l);
  } while (l > 1);
  return { fs, escritos };
}

/** F al cerrar cada pasada según el motor. */
function finDePasada(alg: AlgoritmoMezcla, pasos: readonly PasoMezcla[]): (number | null)[][] {
  const cierre = alg === 'directa' ? 'dup' : 'cuenta';
  return pasos.filter((p) => p.linea === cierre).map((p) => plano(p.cintas.F));
}

/** Todas las listas de largo 1..largo con valores 0..max. */
function todas(largo: number, max: number): number[][] {
  const out: number[][] = [];
  let capa: number[][] = [[]];
  for (let n = 1; n <= largo; n++) {
    capa = capa.flatMap((l) => Array.from({ length: max + 1 }, (_, v) => [...l, v]));
    out.push(...capa);
  }
  return out;
}

/**
 * Listas pseudoaleatorias reproducibles: mulberry32 con semilla fija, en enteros
 * de 32 bits con Math.imul (multiplicar en coma flotante perdía precisión y casi
 * todas las listas salían de un solo número).
 */
function aleatorias(cuantas: number): number[][] {
  let s = 20261210;
  const sig = (m: number): number => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * m);
  };
  return Array.from({ length: cuantas }, () =>
    Array.from({ length: 1 + sig(TOPES_MEZCLA.maxCantidad) }, () => sig(TOPES_MEZCLA.max + 1)),
  );
}

describe('el generador de listas de prueba cubre los topes', () => {
  it('largos de 1 a 8 y valores de 0 a 99, sin repetirse demasiado', () => {
    const listas = aleatorias(500);
    const largos = new Set(listas.map((l) => l.length));
    expect([...largos].sort(num)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const n of largos) expect(listas.filter((l) => l.length === n).length).toBeGreaterThan(30);
    const valores = new Set(listas.flat());
    expect(valores.size).toBeGreaterThan(90);
    expect(Math.min(...valores)).toBe(0);
    expect(Math.max(...valores)).toBe(99);
    // Las de un solo número solo pueden ser 100 distintas: algunas se repiten.
    expect(new Set(listas.map((l) => l.join(' '))).size).toBeGreaterThan(450);
  });
});

describe('ejemplos: cifras calculadas a mano', () => {
  it('cada algoritmo trae tres ejemplos dentro de los topes', () => {
    for (const alg of ALGORITMOS_MEZCLA) {
      expect(EJEMPLOS_MEZCLA[alg]).toHaveLength(3);
      for (const e of EJEMPLOS_MEZCLA[alg]) expect(() => pasosMezcla(alg, e.valores)).not.toThrow();
    }
  });

  it('directa con 12 5 33 7 19 2 45 8: tramos de 2, de 4 y de 8 (la maqueta A0)', () => {
    const pasos = pasosMezcla('directa', [12, 5, 33, 7, 19, 2, 45, 8]);
    const cierres = pasos.filter((p) => p.linea === 'dup').map((p) => p.cintas.F.tramos);
    expect(cierres).toEqual([
      [
        [5, 12],
        [7, 33],
        [2, 19],
        [8, 45],
      ],
      [
        [5, 7, 12, 33],
        [2, 8, 19, 45],
      ],
      [[2, 5, 7, 8, 12, 19, 33, 45]],
    ]);
    // Pasada 2 al terminar de repartir: F1 = 5 12 | 2 19 y F2 = 7 33 | 8 45.
    const repartido = pasos.filter((p) => p.pasada === 2 && p.linea === 'rep').at(-1);
    expect(repartido?.cintas.F1.tramos).toEqual([
      [5, 12],
      [2, 19],
    ]);
    expect(repartido?.cintas.F2.tramos).toEqual([
      [7, 33],
      [8, 45],
    ]);
    expect(pasos[0]?.pasadas).toBe(3);
  });

  it('natural con 12 5 33 7 19 2 45 8: 5 tramos → 3 → 2 → 1', () => {
    const pasos = pasosMezcla('natural', [12, 5, 33, 7, 19, 2, 45, 8]);
    expect(pasos[0]?.cintas.F.tramos).toEqual([[12], [5, 33], [7, 19], [2, 45], [8]]);
    expect(pasos.filter((p) => p.linea === 'cuenta').map((p) => p.cintas.F.tramos)).toEqual([
      [[5, 12, 33], [2, 7, 19, 45], [8]],
      [[2, 5, 7, 12, 19, 33, 45], [8]],
      [[2, 5, 7, 8, 12, 19, 33, 45]],
    ]);
    expect(pasos[0]?.pasadas).toBe(3);
  });

  it('natural con 5 1 8 6 11 9 12: los tramos se juntan en F1 y en F2 y basta una pasada', () => {
    const pasos = pasosMezcla('natural', [5, 1, 8, 6, 11, 9, 12]);
    expect(pasos[0]?.cintas.F.tramos).toHaveLength(4);
    const repartido = pasos.filter((p) => p.linea === 'rep').at(-1);
    expect(repartido?.cintas.F1.tramos).toEqual([[5, 6, 11]]);
    expect(repartido?.cintas.F2.tramos).toEqual([[1, 8, 9, 12]]);
    const juntan = pasos.filter((p) => p.mensaje.includes('se junta con el anterior'));
    expect(juntan.map((p) => p.cintas.F.lee)).toEqual([3, 5]);
    expect(pasos[0]?.pasadas).toBe(1);
    // La directa, con la misma entrada, hace 3.
    expect(pasosMezcla('directa', [5, 1, 8, 6, 11, 9, 12])[0]?.pasadas).toBe(3);
  });

  it('ya ordenado: la directa hace igual sus pasadas, la natural una', () => {
    const v = [2, 5, 7, 8, 12, 19, 33, 45];
    expect(pasosMezcla('directa', v)[0]?.pasadas).toBe(3);
    const natural = pasosMezcla('natural', v);
    expect(natural[0]?.pasadas).toBe(1);
    expect(natural.filter((p) => p.linea === 'rep').at(-1)?.cintas.F2.tramos).toEqual([]);
  });

  it('inverso de 8: las dos hacen 3', () => {
    const v = [8, 7, 6, 5, 4, 3, 2, 1];
    expect(pasosMezcla('directa', v)[0]?.pasadas).toBe(3);
    expect(pasosMezcla('natural', v)[0]?.pasadas).toBe(3);
  });

  it('siete números: el último tramo es más corto y F2 queda sin pareja', () => {
    const pasos = pasosMezcla('directa', [38, 27, 43, 3, 9, 82, 10]);
    expect(pasos[0]?.pasadas).toBe(3);
    const cierre1 = pasos.find((p) => p.linea === 'dup')?.cintas.F.tramos;
    expect(cierre1).toEqual([[27, 38], [3, 43], [9, 82], [10]]);
    expect(pasos.some((p) => p.mensaje.startsWith('F2 ya no tiene tramos'))).toBe(true);
  });

  it('un solo número: la directa no hace ninguna pasada; la natural, una (lo descubre al mezclar)', () => {
    const directa = pasosMezcla('directa', [7]);
    expect(directa[0]?.pasadas).toBe(0);
    expect(directa.map((p) => p.linea)).toEqual(['head', 't', 'end']);
    expect(directa.at(-1)?.mensaje).not.toMatch(/\d+ pasadas?!/);
    const natural = pasosMezcla('natural', [7]);
    expect(natural[0]?.pasadas).toBe(1);
    expect(natural.at(-1)?.cintas.F.tramos).toEqual([[7]]);
  });
});

describe('contra las referencias: F tras cada pasada y número de pasadas', () => {
  const comparar = (v: number[]): void => {
    const d = pasosMezcla('directa', v);
    const rd = referenciaDirecta(v);
    expect(finDePasada('directa', d), `directa ${v.join(' ')}`).toEqual(rd);
    expect(d[0]?.pasadas).toBe(rd.length);
    expect(d[0]?.pasadas).toBe(v.length === 1 ? 0 : Math.ceil(Math.log2(v.length)));

    const n = pasosMezcla('natural', v);
    const rn = referenciaNatural(v);
    expect(finDePasada('natural', n), `natural ${v.join(' ')}`).toEqual(rn.fs);
    expect(n.filter((p) => p.linea === 'cuenta').map((p) => p.variables['tramos'])).toEqual(
      rn.escritos,
    );
    // La natural nunca hace más pasadas que la directa (salvo con un solo número).
    expect(n[0]?.pasadas).toBeLessThanOrEqual(Math.max(1, rd.length));
    for (const pasos of [d, n])
      expect(pasos.at(-1)?.cintas.F.tramos.flat()).toEqual([...v].sort(num));
  };

  it('todas las listas de 1 a 6 números con valores de 0 a 3 (5460)', () => {
    const listas = todas(6, 3);
    expect(listas).toHaveLength(5460);
    for (const v of listas) comparar(v);
  });

  it('500 listas pseudoaleatorias de hasta 8 números de 0 a 99', () => {
    for (const v of aleatorias(500)) comparar(v);
  });

  it('los ejemplos', () => {
    for (const alg of ALGORITMOS_MEZCLA)
      for (const e of EJEMPLOS_MEZCLA[alg]) comparar([...e.valores]);
  });
});

describe('invariantes en cada paso', () => {
  const casos = [
    ...todas(4, 2),
    ...aleatorias(200),
    [8, 7, 6, 5, 4, 3, 2, 1],
    [5, 1, 8, 6, 11, 9, 12],
  ];

  for (const alg of ALGORITMOS_MEZCLA) {
    it(`${alg}: estado coherente de las tres cintas`, () => {
      for (const v of casos) {
        const pasos = pasosMezcla(alg, v);
        const n = v.length;
        const ordenado = [...v].sort(num);
        expect(pasos.length).toBeLessThanOrEqual(MAX_PASOS_MEZCLA);
        expect(pasos[0]?.linea).toBe('head');
        expect(pasos.at(-1)?.linea).toBe('end');
        const lineas: readonly string[] = LINEAS_MEZCLA[alg];
        let pasadaAntes = 0;
        for (const p of pasos) {
          expect(lineas).toContain(p.linea);
          expect(p.mensaje).not.toMatch(SIN_HTML);
          expect(p.mensaje.length).toBeLessThan(260);
          expect(p.pasadas).toBe(pasos[0]?.pasadas);
          expect(p.pasada).toBeGreaterThanOrEqual(pasadaAntes);
          pasadaAntes = p.pasada;
          // F tiene siempre n celdas; F1 y F2 juntas, 0 (antes de la primera) o n.
          expect(plano(p.cintas.F)).toHaveLength(n);
          const auxiliares = plano(p.cintas.F1).length + plano(p.cintas.F2).length;
          expect([0, n]).toContain(auxiliares);
          for (const c of CINTAS) {
            const cinta = p.cintas[c];
            const celdas = plano(cinta);
            // Las celdas por llenar van siempre al final: se escribe de principio a fin.
            const primeraVacia = celdas.indexOf(null);
            if (primeraVacia >= 0)
              expect(celdas.slice(primeraVacia).every((x) => x === null)).toBe(true);
            // Cada tramo, en lo escrito, está ordenado; ningún tramo vacío.
            for (const t of cinta.tramos) {
              expect(t.length).toBeGreaterThan(0);
              const escritos = t.filter((x): x is number => x !== null);
              expect(escritos).toEqual([...escritos].sort(num));
            }
            expect(cinta.leidas).toBeLessThanOrEqual(celdas.length);
            if (cinta.lee !== null) {
              expect(cinta.lee).toBe(cinta.leidas);
              expect(celdas[cinta.lee]).not.toBeNull();
            }
            if (cinta.escribe !== null) {
              expect(celdas[cinta.escribe]).not.toBeNull();
              expect(
                cinta.escribe === celdas.length - 1 || celdas[cinta.escribe + 1] === null,
              ).toBe(true);
              expect(cinta.abierto).not.toBeNull();
            }
            if (cinta.abierto !== null) expect(cinta.abierto).toBeLessThan(cinta.tramos.length);
          }
          // Se lee de una cinta y se escribe en otra, nunca en la misma.
          for (const c of CINTAS) {
            const cinta = p.cintas[c];
            if (cinta.escribe !== null) expect(cinta.lee).toBeNull();
          }
          if (p.linea === 'rep') {
            expect(p.fase).toBe('repartir');
            expect(p.cintas.F.lee).not.toBeNull();
            expect((p.cintas.F1.escribe ?? p.cintas.F2.escribe) !== null).toBe(true);
          }
          if (['f1', 'f2'].includes(p.linea)) {
            expect(p.cintas.F1.lee).not.toBeNull();
            expect(p.cintas.F2.lee).not.toBeNull();
            const a = plano(p.cintas.F1)[p.cintas.F1.lee ?? -1];
            const b = plano(p.cintas.F2)[p.cintas.F2.lee ?? -1];
            const escrito = plano(p.cintas.F)[p.cintas.F.escribe ?? -1];
            expect(escrito).toBe(p.linea === 'f1' ? a : b);
            expect(typeof a).toBe('number');
            expect(typeof b).toBe('number');
            expect(p.linea === 'f1').toBe((a ?? Number.NaN) <= (b ?? Number.NaN));
          }
        }
        // Cada pasada lee F entera al repartir.
        const P = pasos[0]?.pasadas ?? 0;
        expect(pasos.filter((p) => p.linea === 'rep')).toHaveLength(P * n);
        expect(pasos.at(-1)?.cintas.F.tramos).toEqual(P === 0 && n === 1 ? [v] : [ordenado]);
      }
    });
  }

  it('natural: las cintas se dibujan con los tramos que el programa va a leer', () => {
    for (const v of casos) {
      for (const p of pasosMezcla('natural', v)) {
        for (const c of ['F1', 'F2'] as const) {
          const celdas = plano(p.cintas[c]);
          if (celdas.length === 0 || celdas.includes(null)) continue;
          expect(p.cintas[c].tramos).toEqual(corridas(celdas as number[]));
        }
      }
    }
  });

  it('directa: F1 y F2 en tramos de t (el último puede ser más corto)', () => {
    for (const v of casos) {
      for (const p of pasosMezcla('directa', v)) {
        const t = p.variables['t'];
        if (p.fase !== 'mezclar' || t === undefined || p.linea === 'dup') continue;
        for (const c of ['F1', 'F2'] as const) {
          const largos = p.cintas[c].tramos.map((x) => x.length);
          expect(largos.slice(0, -1).every((l) => l === t)).toBe(true);
          expect(largos.every((l) => l <= t)).toBe(true);
        }
      }
    }
  });

  it('natural: los tramos escritos en F son los que se leerán (la cuenta del do-while no miente)', () => {
    // El tramo k + 1 de F empieza con un valor menor que el último del tramo k de
    // F1 (o de F2), que quedó en el tramo k de F: al releer F nunca se juntan.
    for (const v of todas(6, 3)) {
      for (const p of pasosMezcla('natural', v).filter((x) => x.linea === 'cuenta')) {
        expect(corridas(plano(p.cintas.F) as number[])).toHaveLength(p.variables['tramos'] ?? -1);
        expect(p.cintas.F.tramos).toEqual(corridas(plano(p.cintas.F) as number[]));
      }
    }
  });
});

describe('ayudas de tramos', () => {
  it('tramosDe corta en tramos de t y rechaza t inválidos', () => {
    expect(tramosDe([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(tramosDe([], 3)).toEqual([]);
    for (const t of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => tramosDe([1], t)).toThrow(ErrorMezcla);
    }
  });

  it('tramosNaturales corta donde el valor baja (los iguales siguen el tramo)', () => {
    expect(tramosNaturales([12, 5, 33, 7, 19, 2, 45, 8])).toEqual([
      [12],
      [5, 33],
      [7, 19],
      [2, 45],
      [8],
    ]);
    expect(tramosNaturales([3, 3, 1, 1])).toEqual([
      [3, 3],
      [1, 1],
    ]);
    expect(tramosNaturales([])).toEqual([]);
    for (const v of todas(5, 3)) expect(tramosNaturales(v)).toEqual(corridas(v));
  });
});

describe('entradas que el motor no admite', () => {
  it.each([
    ['vacía', []],
    ['9 números', [1, 2, 3, 4, 5, 6, 7, 8, 9]],
    ['un 100', [5, 100]],
    ['un negativo', [-1, 5]],
    ['un decimal', [1.5, 2]],
    ['NaN', [Number.NaN]],
    ['infinito', [Number.POSITIVE_INFINITY]],
    ['un texto dentro', ['5', 3]],
    ['null dentro', [null]],
    ['texto', '12 5 33'],
    ['null', null],
    ['undefined', undefined],
    ['un número suelto', 5],
    ['un objeto con forma de lista', { length: 2, 0: 1, 1: 2 }],
    ['un objeto con __proto__', JSON.parse('{"__proto__": [1, 2], "length": 2}') as unknown],
    ['una lista enorme', Array.from({ length: 1_000_000 }, () => 1)],
  ] as const)('%s lanza ErrorMezcla', (_n, entrada) => {
    for (const alg of ALGORITMOS_MEZCLA)
      expect(() => pasosMezcla(alg, entrada)).toThrow(ErrorMezcla);
  });

  it('un arreglo disperso (con huecos) se rechaza', () => {
    const disperso: number[] = [];
    disperso[2] = 5;
    expect(() => pasosMezcla('natural', disperso)).toThrow(ErrorMezcla);
  });

  it.each(['mezcla', '__proto__', 'constructor', 'toString', ''])(
    'algoritmo desconocido %j',
    (alg) => {
      expect(() => pasosMezcla(alg as AlgoritmoMezcla, [1, 2])).toThrow(ErrorMezcla);
    },
  );

  it('los topes: de 1 a 8 números de 0 a 99, en el borde', () => {
    expect(TOPES_MEZCLA).toEqual({ min: 0, max: 99, maxCantidad: 8, minCantidad: 1 });
    expect(() => pasosMezcla('directa', [99, 0, 99, 0, 99, 0, 99, 0])).not.toThrow();
    expect(() => pasosMezcla('natural', [0])).not.toThrow();
  });

  it('no modifica la lista que recibe y trata -0 como 0', () => {
    const v = [3, 1, 2];
    pasosMezcla('directa', v);
    pasosMezcla('natural', v);
    expect(v).toEqual([3, 1, 2]);
    const f = pasosMezcla('directa', [-0, 3])[0]?.cintas.F.tramos.flat()[0];
    expect(Object.is(f, 0)).toBe(true);
  });
});

describe('cada paso es dueño de sus datos (nada compartido entre pasos)', () => {
  it('mutar un paso no cambia los demás', () => {
    for (const alg of ALGORITMOS_MEZCLA) {
      const pasos = pasosMezcla(alg, [12, 5, 33, 7, 19, 2, 45, 8]);
      const antes = JSON.stringify(pasos.slice(1));
      const primero = pasos[0] as unknown as {
        cintas: Record<string, { tramos: number[][] }>;
        variables: Record<string, number>;
      };
      primero.cintas['F']?.tramos[0]?.push(99);
      primero.cintas['F']?.tramos.push([1]);
      primero.variables['n'] = 99;
      expect(JSON.stringify(pasos.slice(1))).toBe(antes);
      for (let k = 1; k < pasos.length; k++) {
        const [a, b] = [pasos[k - 1], pasos[k]];
        for (const c of CINTAS) expect(a?.cintas[c].tramos).not.toBe(b?.cintas[c].tramos);
        expect(a?.variables).not.toBe(b?.variables);
      }
    }
  });
});

/** Primera celda de cada tramo de la cinta (para saber qué tramo contiene una celda). */
function tramoQueContiene(c: EstadoCinta, i: number): number {
  let fin = 0;
  for (let k = 0; k < c.tramos.length; k++) {
    fin += c.tramos[k]?.length ?? 0;
    if (i < fin) return k;
  }
  return -1;
}

describe('qué se lee, qué se escribe y qué tramo está abierto en cada paso', () => {
  const casos = [...todas(4, 2), ...aleatorias(300)];
  const FASE: Record<string, string> = {
    head: 'inicio',
    rep: 'repartir',
    par: 'mezclar',
    f1: 'mezclar',
    f2: 'mezclar',
    r1: 'mezclar',
    r2: 'mezclar',
    end: 'fin',
  };

  for (const alg of ALGORITMOS_MEZCLA) {
    it(`${alg}: anuncio del par, restos, tramo abierto y fase de cada línea`, () => {
      for (const v of casos) {
        const pasos = pasosMezcla(alg, v);
        for (const p of pasos) {
          const esperada = FASE[p.linea];
          if (esperada !== undefined) expect(p.fase, p.linea).toBe(esperada);
          for (const c of CINTAS) {
            const cinta = p.cintas[c];
            if (cinta.escribe !== null)
              expect(cinta.abierto).toBe(tramoQueContiene(cinta, cinta.escribe));
          }
          if (p.linea === 'par') {
            for (const c of CINTAS) {
              expect(p.cintas[c].lee).toBeNull();
              expect(p.cintas[c].escribe).toBeNull();
            }
            expect(p.cintas.F.abierto).toBe((p.variables['tramo'] ?? 0) - 1);
            expect(p.cintas.F1.abierto).toBeNull();
            expect(p.cintas.F2.abierto).toBeNull();
            // El tramo abierto de F está vacío: se va a escribir entero.
            expect(p.cintas.F.tramos[p.cintas.F.abierto ?? -1]?.every((x) => x === null)).toBe(
              true,
            );
          }
          if (p.linea === 'r1' || p.linea === 'r2') {
            const origen = p.linea === 'r1' ? 'F1' : 'F2';
            const otra = p.linea === 'r1' ? 'F2' : 'F1';
            expect(p.cintas[otra].lee).toBeNull();
            const leido = plano(p.cintas[origen])[p.cintas[origen].lee ?? -1];
            expect(plano(p.cintas.F)[p.cintas.F.escribe ?? -1]).toBe(leido);
            if (p.mensaje.includes('terminó')) {
              // El motivo coincide con lo que sigue en la otra cinta.
              const cinta = p.cintas[otra];
              const sigue = plano(cinta)[cinta.leidas];
              const ultimo = plano(cinta)[cinta.leidas - 1];
              if (alg === 'directa') expect(p.mensaje).toContain('ya dio todos sus números');
              else if (sigue === undefined) expect(p.mensaje).toContain(`${otra} se acabó`);
              else {
                expect(p.mensaje).toContain(
                  `lo que sigue en ${otra}, el ${String(sigue)}, es menor que ${String(ultimo)}`,
                );
                expect((sigue ?? 0) < (ultimo ?? 0)).toBe(true);
              }
            }
          }
        }
        // En cada pasada, n repartos y, mientras se reparte, F1 y F2 ya tienen la forma
        // con la que se leerán (nada se mueve al avanzar).
        const P = pasos[0]?.pasadas ?? 0;
        for (let k = 1; k <= P; k++) {
          const reps = pasos.filter((p) => p.pasada === k && p.linea === 'rep');
          expect(reps).toHaveLength(v.length);
          const ultimo = reps.at(-1);
          if (ultimo === undefined) throw new Error('pasada sin reparto');
          for (const c of ['F1', 'F2'] as const) {
            const forma = ultimo.cintas[c].tramos.map((t) => t.length);
            for (const r of reps) expect(r.cintas[c].tramos.map((t) => t.length)).toEqual(forma);
            const escrito = plano(ultimo.cintas[c]) as number[];
            const t = alg === 'directa' ? (ultimo.variables['t'] ?? 1) : 0;
            expect(ultimo.cintas[c].tramos).toEqual(
              alg === 'directa' ? tramosDe(escrito, t) : corridas(escrito),
            );
          }
        }
      }
    });
  }

  it('al terminar, F1 y F2 conservan lo de la última pasada (no se borran)', () => {
    for (const v of casos) {
      for (const alg of ALGORITMOS_MEZCLA) {
        const pasos = pasosMezcla(alg, v);
        const final = pasos.at(-1);
        const ultimoReparto = pasos.filter((p) => p.linea === 'rep').at(-1);
        if (final === undefined) throw new Error('sin pasos');
        if (ultimoReparto === undefined) {
          expect(alg === 'directa' && v.length === 1).toBe(true);
          continue;
        }
        for (const c of ['F1', 'F2'] as const) {
          expect(plano(final.cintas[c])).toEqual(plano(ultimoReparto.cintas[c]));
          expect(final.cintas[c].leidas).toBe(plano(final.cintas[c]).length);
        }
      }
    }
  });

  it('mensajes de dup y del final ajustados al caso', () => {
    const dup = pasosMezcla('directa', [38, 27, 43, 3, 9, 82, 10]).filter((p) => p.linea === 'dup');
    expect(dup.map((p) => p.mensaje)).toEqual([
      't = 2: F quedó en tramos ordenados de 2; el último, de 1.',
      't = 4: F quedó en tramos ordenados de 4; el último, de 3.',
      't = 8: F quedó en un solo tramo ordenado, con los 7.',
    ]);
    expect(pasosMezcla('natural', [8, 7, 6, 5, 4, 3, 2, 1]).at(-1)?.mensaje).toContain(
      'las mismas que la directa',
    );
    expect(pasosMezcla('natural', [5, 1, 8, 6, 11, 9, 12]).at(-1)?.mensaje).toContain(
      'la directa haría 3',
    );
    for (const v of aleatorias(200)) {
      const fin = pasosMezcla('natural', v).at(-1);
      expect(fin?.mensaje.includes('Aprovechó')).toBe(
        v.length > 1 && (fin?.pasadas ?? 0) < pasadasDirecta(v.length),
      );
    }
  });
});
