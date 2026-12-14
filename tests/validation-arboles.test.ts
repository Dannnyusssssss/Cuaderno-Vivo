// Borde de validación de los simuladores de árboles (Hito 7, SECURITY.md §20.2):
// las claves con los topes del motor (hasta 12 de 0 a 99), la clave de una
// operación, el orden del árbol B (lista blanca 3 o 4) y la operación elegida
// (lista blanca), también ante entradas hostiles. Lo que pasa el borde lo
// admite el motor.

import { describe, expect, it } from 'vitest';
import { pasosAbb } from '../src/engines/abb.ts';
import { TIPOS_OPERACION, TOPES_ARBOL } from '../src/engines/arbol-comun.ts';
import { ORDENES_ARBOL_B, pasosArbolB } from '../src/engines/arbol-b.ts';
import {
  MAX_CARACTERES_LISTA,
  validarEnteroConSigno,
  validarListaEnteros,
  validarOperacionArbol,
  validarOrdenArbol,
} from '../src/lib/validation.ts';

const claves = (texto: unknown) => validarListaEnteros(texto, TOPES_ARBOL);
const clave = (texto: unknown) => validarEnteroConSigno(texto, TOPES_ARBOL.min, TOPES_ARBOL.max);

describe('topes de los árboles', () => {
  it('hasta 12 claves de 0 a 99 (T1 y T5; el HTML admitía 24 de 0 a 999)', () => {
    expect(TOPES_ARBOL).toEqual({ min: 0, max: 99, maxCantidad: 12, minCantidad: 1 });
    expect(ORDENES_ARBOL_B).toEqual([3, 4]);
  });
});

describe('claves del árbol', () => {
  it('acepta lo que admite el motor, en el borde', () => {
    expect(claves('50 30 70')).toEqual({ ok: true, valor: [50, 30, 70] });
    expect(claves('0,99')).toEqual({ ok: true, valor: [0, 99] });
    const doce = '1 2 3 4 5 6 7 8 9 10 11 12';
    const r = claves(doce);
    expect(r.ok).toBe(true);
    if (r.ok) expect(() => pasosAbb(r.valor)).not.toThrow();
    // Las repetidas pasan el borde: el motor dice en su paso que no se insertan.
    expect(claves('5 5')).toEqual({ ok: true, valor: [5, 5] });
  });

  it.each([
    ['100', '5 100'],
    ['13 claves', '1 2 3 4 5 6 7 8 9 10 11 12 13'],
    ['negativo', '-1 5'],
    ['vacío', '   '],
    ['decimal', '1.5'],
    ['exponente', '1e2'],
    ['hexadecimal', '0x10'],
    ['signo más', '+5'],
    ['HTML', '<b>5</b>'],
    ['control', '5\u00003'],
    ['U+202E', '5‮3'],
    ['U+00A0', '5 3'],
    ['U+2028', '5 3'],
    ['dígitos árabes', '٥'],
    ['ancho completo', '５'],
    ['gigante', '1 '.repeat(MAX_CARACTERES_LISTA)],
    ['no es texto', 5],
    ['lista', [5]],
    ['null', null],
  ])('rechaza %s', (_n, texto) => {
    const r = claves(texto);
    expect(r.ok).toBe(false);
    // El mensaje no repite la entrada entera (nunca un texto ajeno largo en la página).
    if (!r.ok && typeof texto === 'string') expect(r.error.length).toBeLessThan(120);
  });
});

describe('clave de una operación', () => {
  it('acepta de 0 a 99, con espacios o tabuladores ASCII alrededor', () => {
    expect(clave('0')).toEqual({ ok: true, valor: 0 });
    expect(clave(' 99\t')).toEqual({ ok: true, valor: 99 });
  });

  it.each([
    ['100', '100'],
    ['negativo', '-3'],
    ['dos números', '3 4'],
    ['U+00A0 alrededor', ' 5'],
    ['salto de línea', '5\n'],
    ['vacío', ''],
    ['letras', 'cinco'],
    ['no es texto', 5],
  ])('rechaza %s', (_n, texto) => {
    expect(clave(texto).ok).toBe(false);
  });
});

describe('orden del árbol B (lista blanca)', () => {
  it('acepta «3» y «4», y el motor también', () => {
    for (const t of ['3', '4']) {
      const r = validarOrdenArbol(t, ORDENES_ARBOL_B);
      expect(r.ok).toBe(true);
      if (r.ok) expect(() => pasosArbolB(r.valor, [1, 2, 3])).not.toThrow();
    }
  });

  it.each([['5'], ['2'], [' 3'], ['3.0'], ['03'], ['tres'], [3], [null], ['']])(
    'rechaza %j',
    (t) => {
      expect(validarOrdenArbol(t, ORDENES_ARBOL_B)).toEqual({
        ok: false,
        error: 'Elige un orden: 3 o 4.',
      });
    },
  );
});

describe('operación elegida (lista blanca)', () => {
  it('acepta las del motor', () => {
    for (const op of TIPOS_OPERACION)
      expect(validarOperacionArbol(op, TIPOS_OPERACION)).toEqual({ ok: true, valor: op });
  });

  it.each([
    ['borrar'],
    ['Insertar'],
    ['insertar '],
    ['__proto__'],
    ['constructor'],
    [''],
    [1],
    [null],
  ])('rechaza %j', (t) => {
    expect(validarOperacionArbol(t, TIPOS_OPERACION).ok).toBe(false);
  });
});
