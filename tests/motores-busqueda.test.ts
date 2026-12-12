// Motores de búsqueda y tabla hash del Hito 6. Las cifras de referencia salen de
// ejecutar los generadores del HTML «Ordenamientos a lápiz y papel» con sus
// ejemplos; además se comparó paso a paso (estados de cada celda, marcadores,
// listas, casillas, casilla activa y encontrada) sin ninguna diferencia.

import { describe, expect, it } from 'vitest';
import {
  EJEMPLOS_BUSQUEDA,
  ErrorBusqueda,
  LINEAS_BUSQUEDA,
  pasosBusqueda,
  type AlgoritmoBusqueda,
} from '../src/engines/busqueda.ts';
import { EJEMPLO_HASH, ErrorHash, pasosHash, type MetodoHash } from '../src/engines/hash.ts';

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
