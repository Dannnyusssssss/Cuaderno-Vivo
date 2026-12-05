// Avance de la visita en el índice de subtemas (src/lib/avance-indice.ts).

import { describe, expect, it } from 'vitest';
import {
  LINEA_ACTUAL,
  SEGUNDOS_PARA_VISTO,
  fraccion,
  subtemaActual,
  textoCuenta,
  textoDonde,
} from '../src/lib/avance-indice.ts';

describe('subtema actual', () => {
  it('es el último título que ya pasó la línea', () => {
    expect(subtemaActual([-900, -200, 150, 600], 280)).toBe(2);
    expect(subtemaActual([-900, -200, 290, 600], 280)).toBe(1);
  });

  it('el título justo en la línea ya cuenta', () => {
    expect(subtemaActual([100, 280, 900], 280)).toBe(1);
  });

  it('antes del primero, ninguno (-1)', () => {
    expect(subtemaActual([400, 900], 280)).toBe(-1);
    expect(subtemaActual([], 280)).toBe(-1);
  });

  it('un título oculto por el modo (null) no cuenta', () => {
    expect(subtemaActual([-500, null, null, 900], 280)).toBe(0);
    expect(subtemaActual([null, null], 280)).toBe(-1);
  });
});

describe('textos del avance', () => {
  const numeros = ['0.1', '0.2', '0.3'];

  it('dice dónde estás o que aún no empiezas', () => {
    expect(textoDonde(numeros, 1)).toBe('Vas por 0.2');
    expect(textoDonde(numeros, -1)).toBe('Aún sin empezar');
    expect(textoDonde(numeros, 7)).toBe('Aún sin empezar');
  });

  it('cuenta los vistos de esta visita', () => {
    expect(textoCuenta(3, 7)).toBe('3 de 7 vistos en esta visita');
    expect(textoCuenta(0, 7)).toBe('0 de 7 vistos en esta visita');
  });

  it('la barra va de 0 a 1 y no divide por cero', () => {
    expect(fraccion(3, 6)).toBe(0.5);
    expect(fraccion(0, 0)).toBe(0);
    expect(fraccion(9, 6)).toBe(1);
  });

  it('valores acordados: la línea al 35 % de la ventana y 8 s seguidos para «visto»', () => {
    expect(LINEA_ACTUAL).toBe(0.35);
    expect(SEGUNDOS_PARA_VISTO).toBe(8);
  });
});
