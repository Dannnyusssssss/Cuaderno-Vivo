// El propuesto de la 2.3 (cpp/…/2-3-busqueda/primera-aparicion): en cada caso,
// la posición que el programa muestra para la lista y el valor de «Lista:» y
// «Buscar:» —la salida que check:cpp le exige— es la primera aparición de x
// (indexOf, una referencia que no es binaria), y los ejemplos del enunciado son
// los de los casos. Además, la binaria del motor (la de Busqueda.cpp) no da la
// primera en esos ejemplos: por eso el propuesto existe.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pasosBusqueda, TOPES_BUSQUEDA } from '../src/engines/busqueda.ts';
import { carpetaEjercicio, leerMeta } from '../src/lib/ejercicios-cpp.ts';

const RUTA = 'estructura-de-datos/2-3-busqueda/primera-aparicion';

const leer = (archivo: string) =>
  readFileSync(join(carpetaEjercicio(RUTA), archivo), 'utf8').replace(/\r\n?/g, '\n');

interface Corrida {
  readonly valores: readonly number[];
  readonly x: number;
  readonly resultado: number;
}

/** «Lista:», «Buscar:» y «Primera aparicion:» de cada búsqueda de la salida esperada. */
function corridas(caso: string): Corrida[] {
  const salida = leer(`casos/${caso}.salida.txt`);
  const r =
    /Lista: {2}(-?\d+(?: -?\d+)*)\nBuscar: (-?\d+)\nPrimera aparicion: (-?\d+)( \(no esta\))?\n/g;
  return [...salida.matchAll(r)].map((m) => {
    // «-1 (no esta)» y solo él lleva la aclaración.
    expect(m[4] !== undefined).toBe(m[3] === '-1');
    return {
      valores: (m[1] ?? '').split(' ').map(Number),
      x: Number(m[2]),
      resultado: Number(m[3]),
    };
  });
}

/** La posición que marca la binaria del motor (Busqueda.cpp), o -1. */
const binariaDelMotor = (valores: readonly number[], x: number) =>
  pasosBusqueda('binaria', [...valores], x)
    .at(-1)
    ?.estados.indexOf('encontrado');

describe('primera-aparicion: los casos contra una referencia', () => {
  const casos = leerMeta(RUTA).casos.map((c) => c.id);

  it.each(casos)('caso %s: cada resultado es la primera aparición de x', (caso) => {
    const lista = corridas(caso);
    expect(lista.length).toBeGreaterThan(0);
    for (const c of lista) {
      // La lista que se busca está ordenada (el main la vuelve a pedir si no).
      expect(c.valores).toEqual([...c.valores].sort((p, q) => p - q));
      expect(c.resultado, `${c.valores.join(' ')} / ${String(c.x)}`).toBe(c.valores.indexOf(c.x));
    }
  });

  it('los ejemplos del enunciado son los del caso 1, y la binaria de Busqueda.cpp no da la primera', () => {
    const uno = corridas('1');
    expect(uno.map((c) => [c.valores.join(' '), c.x, c.resultado])).toEqual([
      ['2 2 2 2 2', 2, 0],
      ['1 3 3 3 5 8', 3, 1],
      ['1 3 5 7', 4, -1],
    ]);
    const enunciado = leerMeta(RUTA).enunciado;
    expect(enunciado).toContain('Con 2 2 2 2 2 y x = 2 devuelve 0, y con 1 3 3 3 5 8 y x = 3, 1.');
    expect(binariaDelMotor([2, 2, 2, 2, 2], 2)).toBe(2);
    expect(binariaDelMotor([1, 3, 3, 3, 5, 8], 3)).toBe(2);
  });

  it('los topes del main son los del simulador de búsqueda', () => {
    const main = leer('main.cpp');
    expect(main).toContain(`const int MAX_ELEMENTOS = ${String(TOPES_BUSQUEDA.maxCantidad)};`);
    expect(main).toContain(`const int MIN_VALOR = ${String(TOPES_BUSQUEDA.min)};`);
    expect(main).toContain(`const int MAX_VALOR = ${String(TOPES_BUSQUEDA.max)};`);
  });

  it('el caso 3 termina porque la entrada se acaba', () => {
    expect(leer('casos/3.salida.txt').trimEnd().endsWith('No hay mas datos.')).toBe(true);
  });
});
