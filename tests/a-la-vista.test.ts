import { describe, expect, it } from 'vitest';
import { estaALaVista } from '../src/lib/a-la-vista.ts';

// Estado inicial de la isla del resaltador: lo que se ve al cargar queda pintado.
describe('estaALaVista', () => {
  const ALTO = 800;

  it.each([
    ['en el centro', { top: 300, bottom: 330 }, true],
    ['en el 15 % inferior (antes quedaba pendiente)', { top: 760, bottom: 790 }, true],
    ['cortado por abajo', { top: 790, bottom: 820 }, true],
    ['cortado por arriba', { top: -10, bottom: 20 }, true],
    ['justo debajo', { top: 800, bottom: 830 }, false],
    ['más abajo', { top: 2000, bottom: 2030 }, false],
    ['justo encima', { top: -30, bottom: 0 }, false],
  ])('%s', (_caso, rect, esperado) => {
    expect(estaALaVista(rect, ALTO)).toBe(esperado);
  });
});
