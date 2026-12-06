// Motor de las Torres de Hanói (DESIGN.md §5): 2ⁿ − 1 movimientos válidos, la
// pila de llamadas de cada uno, el estado de los postes y los topes.

import { describe, expect, it } from 'vitest';
import {
  ErrorHanoi,
  TOPES_HANOI,
  descripcionDeHanoi,
  estadoDeHanoi,
  torresDeHanoi,
} from '../src/engines/hanoi.ts';

describe('torresDeHanoi', () => {
  it.each([1, 2, 3, 4])('%i discos: 2ⁿ − 1 movimientos, todos válidos, todo en C', (n) => {
    const h = torresDeHanoi(n);
    expect(h.movimientos).toHaveLength(2 ** n - 1);
    // estadoDeHanoi lanza si un disco cae sobre uno menor o no está arriba.
    const fin = estadoDeHanoi(h, h.movimientos.length);
    expect(fin.postes.A).toEqual([]);
    expect(fin.postes.B).toEqual([]);
    expect(fin.postes.C).toEqual(Array.from({ length: n }, (_, i) => n - i));
    for (let k = 0; k <= h.movimientos.length; k++) expect(() => estadoDeHanoi(h, k)).not.toThrow();
  });

  it('cada movimiento trae la pila de llamadas, con la que mueve al final', () => {
    const h = torresDeHanoi(3);
    expect(h.movimientos[0]?.pila).toEqual([
      'hanoi(3, A, C, B)',
      'hanoi(2, A, B, C)',
      'hanoi(1, A, C, B)',
    ]);
    // El disco grande se mueve en la llamada de arriba de todo.
    expect(h.movimientos[3]).toEqual({
      disco: 3,
      desde: 'A',
      hasta: 'C',
      pila: ['hanoi(3, A, C, B)'],
    });
  });

  it.each([0, 5, -1, 2.5, Number.NaN, '3', null, undefined, [3], 1e9])('rechaza %p', (n) => {
    expect(() => torresDeHanoi(n)).toThrow(ErrorHanoi);
  });

  it('el tope de pasos cubre el caso más grande', () => {
    expect(torresDeHanoi(TOPES_HANOI.discosMax).movimientos.length).toBeLessThanOrEqual(
      TOPES_HANOI.pasos,
    );
  });
});

describe('estadoDeHanoi', () => {
  const h = torresDeHanoi(3);

  it('al empezar: todo en A, sin movimiento, y la primera llamada en la pila', () => {
    const e = estadoDeHanoi(h, 0);
    expect(e.postes.A).toEqual([3, 2, 1]);
    expect(e.actual).toBeUndefined();
    expect(e.pila).toEqual(['hanoi(3, A, C, B)']);
    expect(e.mensaje).toMatch(/Al empezar/);
    expect(descripcionDeHanoi(e)).toBe('A: 3, 2, 1; B: vacío; C: vacío (de abajo arriba).');
  });

  it('el mensaje dice qué disco se mueve y, al final, cuántos movimientos', () => {
    expect(estadoDeHanoi(h, 3).mensaje).toBe('Mueve el disco 1 de C a B.');
    expect(estadoDeHanoi(h, 7).mensaje).toMatch(/Listo: 7 movimientos, 2³ − 1\./);
  });

  it.each([-3, 99, Number.NaN])('recorta un movimiento fuera de rango (%p)', (k) => {
    const e = estadoDeHanoi(h, k);
    expect(e.movimiento).toBeGreaterThanOrEqual(0);
    expect(e.movimiento).toBeLessThanOrEqual(7);
  });
});
