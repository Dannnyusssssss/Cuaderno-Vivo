// Bloques grandes fuera de pantalla: la hoja diferido.css los deja sin maquetar
// con un alto reservado, y los que dependen de su código lo reservan por tramos.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BLOQUES_DIFERIDOS,
  SELECTOR_DIFERIDOS,
  dibujarPorTurnos,
} from '../src/lib/bloques-diferidos.ts';
import { TOPES_ESTUDIO } from '../src/lib/estudio.ts';
import {
  LINEAS_POR_TRAMO,
  TRAMOS_ALTO,
  lineasDelTramo,
  tramoDeAlto,
} from '../src/lib/reserva-alto.ts';

const CSS = readFileSync('src/styles/diferido.css', 'utf8');
const ISLA = readFileSync('src/islands/modos.ts', 'utf8');

describe('tramoDeAlto', () => {
  it.each([
    [1, 1],
    [20, 1],
    [21, 2],
    [304, 16],
    [400, 20],
    [5000, 20],
  ])('%i líneas van en el tramo %i', (lineas, tramo) => {
    expect(tramoDeAlto(lineas)).toBe(tramo);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rechaza %s', (lineas) => {
    expect(() => tramoDeAlto(lineas)).toThrow(/no válida/);
  });

  it('el archivo más largo de un Estudio cabe en un tramo con regla propia', () => {
    expect(TOPES_ESTUDIO.lineasPorArchivo).toBeLessThanOrEqual(TRAMOS_ALTO * LINEAS_POR_TRAMO);
  });
});

describe('diferido.css', () => {
  it('cada tramo tiene su regla, con las líneas de su mitad, y no sobra ninguna', () => {
    const reglas = [...CSS.matchAll(/\[data-tramo-alto='(\d+)'\] \{\s*--lineas: (\d+);\s*\}/g)].map(
      (m) => [Number(m[1]), Number(m[2])],
    );
    expect(reglas).toEqual(
      Array.from({ length: TRAMOS_ALTO }, (_, i) => [i + 1, lineasDelTramo(i + 1)]),
    );
  });

  it('solo actúa en pantalla y con JavaScript: al imprimir o sin él sale todo', () => {
    const pantalla = CSS.indexOf('@media screen and (scripting: enabled) {');
    expect(pantalla).toBeGreaterThan(-1);
    expect(CSS.indexOf('content-visibility: auto;')).toBeGreaterThan(pantalla);
    expect(CSS.match(/content-visibility:/g)).toHaveLength(1);
    expect(CSS).not.toContain('content-visibility: hidden');
  });

  it('cada bloque diferido reserva un alto, también en pantalla ancha', () => {
    const lista =
      /:is\(([^)]*)\):not\(\[data-dibujado\]\) \{\s*content-visibility: auto;/.exec(CSS)?.[1] ?? '';
    const bloques = lista.split(',').map((x) => x.trim());
    expect(bloques).toEqual(BLOQUES_DIFERIDOS.map((x) => `.${x}`));
    for (const bloque of bloques) {
      const reglas = [...CSS.matchAll(/([^{}]+)\{\s*--reserva:/g)].filter((m) =>
        (m[1] ?? '').split(/[\s,()]+/).includes(bloque),
      );
      expect(reglas.length, bloque).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('dibujarPorTurnos', () => {
  it('dibuja todos en orden, uno por turno', () => {
    const turnos: (() => void)[] = [];
    const hechos: string[] = [];
    dibujarPorTurnos(
      ['a', 'b', 'c'],
      (x) => hechos.push(x),
      (continuar) => turnos.push(continuar),
    );
    expect(hechos).toEqual([]);
    for (let i = 1; i <= 3; i += 1) {
      expect(turnos).toHaveLength(i);
      turnos[i - 1]?.();
      expect(hechos).toHaveLength(i);
    }
    expect(hechos).toEqual(['a', 'b', 'c']);
    expect(turnos).toHaveLength(3);
  });

  it('sin bloques no programa nada', () => {
    const turnos: (() => void)[] = [];
    dibujarPorTurnos(
      [],
      () => undefined,
      (continuar) => turnos.push(continuar),
    );
    expect(turnos).toEqual([]);
  });

  it('la isla los dibuja todos: de golpe con ancla y, sin ella, tras pintar la cabecera', () => {
    expect(SELECTOR_DIFERIDOS.split(',')).toHaveLength(BLOQUES_DIFERIDOS.length);
    expect(ISLA).toMatch(/location\.hash\.length > 1\) \{\s*diferidos\.forEach\(dibujar\);/);
    expect(ISLA).toContain('dibujarPorTurnos(diferidos, dibujar, ratoLibre);');
  });
});
