// La caja del código del simulador sigue la línea activa (Hito 3.3 A1): cuánto
// desplazarla, con la lógica pura que usa la isla (la isla solo mide y aplica).

import { describe, expect, it } from 'vitest';
import { desplazamientoParaLinea } from '../src/lib/seguir-linea.ts';

const CAJA = { altoCaja: 300 };

describe('desplazamientoParaLinea', () => {
  it('no mueve la caja si la línea ya se ve entera', () => {
    expect(desplazamientoParaLinea({ arriba: 100, alto: 20, desplazada: 0, ...CAJA })).toBeNull();
    // Justo en los bordes también cuenta como visible.
    expect(desplazamientoParaLinea({ arriba: 0, alto: 20, desplazada: 0, ...CAJA })).toBeNull();
    expect(desplazamientoParaLinea({ arriba: 280, alto: 20, desplazada: 0, ...CAJA })).toBeNull();
  });

  it('una línea por debajo queda a un tercio del borde superior', () => {
    expect(desplazamientoParaLinea({ arriba: 500, alto: 20, desplazada: 0, ...CAJA })).toBe(400);
    // Asomada a medias por abajo: también se mueve.
    expect(desplazamientoParaLinea({ arriba: 290, alto: 20, desplazada: 0, ...CAJA })).toBe(190);
  });

  it('una línea por encima (al volver atrás) también, sin pasar de 0', () => {
    expect(desplazamientoParaLinea({ arriba: 50, alto: 20, desplazada: 400, ...CAJA })).toBe(0);
    expect(desplazamientoParaLinea({ arriba: 300, alto: 20, desplazada: 400, ...CAJA })).toBe(200);
  });

  it('con medidas raras no mueve nada (caja oculta, NaN, infinito)', () => {
    expect(
      desplazamientoParaLinea({ arriba: 500, alto: 20, desplazada: 0, altoCaja: 0 }),
    ).toBeNull();
    expect(
      desplazamientoParaLinea({ arriba: Number.NaN, alto: 20, desplazada: 0, ...CAJA }),
    ).toBeNull();
    expect(
      desplazamientoParaLinea({ arriba: 10, alto: Infinity, desplazada: 0, ...CAJA }),
    ).toBeNull();
  });
});
