// Avance de la visita en el índice de subtemas (src/lib/avance-indice.ts).

import { describe, expect, it } from 'vitest';
import {
  LINEA_ACTUAL,
  SEGUNDOS_PARA_VISTO,
  cuentaComoVisto,
  desplazamientoParaVer,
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

describe('secciones fijas en el seguimiento (Hito 5 P2)', () => {
  it('«Vas por» dice el nombre de la sección cuando la actual es una sección', () => {
    expect(textoDonde(['0.1', '0.2', 'Errores típicos', 'Práctica'], 3)).toBe('Vas por Práctica');
    expect(textoDonde(['0.1', '0.2', 'Errores típicos'], 1)).toBe('Vas por 0.2');
  });
});

describe('entrada actual a la vista dentro del índice', () => {
  const caja = { arriba: 100, abajo: 700 };

  it('no desplaza si la entrada ya se ve con su aire', () => {
    expect(desplazamientoParaVer({ arriba: 300, abajo: 344 }, caja)).toBe(0);
    expect(desplazamientoParaVer({ arriba: 124, abajo: 168 }, caja)).toBe(0);
    expect(desplazamientoParaVer({ arriba: 632, abajo: 676 }, caja)).toBe(0);
  });

  it('baja lo justo si la entrada queda por debajo', () => {
    expect(desplazamientoParaVer({ arriba: 800, abajo: 844 }, caja)).toBe(844 - 676);
  });

  it('sube lo justo si la entrada queda por encima', () => {
    expect(desplazamientoParaVer({ arriba: 40, abajo: 84 }, caja)).toBe(40 - 124);
  });

  it('si la entrada no cabe, manda su borde de arriba', () => {
    expect(desplazamientoParaVer({ arriba: 300, abajo: 1000 }, caja)).toBe(300 - 124);
  });

  it('el margen es configurable', () => {
    expect(desplazamientoParaVer({ arriba: 105, abajo: 140 }, caja, 0)).toBe(0);
    expect(desplazamientoParaVer({ arriba: 105, abajo: 140 }, caja, 10)).toBe(-5);
  });
});

describe('solo los subtemas cuentan como vistos (las secciones solo se siguen)', () => {
  it('cuenta los índices de subtema y nada más', () => {
    expect(cuentaComoVisto(0, 7)).toBe(true);
    expect(cuentaComoVisto(6, 7)).toBe(true);
    expect(cuentaComoVisto(7, 7)).toBe(false); // la primera sección
    expect(cuentaComoVisto(11, 7)).toBe(false); // la última sección
    expect(cuentaComoVisto(-1, 7)).toBe(false); // aún sin empezar
    expect(cuentaComoVisto(-2, 7)).toBe(false); // valor inicial de la isla
    expect(cuentaComoVisto(0, 0)).toBe(false);
    expect(cuentaComoVisto(1.5, 7)).toBe(false);
  });

  it('con subtemas y secciones mezclados, la actual sigue el orden del documento', () => {
    // 3 subtemas, luego 5 secciones; En papel y Práctica ocultas por Esencial (null).
    const tops = [-2000, -900, -300, -100, null, null, 150, 900];
    const actual = subtemaActual(tops, 280);
    expect(actual).toBe(6); // Recordar
    expect(cuentaComoVisto(actual, 3)).toBe(false);
    expect(
      textoDonde(
        [
          '1.3.1',
          '1.3.2',
          '1.3.3',
          'Errores típicos',
          'En papel',
          'Práctica',
          'Recordar',
          'Tarjetas',
        ],
        actual,
      ),
    ).toBe('Vas por Recordar');
  });
});
