import { describe, expect, it } from 'vitest';
import { ultimasUnidades } from '../src/lib/unidades.ts';

const u = (id: string, fecha: string, titulo = id) => ({
  id,
  materia: 'estructura-de-datos',
  titulo,
  revisado: new Date(`${fecha}T00:00:00Z`),
});

describe('ultimasUnidades', () => {
  it('sin unidades devuelve una lista vacía', () => {
    expect(ultimasUnidades([])).toEqual([]);
  });

  it('ordena de la revisión más nueva a la más vieja y se queda con 3', () => {
    const lista = [
      u('a', '2026-09-01'),
      u('b', '2026-11-20'),
      u('c', '2026-10-05'),
      u('d', '2026-11-01'),
    ];
    expect(ultimasUnidades(lista).map((x) => x.id)).toEqual(['b', 'd', 'c']);
  });

  it('a igual fecha desempata por título y luego por id (orden estable)', () => {
    const lista = [
      u('z', '2026-11-01', 'Pilas'),
      u('y', '2026-11-01', 'Listas'),
      u('x', '2026-11-01', 'Listas'),
    ];
    expect(ultimasUnidades(lista).map((x) => x.id)).toEqual(['x', 'y', 'z']);
  });

  it('no modifica la lista original', () => {
    const lista = [u('a', '2026-01-01'), u('b', '2026-02-01')];
    ultimasUnidades(lista);
    expect(lista.map((x) => x.id)).toEqual(['a', 'b']);
  });

  it.each([-1, 1.5, Number.NaN])('rechaza una cantidad no válida (%s)', (cantidad) => {
    expect(() => ultimasUnidades([], cantidad)).toThrow(/cantidad no válida/);
  });
});
