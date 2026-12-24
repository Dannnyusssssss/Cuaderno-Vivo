import { describe, expect, it } from 'vitest';
import { ramasValidas, totales } from '../../src/lib/estadistica/arbol.ts';

const hojas = (p: number) => [
  { evento: 'E', p },
  { evento: 'E′', p: 1 - p },
];
const RAMAS = [
  { evento: 'A', p: 0.5, hojas: hojas(0.01) },
  { evento: 'B', p: 0.3, hojas: hojas(0.03) },
  { evento: 'C', p: 0.2, hojas: hojas(0.08) },
];

describe('árbol de probabilidad', () => {
  it('multiplica los caminos y suma la probabilidad total', () => {
    const ramas = ramasValidas(RAMAS);
    expect(ramas[2]?.hojas[0]?.camino).toBeCloseTo(0.016, 12);
    const [error, bien] = totales(ramas);
    expect(error?.p).toBeCloseTo(0.03, 12);
    expect((error?.p ?? 0) + (bien?.p ?? 0)).toBeCloseTo(1, 12);
  });

  it.each([
    ['una sola rama', RAMAS.slice(0, 1)],
    ['previos que no suman 1', RAMAS.slice(0, 2)],
    [
      'hojas que no suman 1',
      [
        { evento: 'A', p: 0.5, hojas: [hojas(0.1)[0], hojas(0.1)[0]] },
        { evento: 'B', p: 0.5, hojas: hojas(0.1) },
      ],
    ],
    [
      'probabilidad fuera de rango',
      [
        { ...RAMAS[0], p: 1.2 },
        { ...RAMAS[1], p: -0.2 },
      ],
    ],
    ['campo desconocido', [{ ...RAMAS[0], extra: 1 }, RAMAS[1], RAMAS[2]]],
    ['algo que no es una lista', 'ramas'],
    [
      'ramas con eventos posteriores distintos',
      [
        { evento: 'A', p: 0.5, hojas: hojas(0.1) },
        {
          evento: 'B',
          p: 0.5,
          hojas: [
            { evento: 'E', p: 0.1 },
            { evento: 'G', p: 0.9 },
          ],
        },
      ],
    ],
    [
      'un evento previo repetido',
      [
        { evento: 'A', p: 0.5, hojas: hojas(0.1) },
        { evento: 'A', p: 0.5, hojas: hojas(0.2) },
      ],
    ],
    [
      'un evento posterior repetido',
      ['A', 'B'].map((evento) => ({
        evento,
        p: 0.5,
        hojas: [
          { evento: 'E', p: 0.5 },
          { evento: 'E', p: 0.5 },
        ],
      })),
    ],
  ])('rechaza %s', (_caso, valor) => {
    expect(() => ramasValidas(valor)).toThrow(/ArbolProbabilidad/);
  });
});
