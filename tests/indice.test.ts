// Índice del cuaderno abierto: estados, rutas y números de unidad.

import { describe, expect, it } from 'vitest';
import { indiceDeMateria, rutaUnidad, slugUnidad, textoEstadoUnidad } from '../src/lib/indice.ts';

const UNIDADES = [
  {
    numero: '0',
    titulo: 'Antes de empezar',
    fueraDelSilabo: true as const,
    subtemas: [{ numero: '0.1', titulo: 'Cómo se compila C++' }],
  },
  { numero: '1.1', titulo: 'TDA', subtemas: [{ numero: '1.1.1', titulo: 'Uso de TDA' }] },
  { numero: '2.5', titulo: 'Grafos', subtemas: [{ numero: '2.5.1', titulo: 'Representación' }] },
];

describe('slugUnidad y rutaUnidad', () => {
  it('cambia el punto por un guion', () => {
    expect(slugUnidad('0')).toBe('0');
    expect(slugUnidad('1.1')).toBe('1-1');
    expect(slugUnidad('2.15')).toBe('2-15');
    expect(rutaUnidad('estructura-de-datos', '1.3')).toBe('materias/estructura-de-datos/1-3/');
  });

  it.each(['', '1.', '.1', '1.1.1', '01', '1.0', 'a', '1/1', '../1', '1.1 '])(
    'rechaza el número «%s»',
    (n) => {
      expect(() => slugUnidad(n)).toThrow(/no válido/);
    },
  );

  it.each(['', 'Estructura', '../x', 'a/b', '-a', 'a--b'])('rechaza la materia «%s»', (m) => {
    expect(() => rutaUnidad(m, '1.1')).toThrow(/materia no válida/);
  });
});

describe('indiceDeMateria', () => {
  it('sin unidades publicadas: todas en preparación y sin ruta', () => {
    const indice = indiceDeMateria('estructura-de-datos', UNIDADES, []);
    expect(indice.map((e) => e.estado)).toEqual([
      'en-preparacion',
      'en-preparacion',
      'en-preparacion',
    ]);
    expect(indice.every((e) => e.ruta === undefined)).toBe(true);
  });

  it('marca las publicadas con su ruta y conserva el orden del sílabo', () => {
    const indice = indiceDeMateria('estructura-de-datos', UNIDADES, ['2.5', '0']);
    expect(indice.map((e) => [e.numero, e.estado, e.ruta])).toEqual([
      ['0', 'publicada', 'materias/estructura-de-datos/0/'],
      ['1.1', 'en-preparacion', undefined],
      ['2.5', 'publicada', 'materias/estructura-de-datos/2-5/'],
    ]);
    expect(indice[0]?.fueraDelSilabo).toBe(true);
    expect(indice[1]?.fueraDelSilabo).toBe(false);
    expect(indice[1]?.slug).toBe('1-1');
  });

  it('una unidad publicada fuera del sílabo detiene el build', () => {
    expect(() => indiceDeMateria('estructura-de-datos', UNIDADES, ['3.1'])).toThrow(
      /no está en el sílabo/,
    );
  });

  it('textos de estado', () => {
    expect(textoEstadoUnidad('publicada')).toBe('Publicada');
    expect(textoEstadoUnidad('en-preparacion')).toBe('En preparación');
  });
});
