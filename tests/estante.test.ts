// Textos del estante.

import { describe, expect, it } from 'vitest';
import {
  LIBROS_VISIBLES_AL_CARGAR,
  ordinalSemestre,
  prioridadDelLibro,
  textoAccesibleCuaderno,
  textoEstado,
} from '../src/lib/estante.ts';

describe('ordinalSemestre', () => {
  it('devuelve los ordinales de 1 a 10', () => {
    const esperado = [
      '1.er semestre',
      '2.º semestre',
      '3.er semestre',
      '4.º semestre',
      '5.º semestre',
      '6.º semestre',
      '7.º semestre',
      '8.º semestre',
      '9.º semestre',
      '10.º semestre',
    ];
    esperado.forEach((texto, i) => {
      expect(ordinalSemestre(i + 1)).toBe(texto);
    });
  });

  it('rechaza valores fuera de rango o no enteros', () => {
    for (const malo of [0, 11, 2.5, Number.NaN]) {
      expect(() => ordinalSemestre(malo)).toThrow();
    }
  });
});

describe('textoEstado', () => {
  it('traduce los estados', () => {
    expect(textoEstado('abierta')).toBe('disponible');
    expect(textoEstado('en-preparacion')).toBe('en preparación');
  });
});

describe('textoAccesibleCuaderno', () => {
  it('arma el texto exacto', () => {
    expect(
      textoAccesibleCuaderno({
        nombre: 'Estructura de Datos',
        areaNombre: 'Computación',
        semestre: 3,
        estado: 'abierta',
      }),
    ).toBe('Estructura de Datos. Computación, 3.er semestre, disponible.');
  });
});

describe('prioridadDelLibro', () => {
  it('da prioridad alta solo al primer libro (el LCP en el celular)', () => {
    expect(prioridadDelLibro(0)).toBe('alta');
    expect(prioridadDelLibro(1)).toBe('normal');
  });

  it('difiere los libros que quedan fuera de la primera vista', () => {
    expect(prioridadDelLibro(LIBROS_VISIBLES_AL_CARGAR)).toBe('diferida');
    expect(prioridadDelLibro(39)).toBe('diferida');
  });

  it('rechaza posiciones inválidas', () => {
    for (const i of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => prioridadDelLibro(i)).toThrow(/inválida/);
    }
  });
});
