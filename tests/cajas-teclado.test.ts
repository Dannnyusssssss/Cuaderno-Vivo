// Plugin cajas-teclado: las cajas del Markdown que se desplazan por dentro
// reciben foco. El resultado en las páginas lo comprueba tests/dist/codigo-teoria.test.ts.

import { describe, expect, it, vi } from 'vitest';
import { cajasTeclado } from '../src/integraciones/cajas-teclado.ts';

const visitar = cajasTeclado.element.visit as unknown as (nodo: unknown, ctx: unknown) => void;
const propiedades = (tagName: string): unknown[][] => {
  const setProperty = vi.fn();
  visitar({ type: 'element', tagName, properties: {} }, { setProperty });
  return setProperty.mock.calls.map((c: unknown[]) => c.slice(1));
};

describe('plugin cajas-teclado', () => {
  it('solo mira los bloques de código y las tablas', () => {
    expect(cajasTeclado.element.filter).toEqual(['pre', 'table']);
  });

  it('un bloque de código queda en el orden del Tab, con papel y nombre', () => {
    expect(propiedades('pre')).toEqual([
      ['tabIndex', 0],
      ['role', 'group'],
      ['ariaLabel', 'Código'],
    ]);
  });

  it('una tabla solo recibe el foco: no pierde su papel de tabla', () => {
    expect(propiedades('table')).toEqual([['tabIndex', 0]]);
  });
});
