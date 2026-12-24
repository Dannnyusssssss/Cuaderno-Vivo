// Unión de las colecciones de unidades: las de C++ salen idénticas (mismo orden y
// mismos datos) al añadir las de Estadística, y lo que filtran la ficha, el
// índice, el menú y la portada para Estructura de Datos no cambia.

import { describe, expect, it } from 'vitest';
import { progresoMateria } from '../../src/lib/progreso.ts';
import { ultimasUnidades } from '../../src/lib/unidades.ts';
import { unirUnidades, type UnidadPublicada } from '../../src/lib/unir-unidades.ts';

const dia = (d: string) => new Date(`${d}T00:00:00Z`);
const ED0: UnidadPublicada = {
  id: 'estructura-de-datos/00-bases',
  materia: 'estructura-de-datos',
  unidad: '0',
  titulo: 'Antes de empezar',
  revisado: dia('2026-12-01'),
};
const ED: UnidadPublicada[] = [
  ED0,
  {
    id: 'estructura-de-datos/1-1-tda',
    materia: 'estructura-de-datos',
    unidad: '1.1',
    titulo: 'Tipos de datos abstractos',
    revisado: dia('2026-12-06'),
  },
  {
    id: 'estructura-de-datos/1-4-pilas',
    materia: 'estructura-de-datos',
    unidad: '1.4',
    titulo: 'Pilas',
    revisado: dia('2026-12-08'),
  },
];
const EST1: UnidadPublicada = {
  id: 'estadistica/1-1',
  materia: 'estadistica',
  unidad: '1.1',
  titulo: 'Análisis exploratorio de datos',
  revisado: dia('2026-12-09'),
};

/** Lo que cada pieza compartida saca de la lista para una materia. */
function vistaDe(lista: readonly UnidadPublicada[], materia: string) {
  const deLaMateria = lista.filter((u) => u.materia === materia);
  return {
    numeros: deLaMateria.map((u) => u.unidad),
    progreso: progresoMateria(
      {
        estado: 'abierta',
        unidades: [
          { numero: '0', fueraDelSilabo: true },
          { numero: '1.1' },
          { numero: '1.4' },
          { numero: '2.1' },
        ],
      },
      deLaMateria.map((u) => ({ unidad: u.unidad })),
    ),
  };
}

describe('unirUnidades', () => {
  it('sin unidades de Estadística, la lista es exactamente la de C++', () => {
    expect(unirUnidades(ED, [])).toEqual(ED);
  });

  it('con unidades de Estadística, lo de Estructura de Datos no cambia', () => {
    const unidas = unirUnidades(ED, [EST1]);
    expect(unidas.slice(0, ED.length)).toEqual(ED);
    expect(vistaDe(unidas, 'estructura-de-datos')).toEqual(vistaDe(ED, 'estructura-de-datos'));
    expect(vistaDe(unidas, 'estadistica').numeros).toEqual(['1.1']);
  });

  it('«Últimas unidades» suma la de Estadística sin reordenar las de C++ entre sí', () => {
    const antes = ultimasUnidades(ED, 10).map((u) => u.id);
    const despues = ultimasUnidades(unirUnidades(ED, [EST1]), 10).map((u) => u.id);
    expect(despues.filter((id) => !id.startsWith('estadistica/'))).toEqual(antes);
    expect(despues[0]).toBe('estadistica/1-1');
  });

  it('una unidad o un id repetidos, o una unidad ajena en la lista de Estadística, detienen el build', () => {
    expect(() => unirUnidades(ED, [{ ...EST1, id: 'estadistica/otra' }, EST1])).toThrow(
      /dos veces/,
    );
    expect(() => unirUnidades([...ED, ED0], [])).toThrow(/dos veces/);
    expect(() => unirUnidades(ED, [{ ...EST1, id: ED0.id }])).toThrow(/id repetido/);
    expect(() =>
      unirUnidades(ED, [{ ...EST1, materia: 'estructura-de-datos', unidad: '9.9' }]),
    ).toThrow(/no es una unidad de Estadística/);
    expect(() => unirUnidades(ED, [{ ...EST1, id: '1-1' }])).toThrow(
      /no es una unidad de Estadística/,
    );
  });
});
