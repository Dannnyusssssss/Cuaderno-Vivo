// Motores de búsqueda y tabla hash del Hito 6. Las cifras de referencia salen de
// ejecutar los generadores del HTML «Ordenamientos a lápiz y papel» con sus
// ejemplos; además se comparó paso a paso (estados de cada celda, marcadores,
// listas, casillas, casilla activa y encontrada, mensajes) sin ninguna diferencia.
// La línea, el nodo y las casillas probadas de la tabla hash se comprobaron contra
// lo que dice cada mensaje del HTML.

import { describe, expect, it } from 'vitest';
import {
  EJEMPLOS_BUSQUEDA,
  ErrorBusqueda,
  LINEAS_BUSQUEDA,
  pasosBusqueda,
  type AlgoritmoBusqueda,
} from '../src/engines/busqueda.ts';
import {
  EJEMPLO_HASH,
  ErrorHash,
  LINEAS_HASH,
  METODOS_HASH,
  pasosHash,
  type MetodoHash,
} from '../src/engines/hash.ts';

const SIN_HTML = /<[a-z/]|&[a-z]+;/i;

describe('búsqueda: mismos pasos que el HTML con sus ejemplos', () => {
  it.each([
    ['secuencial', 6],
    ['binaria', 3],
  ] as const)('%s: %i pasos', (alg, total) => {
    const { valores, buscado } = EJEMPLOS_BUSQUEDA[alg];
    const pasos = pasosBusqueda(alg, valores, buscado);
    expect(pasos).toHaveLength(total);
    expect(pasos.at(-1)?.estados).toContain('encontrado');
  });
});

describe('búsqueda secuencial', () => {
  it('compara de izquierda a derecha y marca lo ya visto', () => {
    const pasos = pasosBusqueda('secuencial', [4, 9, 2, 7, 1], 7);
    expect(pasos[3]?.estados).toEqual(['visto', 'visto', 'compara', 'normal', 'normal']);
    expect(pasos[3]?.marcas).toEqual({ i: 2 });
    expect(pasos.at(-1)?.mensaje).toBe('Encontrado: return 3; Hizo 4 comparaciones.');
  });

  it('si no está, compara las n y devuelve -1', () => {
    const pasos = pasosBusqueda('secuencial', [4, 9, 2], 5);
    expect(pasos).toHaveLength(5);
    expect(pasos.at(-1)?.estados).toEqual(['visto', 'visto', 'visto']);
    expect(pasos.at(-1)?.mensaje).toContain('return -1;');
  });
});

describe('búsqueda binaria', () => {
  it('ordena antes una copia y deja fuera lo que ya se descartó', () => {
    const pasos = pasosBusqueda('binaria', [38, 2, 23, 5, 16, 8, 12], 23);
    expect(pasos[0]?.arreglo).toEqual([2, 5, 8, 12, 16, 23, 38]);
    expect(pasos[1]?.marcas).toEqual({ izq: 0, der: 6, med: 3 });
    expect(pasos[2]?.estados.slice(0, 4)).toEqual(['fuera', 'fuera', 'fuera', 'fuera']);
    expect(pasos[2]?.estados[5]).toBe('encontrado');
  });

  it('nunca pasa de ⌈log2(n + 1)⌉ comparaciones', () => {
    const a = Array.from({ length: 14 }, (_, k) => k * 3);
    for (let x = -1; x <= 42; x++) {
      const comparaciones = pasosBusqueda('binaria', a, x).filter((p) => 'med' in p.marcas).length;
      expect(comparaciones).toBeLessThanOrEqual(4);
    }
  });

  it('si no está, el tramo se vacía (izq > der) y devuelve -1', () => {
    const fin = pasosBusqueda('binaria', [2, 5, 8], 6).at(-1);
    expect(fin?.marcas).toEqual({});
    expect(fin?.mensaje).toContain('return -1;');
  });
});

describe('búsqueda: mensajes y entradas que el motor no admite', () => {
  it('los mensajes son texto, sin HTML', () => {
    for (const alg of ['secuencial', 'binaria'] as const) {
      for (const p of pasosBusqueda(alg, [3, -1, 7, 7, 0], 7))
        expect(p.mensaje).not.toMatch(SIN_HTML);
    }
  });

  it.each([
    ['lista vacía', [], 1],
    ['15 números', Array.from({ length: 15 }, () => 1), 1],
    ['valor fuera de rango', [1000], 1],
    ['buscado fuera de rango', [1], -1000],
    ['buscado decimal', [1], 1.5],
    ['buscado como texto', [1], '1'],
    ['no es una lista', '1 2', 1],
  ])('lanza ErrorBusqueda con %s', (_n, valores, x) => {
    expect(() => pasosBusqueda('secuencial', valores, x)).toThrow(ErrorBusqueda);
  });

  it('un algoritmo desconocido', () => {
    expect(() => pasosBusqueda('interpolacion' as AlgoritmoBusqueda, [1], 1)).toThrow(
      ErrorBusqueda,
    );
  });
});

describe('tabla hash: mismos pasos que el HTML con su ejemplo', () => {
  it.each([
    ['encadenamiento', 15],
    ['sondeo', 22],
  ] as const)('%s: %i pasos y la 22 encontrada', (metodo, total) => {
    const { claves, m, buscada } = EJEMPLO_HASH;
    const pasos = pasosHash(metodo, m, claves, buscada);
    expect(pasos).toHaveLength(total);
    expect(pasos.at(-1)?.encontrada).not.toBeNull();
  });
});

describe('tabla hash', () => {
  it('encadenamiento: posición = clave % m e inserción por la cabeza', () => {
    const fin = pasosHash('encadenamiento', 7, [15, 27, 8, 22, 5, 12], 99).at(-1);
    expect(fin?.listas).toEqual([[], [22, 8, 15], [], [], [], [12, 5], [27]]);
  });

  it('sondeo lineal: ante una colisión prueba (pos + 1) % m', () => {
    const pasos = pasosHash('sondeo', 7, [15, 27, 8, 22, 5, 12], 22);
    // 8 y 22 chocan en la 1; 12 choca en la 5 y en la 6 y da la vuelta hasta la 0.
    expect(pasos.at(-1)?.casillas).toEqual([12, 15, 8, 22, null, 5, 27]);
    expect(pasos.some((p) => p.mensaje.includes('colisión'))).toBe(true);
    expect(pasos.at(-1)?.encontrada).toBe(3);
  });

  it('sondeo lineal: con la tabla llena lo dice y no inserta', () => {
    const pasos = pasosHash('sondeo', 5, [0, 5, 10, 15, 20, 25], 3);
    expect(pasos.some((p) => p.mensaje === 'Tabla llena: no se pudo insertar 25.')).toBe(true);
    expect(pasos.at(-1)?.casillas).toEqual([0, 5, 10, 15, 20]);
    expect(pasos.at(-1)?.mensaje).toContain('Recorrió toda la tabla');
  });

  it('los mensajes son texto, sin HTML', () => {
    for (const metodo of ['encadenamiento', 'sondeo'] as const) {
      for (const p of pasosHash(metodo, 5, [1, 6, 11, 16], 16))
        expect(p.mensaje).not.toMatch(SIN_HTML);
    }
  });

  it.each([
    ['m que no está en la lista', 6, [1], 1],
    ['m como texto', '7', [1], 1],
    ['clave negativa', 7, [-1], 1],
    ['13 claves', 7, Array.from({ length: 13 }, () => 1), 1],
    ['buscada negativa', 7, [1], -1],
    ['buscada mayor que 999', 7, [1], 1000],
    ['sin claves', 7, [], 1],
  ])('lanza ErrorHash con %s', (_n, m, claves, x) => {
    expect(() => pasosHash('encadenamiento', m, claves, x)).toThrow(ErrorHash);
  });

  it('un método desconocido', () => {
    expect(() => pasosHash('cuadratico' as MetodoHash, 7, [1], 1)).toThrow(ErrorHash);
  });
});

describe('búsqueda y hash: cada paso es dueño de sus datos', () => {
  it('mutar el arreglo de un paso de búsqueda no cambia los demás', () => {
    for (const alg of ['secuencial', 'binaria'] as const) {
      const pasos = pasosBusqueda(alg, [9, 1, 5, 3, 7], 7);
      expect(pasos[0]?.arreglo).not.toBe(pasos[1]?.arreglo);
      const antes = JSON.stringify(pasos.slice(1));
      (pasos[0]?.arreglo as number[] | undefined)?.reverse();
      expect(JSON.stringify(pasos.slice(1))).toBe(antes);
    }
  });

  it('ni los estados ni las marcas se comparten entre pasos, ni con la entrada', () => {
    for (const alg of ['secuencial', 'binaria'] as const) {
      const entrada = [9, 1, 5, 3, 7, 2, 8];
      const pasos = pasosBusqueda(alg, entrada, 4);
      for (let k = 1; k < pasos.length; k++) {
        const [a, b] = [pasos[k - 1], pasos[k]];
        expect(a?.estados).not.toBe(b?.estados);
        expect(a?.marcas).not.toBe(b?.marcas);
      }
      for (const p of pasos) expect(p.arreglo).not.toBe(entrada);
      const antes = JSON.stringify(pasos.slice(1));
      const primero = pasos[0] as unknown as { estados: string[]; marcas: Record<string, number> };
      primero.estados.fill('encontrado');
      primero.marcas['med'] = 99;
      expect(JSON.stringify(pasos.slice(1))).toBe(antes);
      // La binaria ordena una copia: la lista de quien llama no cambia.
      expect(entrada).toEqual([9, 1, 5, 3, 7, 2, 8]);
    }
  });
});

describe('búsqueda: la línea de Busqueda.cpp y las comparaciones de cada paso', () => {
  it('secuencial: cabecera, una comparación por posición y el return', () => {
    const pasos = pasosBusqueda('secuencial', [4, 9, 2, 7, 1], 7);
    expect(pasos.map((p) => p.linea)).toEqual(['head', 'cmp', 'cmp', 'cmp', 'cmp', 'ret']);
    expect(pasos.map((p) => p.comparaciones)).toEqual([0, 1, 2, 3, 4, 4]);
    const no = pasosBusqueda('secuencial', [4, 9, 2], 5);
    expect(no.map((p) => p.linea)).toEqual(['head', 'cmp', 'cmp', 'cmp', 'fin']);
    expect(no.at(-1)?.comparaciones).toBe(3);
  });

  it('binaria: izq y der, la mitad que se descarta y el return', () => {
    const pasos = pasosBusqueda('binaria', [2, 5, 8, 12, 16, 23, 38], 23);
    expect(pasos.map((p) => p.linea)).toEqual(['ini', 'izq', 'ret']);
    expect(pasos.map((p) => p.comparaciones)).toEqual([0, 1, 2]);
    const no = pasosBusqueda('binaria', [2, 5, 8], 6);
    // med = 1 (5 < 6) → izq = 2; med = 2 (8 > 6) → der = 1; el tramo se vacía.
    expect(no.map((p) => p.linea)).toEqual(['ini', 'izq', 'der', 'fin']);
    expect(no.map((p) => p.comparaciones)).toEqual([0, 1, 2, 2]);
  });

  it('las comparaciones del último paso son las que dice su mensaje', () => {
    for (const alg of ['secuencial', 'binaria'] as const) {
      for (let x = -1; x <= 28; x++) {
        const fin = pasosBusqueda(
          alg,
          Array.from({ length: 14 }, (_, k) => k * 2),
          x,
        ).at(-1);
        const dice = /(\d+) comparaci/.exec(fin?.mensaje ?? '')?.[1];
        if (alg === 'binaria' && fin?.linea === 'fin') {
          // La binaria sin acierto no da la cifra en el mensaje (como el HTML): una por paso con med.
          expect(dice).toBeUndefined();
          const conMed = pasosBusqueda(
            alg,
            Array.from({ length: 14 }, (_, k) => k * 2),
            x,
          ).filter((p) => 'med' in p.marcas).length;
          expect(fin.comparaciones).toBe(conMed);
          expect(conMed).toBeGreaterThan(0);
        } else {
          expect(dice).toBeDefined();
          expect(fin?.comparaciones).toBe(Number(dice));
        }
      }
    }
  });

  it('cada línea del paso es de su algoritmo', () => {
    for (const alg of ['secuencial', 'binaria'] as const) {
      for (const p of pasosBusqueda(alg, [3, -1, 7, 7, 0], 7))
        expect(LINEAS_BUSQUEDA[alg] as readonly string[]).toContain(p.linea);
    }
  });
});

describe('tabla hash: casos completos', () => {
  it('encadenamiento: la 22 se encuentra en la casilla 1, nodo 1', () => {
    const fin = pasosHash('encadenamiento', 7, [15, 27, 8, 22, 5, 12], 22).at(-1);
    expect(fin?.encontrada).toBe(1);
    expect(fin?.mensaje).toContain('el nodo 1 tiene 22');
  });

  it('encadenamiento: si no está, recorre la lista hasta NULL', () => {
    const pasos = pasosHash('encadenamiento', 7, [15, 27, 8, 22, 5, 12], 29);
    expect(pasos.filter((p) => p.mensaje.startsWith('Nodo con'))).toHaveLength(3);
    expect(pasos.at(-1)?.mensaje).toBe('Llegó a NULL sin encontrarlo: return false; (no está).');
    expect(pasos.at(-1)?.encontrada).toBeNull();
  });

  it('sondeo lineal: si no está, sigue la ruta de ocupadas hasta una libre', () => {
    const pasos = pasosHash('sondeo', 7, [15, 27, 8, 22, 5, 12], 29);
    // 29 % 7 = 1: 15, 8 y 22 ocupan 1, 2 y 3; la 4 está libre.
    expect(pasos.filter((p) => p.mensaje.includes(': no es. Prueba la siguiente.'))).toHaveLength(
      3,
    );
    expect(pasos.at(-1)?.mensaje).toBe('Casilla 4 vacía: la ruta terminó. return -1; (no está).');
  });
});

describe('tabla hash: la línea, el nodo del paso y las casillas probadas', () => {
  const { claves, m, buscada } = EJEMPLO_HASH;

  it('encadenamiento: dos pasos por clave (hash y enlaza) y la búsqueda nodo por nodo', () => {
    const pasos = pasosHash('encadenamiento', m, claves, buscada);
    expect(pasos.map((p) => p.linea)).toEqual([
      'vacia',
      ...claves.flatMap(() => ['hash', 'enlaza']),
      'busca',
      'ret',
    ]);
    // El nodo nuevo queda en la cabeza: el paso «enlaza» señala el nodo 0.
    for (const p of pasos.filter((x) => x.linea === 'enlaza')) expect(p.nodo).toBe(0);
    for (const p of pasos) expect(p.probadas).toEqual([]);
    // 29 % 7 = 1: la lista de la casilla 1 es 22 → 8 → 15; se recorren los tres nodos.
    const no = pasosHash('encadenamiento', m, claves, 29).slice(-5);
    expect(no.map((p) => [p.linea, p.nodo])).toEqual([
      ['busca', null],
      ['avanza', 0],
      ['avanza', 1],
      ['avanza', 2],
      ['fin', null],
    ]);
    expect(no.map((p) => (p.nodo === null ? null : p.listas[1]?.[p.nodo]))).toEqual([
      null,
      22,
      8,
      15,
      null,
    ]);
  });

  it('encadenamiento: el nodo encontrado es el que dice el mensaje', () => {
    const doce = [121, 242, 363, 484, 605, 726, 847, 968, 132, 253, 374, 495];
    const fin = pasosHash('encadenamiento', 11, doce, 121).at(-1);
    expect(fin?.listas[0]).toHaveLength(12);
    expect(fin).toMatchObject({ linea: 'ret', activa: 0, encontrada: 0, nodo: 11 });
    expect(fin?.mensaje).toContain('el nodo 12 tiene 121');
  });

  it('sondeo lineal: cada colisión deja su casilla en las probadas, en orden', () => {
    // 12 % 7 = 5: la 5 (5) y la 6 (27) están ocupadas; da la vuelta y se guarda en la 0.
    const pasos = pasosHash('sondeo', m, claves, buscada);
    const doce = pasos.slice(pasos.findIndex((p) => p.mensaje.startsWith('Insertar 12')));
    expect(doce.slice(0, 4).map((p) => [p.linea, p.activa, p.nodo, p.probadas])).toEqual([
      ['hash', 5, null, []],
      ['sigue', 5, 0, []],
      ['sigue', 6, 0, [5]],
      ['guarda', 0, 0, [5, 6]],
    ]);
    // La búsqueda empieza sin probadas: 22 % 7 = 1, ocupada por 15, 8 y luego 22.
    expect(doce.slice(4).map((p) => [p.linea, p.activa, p.probadas])).toEqual([
      ['busca', 1, []],
      ['salta', 1, []],
      ['salta', 2, [1]],
      ['ret', 3, [1, 2]],
    ]);
  });

  it('sondeo lineal: tabla llena y búsqueda que recorre toda la tabla', () => {
    const pasos = pasosHash('sondeo', 5, [0, 5, 10, 15, 20, 25], 3);
    const llena = pasos.find((p) => p.linea === 'llena');
    expect(llena).toMatchObject({ activa: null, nodo: null, probadas: [0, 1, 2, 3, 4] });
    const fin = pasos.at(-1);
    expect(fin).toMatchObject({ linea: 'fin', activa: null, probadas: [3, 4, 0, 1, 2] });
    const libre = pasosHash('sondeo', m, claves, 29).at(-1);
    expect(libre).toMatchObject({ linea: 'vacio', activa: 4, nodo: null, probadas: [1, 2, 3] });
  });

  it('cada paso usa una línea de su método y su nodo existe en la casilla activa', () => {
    const casos: [number, number[], number][] = [
      [m, [...claves], buscada],
      [m, [...claves], 29],
      [5, [0, 5, 10, 15, 20, 25], 3],
      [11, [999, 0, 11, 22], 0],
      [5, [7], 7],
    ];
    for (const metodo of METODOS_HASH) {
      for (const [t, c, x] of casos) {
        for (const p of pasosHash(metodo, t, c, x)) {
          expect(LINEAS_HASH[metodo] as readonly string[]).toContain(p.linea);
          if (p.nodo === null) continue;
          expect(p.activa).not.toBeNull();
          const activa = p.activa ?? -1;
          const valor =
            metodo === 'encadenamiento' ? p.listas[activa]?.[p.nodo] : p.casillas[activa];
          expect(valor, `${metodo} ${p.mensaje}`).toEqual(expect.any(Number));
          // Ninguna probada es la del paso, y no se repiten.
          expect(p.probadas).not.toContain(p.activa);
          expect(new Set(p.probadas).size).toBe(p.probadas.length);
        }
      }
    }
  });
});

describe('tabla hash: cada paso es dueño de sus datos', () => {
  it('ni las listas, ni las casillas, ni las probadas se comparten entre pasos, ni con la entrada', () => {
    for (const metodo of METODOS_HASH) {
      const entrada = [15, 27, 8, 22, 5, 12, 1];
      const pasos = pasosHash(metodo, 7, entrada, 29);
      for (let k = 1; k < pasos.length; k++) {
        const [a, b] = [pasos[k - 1], pasos[k]];
        expect(a?.listas).not.toBe(b?.listas);
        expect(a?.casillas).not.toBe(b?.casillas);
        expect(a?.probadas).not.toBe(b?.probadas);
        for (let i = 0; i < 7; i++) expect(a?.listas[i]).not.toBe(b?.listas[i]);
      }
      // Mutar el primero y uno a mitad de camino no toca ningún otro paso.
      const antes = pasos.map((p) => JSON.stringify(p));
      const mitad = Math.floor(pasos.length / 2);
      for (const k of [0, mitad]) {
        const p = pasos[k] as unknown as {
          listas: number[][];
          casillas: (number | null)[];
          probadas: number[];
        };
        p.listas[1]?.push(99);
        p.casillas.fill(99);
        p.probadas.push(99);
      }
      pasos.forEach((p, k) => {
        if (k !== 0 && k !== mitad) expect(JSON.stringify(p)).toBe(antes[k]);
      });
      expect(entrada).toEqual([15, 27, 8, 22, 5, 12, 1]);
    }
  });
});
