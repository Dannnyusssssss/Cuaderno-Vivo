// El propuesto de la 2.4 (cpp/…/2-4-arboles/contar-rango): en cada caso se
// rehace el árbol con el motor del ABB (las claves que la salida dice «listo»,
// en orden) y, para cada «Entre a y b», se comprueban las claves mostradas, la
// cantidad y los nodos mirados contra una referencia propia: las claves, con un
// filtro del inorden (sin poda), y los nodos mirados, con la poda que pide el
// enunciado. Así la salida que check:cpp le exige al programa no puede
// recorrer el árbol entero y cumplir igual. Además, los ejemplos del enunciado
// son los del caso 1 y los topes del main son los del simulador.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pasosAbb, type NodoBinario } from '../src/engines/abb.ts';
import { TOPES_ARBOL } from '../src/engines/arbol-comun.ts';
import { carpetaEjercicio, leerMeta } from '../src/lib/ejercicios-cpp.ts';

const RUTA = 'estructura-de-datos/2-4-arboles/contar-rango';

const leer = (archivo: string) =>
  readFileSync(join(carpetaEjercicio(RUTA), archivo), 'utf8').replace(/\r\n?/g, '\n');

interface Consulta {
  readonly claves: readonly number[];
  readonly a: number;
  readonly b: number;
  readonly mostradas: readonly number[];
  readonly cantidad: number;
  readonly mirados: number;
  readonly total: number;
}

const numeros = (texto: string | undefined): number[] =>
  (texto ?? '').trim() === '' ? [] : (texto ?? '').trim().split(' ').map(Number);

/** Cada consulta de la salida, con las claves insertadas hasta ese momento. */
function consultas(caso: string): Consulta[] {
  const salida = leer(`casos/${caso}.salida.txt`);
  const evento =
    /Insertar (\d+): listo\.|Entre (\d+) y (\d+): ((?:\d+ )*)\nClaves en el rango: (\d+)\nNodos mirados: (\d+) de (\d+)\n/g;
  const claves: number[] = [];
  const lista: Consulta[] = [];
  for (const m of salida.matchAll(evento)) {
    if (m[1] !== undefined) {
      claves.push(Number(m[1]));
      continue;
    }
    lista.push({
      claves: [...claves],
      a: Number(m[2]),
      b: Number(m[3]),
      mostradas: numeros(m[4]),
      cantidad: Number(m[5]),
      mirados: Number(m[6]),
      total: Number(m[7]),
    });
  }
  return lista;
}

function arbolDe(claves: readonly number[]): NodoBinario | null {
  if (claves.length === 0) return null;
  return pasosAbb([...claves]).at(-1)?.arbol ?? null;
}

function inorden(n: NodoBinario | null): number[] {
  return n === null ? [] : [...inorden(n.izq), n.clave, ...inorden(n.der)];
}

/** Nodos a los que llega la recursión con la poda del enunciado. */
function miradosConPoda(n: NodoBinario | null, a: number, b: number): number {
  if (n === null) return 0;
  if (n.clave < a) return 1 + miradosConPoda(n.der, a, b);
  if (n.clave > b) return 1 + miradosConPoda(n.izq, a, b);
  return 1 + miradosConPoda(n.izq, a, b) + miradosConPoda(n.der, a, b);
}

describe('contar-rango: los casos contra una referencia', () => {
  const casos = leerMeta(RUTA).casos.map((c) => c.id);

  it.each(casos)('caso %s: claves, cantidad y nodos mirados de cada rango', (caso) => {
    const lista = consultas(caso);
    expect(lista.length).toBeGreaterThan(0);
    for (const c of lista) {
      const arbol = arbolDe(c.claves);
      const todas = inorden(arbol);
      const enRango = todas.filter((k) => k >= c.a && k <= c.b);
      const donde = `${c.claves.join(' ')} / ${String(c.a)}..${String(c.b)}`;
      expect(c.a, donde).toBeLessThanOrEqual(c.b);
      expect(c.mostradas, donde).toEqual(enRango);
      expect(c.cantidad, donde).toBe(enRango.length);
      expect(c.total, donde).toBe(todas.length);
      expect(c.mirados, donde).toBe(miradosConPoda(arbol, c.a, c.b));
    }
  });

  it('el ejemplo del enunciado es el del caso 1 y la poda deja nodos sin mirar', () => {
    const [primera] = consultas('1');
    expect(primera).toEqual({
      claves: [50, 30, 70, 20, 40, 60, 80],
      a: 35,
      b: 65,
      mostradas: [40, 50, 60],
      cantidad: 3,
      mirados: 5,
      total: 7,
    });
    const enunciado = leerMeta(RUTA).enunciado;
    expect(enunciado).toContain(
      'Con 50 30 70 20 40 60 80 y el rango de 35 a 65 hay 3 claves (40 50 60) y se miran 5 nodos',
    );
    // En la rama torcida del caso 2, llegar al 90 obliga a mirarlos todos.
    const torcida = consultas('2').find((c) => c.a === 90);
    expect(torcida?.mirados).toBe(12);
    expect(torcida?.total).toBe(12);
  });

  it('los topes del main son los del simulador de árboles', () => {
    const main = leer('main.cpp');
    expect(main).toContain(`const int MAX_CLAVES = ${String(TOPES_ARBOL.maxCantidad)};`);
    expect(main).toContain(`const int MAX_CLAVE = ${String(TOPES_ARBOL.max)};`);
  });

  it('el caso 3 termina porque la entrada se acaba', () => {
    expect(leer('casos/3.salida.txt').trimEnd().endsWith('No hay mas datos.')).toBe(true);
  });
});
