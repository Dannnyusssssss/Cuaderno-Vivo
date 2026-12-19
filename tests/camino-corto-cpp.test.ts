// El propuesto de la 2.5 (cpp/…/2-5-grafos/camino-corto): en cada caso se
// rehace el grafo con las aristas que la salida dice «listo», en orden, y cada
// «Camino de S a T» se compara con el BFS del motor (pasosBfs) desde S: el
// camino tiene que ser el que dan los padres del motor y su largo, nivel[T].
// Así la salida que check:cpp le exige al programa no puede venir de un DFS
// (que da caminos más largos) ni de otro desempate que el alfabético. Además,
// el ejemplo del enunciado es el del caso 1 y los topes del main son los del
// editor de grafos.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pasosBfs } from '../src/engines/recorridos-grafo.ts';
import { TOPES_GRAFO, type EntradaArista } from '../src/engines/grafo-comun.ts';
import { carpetaEjercicio, leerMeta } from '../src/lib/ejercicios-cpp.ts';

const RUTA = 'estructura-de-datos/2-5-grafos/camino-corto';

const leer = (archivo: string) =>
  readFileSync(join(carpetaEjercicio(RUTA), archivo), 'utf8').replace(/\r\n?/g, '\n');

interface Consulta {
  readonly vertices: readonly string[];
  readonly dirigido: boolean;
  readonly aristas: readonly EntradaArista[];
  readonly desde: string;
  readonly hasta: string;
  /** null = «No hay camino». */
  readonly camino: readonly string[] | null;
  readonly largo: number | null;
}

/**
 * Cada consulta de la salida, con el grafo armado hasta ese momento. De paso
 * comprueba cada arista: «listo» solo si no estaba (sin flechas, en ningún
 * sentido) y antes del tope; «ya esta» solo si estaba. Ninguna consulta ni
 * arista queda sin leer.
 */
function consultas(caso: string): Consulta[] {
  const salida = leer(`casos/${caso}.salida.txt`);
  const cabecera = /Grafo (dirigido|no dirigido) sin pesos, vertices de A a ([A-H])\./.exec(salida);
  expect(cabecera, `caso ${caso}: sin cabecera`).not.toBeNull();
  const dirigido = cabecera?.[1] === 'dirigido';
  const ultima = cabecera?.[2] ?? 'A';
  const vertices = Array.from({ length: ultima.charCodeAt(0) - 64 }, (_, i) =>
    String.fromCharCode(65 + i),
  );
  const evento =
    /Arista ([A-H])-?>?([A-H]): listo\.\n|La arista ([A-H])-?>?([A-H]) ya esta\.\n|Camino de ([A-H]) a ([A-H]):((?: [A-H](?: ->)?)+) \((\d+) aristas?\)\n|No hay camino de ([A-H]) a ([A-H])\.\n/g;
  const aristas: EntradaArista[] = [];
  const esta = (u: string, v: string) =>
    aristas.some(
      (a) => (a.desde === u && a.hacia === v) || (!dirigido && a.desde === v && a.hacia === u),
    );
  const lista: Consulta[] = [];
  for (const m of salida.matchAll(evento)) {
    if (m[1] !== undefined && m[2] !== undefined) {
      expect(esta(m[1], m[2]), `caso ${caso}: ${m[1]}-${m[2]} ya estaba`).toBe(false);
      expect(aristas.length).toBeLessThan(TOPES_GRAFO.maxAristas);
      aristas.push({ desde: m[1], hacia: m[2] });
    } else if (m[3] !== undefined && m[4] !== undefined) {
      expect(esta(m[3], m[4]), `caso ${caso}: «ya esta» con una arista nueva`).toBe(true);
    } else if (m[5] !== undefined && m[6] !== undefined) {
      const camino = (m[7] ?? '').replaceAll('->', '').trim().split(/\s+/);
      lista.push({
        vertices,
        dirigido,
        aristas: [...aristas],
        desde: m[5],
        hasta: m[6],
        camino,
        largo: Number(m[8]),
      });
    } else {
      lista.push({
        vertices,
        dirigido,
        aristas: [...aristas],
        desde: m[9] ?? '',
        hasta: m[10] ?? '',
        camino: null,
        largo: null,
      });
    }
  }
  const pedidos =
    salida.split('Camino de ').length - 1 + salida.split('No hay camino de ').length - 1;
  expect(lista.length, `caso ${caso}: consultas sin leer`).toBe(pedidos);
  expect(aristas.length, `caso ${caso}: aristas sin leer`).toBe(
    salida.split(': listo.').length - 1,
  );
  return lista;
}

/** El camino y el largo que da el BFS del motor desde `desde` (null si no llega). */
function delMotor(c: Consulta): { camino: string[] | null; largo: number | null } {
  const grafo = {
    vertices: c.vertices,
    aristas: c.aristas,
    dirigido: c.dirigido,
    ponderado: false,
  };
  const final = pasosBfs(grafo, c.desde).at(-1);
  if (final === undefined) throw new Error('el motor no dio pasos');
  const t = c.vertices.indexOf(c.hasta);
  const nivel = final.nivel[t] ?? null;
  if (nivel === null) return { camino: null, largo: null };
  const camino: string[] = [];
  for (let x: number | null = t; x !== null; x = final.padre[x] ?? null) {
    camino.unshift(c.vertices[x] ?? '?');
  }
  return { camino, largo: nivel };
}

describe('camino-corto: los casos contra el BFS del motor', () => {
  const casos = leerMeta(RUTA).casos.map((c) => c.id);

  it.each(casos)('caso %s: cada camino es el del BFS, con nivel[t] aristas', (caso) => {
    const lista = consultas(caso);
    expect(lista.length).toBeGreaterThan(0);
    for (const c of lista) {
      const donde = `${c.desde} → ${c.hasta} con ${c.aristas.map((a) => a.desde + a.hacia).join(' ')}`;
      const esperado = delMotor(c);
      expect(c.camino, donde).toEqual(esperado.camino);
      expect(c.largo, donde).toBe(esperado.largo);
      if (c.camino !== null) expect(c.camino.length - 1, donde).toBe(c.largo);
    }
  });

  it('el ejemplo del enunciado es el del caso 1: A → F → E, no el camino de Dijkstra', () => {
    const aE = consultas('1').find((c) => c.desde === 'A' && c.hasta === 'E');
    expect(aE?.camino).toEqual(['A', 'F', 'E']);
    expect(aE?.largo).toBe(2);
    expect(leerMeta(RUTA).enunciado).toContain('de A a E sale A -> F -> E (2 aristas)');
    // El «Ejemplo de clase» del caso 1 tiene sus 9 aristas, sin pesos.
    expect(aE?.aristas).toHaveLength(9);
    expect(consultas('1').find((c) => c.desde === 'A' && c.hasta === 'A')?.largo).toBe(0);
  });

  it('el caso 2 tiene flechas: da la vuelta por el ciclo y a D no se llega', () => {
    const lista = consultas('2');
    expect(lista.every((c) => c.dirigido)).toBe(true);
    expect(lista.find((c) => c.desde === 'C' && c.hasta === 'B')?.camino).toEqual(['C', 'A', 'B']);
    expect(lista.filter((c) => c.camino === null).map((c) => c.desde + c.hasta)).toEqual([
      'AD',
      'DA',
    ]);
    const salida = leer('casos/2.salida.txt');
    expect(salida).toContain('La arista A->B ya esta.');
    expect(salida).toContain('Una arista no puede ir de un vertice a si mismo (seria un lazo).');
  });

  it('los topes del main son los del editor de grafos', () => {
    const main = leer('main.cpp');
    expect(main).toContain(`const int MAX_VERTICES = ${String(TOPES_GRAFO.maxVertices)};`);
    expect(main).toContain(`const int MAX_ARISTAS = ${String(TOPES_GRAFO.maxAristas)};`);
  });

  it('el caso 3 termina porque la entrada se acaba', () => {
    expect(leer('casos/3.salida.txt').trimEnd().endsWith('No hay mas datos.')).toBe(true);
  });
});
