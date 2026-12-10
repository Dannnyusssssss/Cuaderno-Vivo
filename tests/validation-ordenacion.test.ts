// Borde de validación de los simuladores de ordenación y búsqueda (Hito 6): el
// texto de «tus datos» con los topes de cada motor (los del HTML original), el
// número que se busca y el tamaño de la tabla hash, también ante entradas hostiles.

import { describe, expect, it } from 'vitest';
import { TOPES_BUSQUEDA } from '../src/engines/busqueda.ts';
import { TOPES_CUBETAS } from '../src/engines/cubetas.ts';
import { TAMANOS_TABLA, TOPES_HASH } from '../src/engines/hash.ts';
import { ALGORITMOS_MEZCLA, pasosMezcla, TOPES_MEZCLA } from '../src/engines/mezcla.ts';
import { TOPES_BARRAS } from '../src/engines/ordenacion.ts';
import {
  MAX_CARACTERES_ENTERO,
  validarEnteroConSigno,
  validarListaEnteros,
  validarTamanoTabla,
} from '../src/lib/validation.ts';

describe('topes de los motores (los del HTML original)', () => {
  it('barras: hasta 10 números de 0 a 99', () => {
    expect(TOPES_BARRAS).toEqual({ min: 0, max: 99, maxCantidad: 10, minCantidad: 1 });
  });
  it('distribución: hasta 12 de 0 a 9; radix: hasta 10 de 0 a 999', () => {
    expect(TOPES_CUBETAS.distribucion).toEqual({ min: 0, max: 9, maxCantidad: 12, minCantidad: 1 });
    expect(TOPES_CUBETAS.radix).toEqual({ min: 0, max: 999, maxCantidad: 10, minCantidad: 1 });
  });
  it('búsqueda: hasta 14 números (con borde de −999 a 999); hash: hasta 12 claves de 0 a 999', () => {
    expect(TOPES_BUSQUEDA).toEqual({ min: -999, max: 999, maxCantidad: 14, minCantidad: 1 });
    expect(TOPES_HASH).toEqual({ min: 0, max: 999, maxCantidad: 12, minCantidad: 1 });
    expect(TAMANOS_TABLA).toEqual([5, 7, 11]);
  });
});

describe('listas con los topes de cada motor', () => {
  it('acepta lo que admite el HTML, en el borde', () => {
    expect(validarListaEnteros('99 0 50', TOPES_BARRAS)).toEqual({ ok: true, valor: [99, 0, 50] });
    expect(validarListaEnteros('1,2,3,4,5,6,7,8,9,10', TOPES_BARRAS).ok).toBe(true);
    expect(validarListaEnteros('9 9 9 9 9 9 9 9 9 9 9 9', TOPES_CUBETAS.distribucion).ok).toBe(
      true,
    );
    expect(validarListaEnteros('999 0', TOPES_CUBETAS.radix).ok).toBe(true);
    expect(validarListaEnteros('-999 999 -5', TOPES_BUSQUEDA)).toEqual({
      ok: true,
      valor: [-999, 999, -5],
    });
    expect(validarListaEnteros('0 999', TOPES_HASH).ok).toBe(true);
  });

  it.each([
    ['barras: 100', '5 100', TOPES_BARRAS],
    ['barras: 11 números', '1 2 3 4 5 6 7 8 9 10 11', TOPES_BARRAS],
    ['barras: negativo', '-1 5', TOPES_BARRAS],
    ['distribución: 10', '3 10', TOPES_CUBETAS.distribucion],
    ['distribución: 13 números', '1 1 1 1 1 1 1 1 1 1 1 1 1', TOPES_CUBETAS.distribucion],
    ['radix: 1000', '1000', TOPES_CUBETAS.radix],
    ['radix: 11 números', '1 2 3 4 5 6 7 8 9 10 11', TOPES_CUBETAS.radix],
    ['búsqueda: −1000', '-1000 3', TOPES_BUSQUEDA],
    ['búsqueda: 15 números', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15', TOPES_BUSQUEDA],
    ['hash: clave negativa', '15 -3', TOPES_HASH],
    ['hash: 13 claves', '1 2 3 4 5 6 7 8 9 10 11 12 13', TOPES_HASH],
  ] as const)('rechaza %s', (_n, texto, topes) => {
    expect(validarListaEnteros(texto, topes).ok).toBe(false);
  });
});

describe('mezcla (2.2): hasta 8 números de 0 a 99, el texto hasta el motor', () => {
  it('los topes', () => {
    expect(TOPES_MEZCLA).toEqual({ min: 0, max: 99, maxCantidad: 8, minCantidad: 1 });
  });

  it('acepta en el borde y lo validado corre en el motor', () => {
    for (const texto of ['99 0 99 0 99 0 99 0', '12, 5, 33, 7, 19, 2, 45, 8', ' 7 ', '0']) {
      const r = validarListaEnteros(texto, TOPES_MEZCLA);
      expect(r.ok, texto).toBe(true);
      if (r.ok)
        for (const alg of ALGORITMOS_MEZCLA) expect(() => pasosMezcla(alg, r.valor)).not.toThrow();
    }
  });

  it.each([
    ['9 números', '1 2 3 4 5 6 7 8 9'],
    ['un 100', '5 100'],
    ['un negativo', '-1 5'],
    ['vacío', ''],
    ['solo separadores', ' , , '],
    ['decimal', '2.5 3'],
    ['notación científica', '1e2'],
    ['hexadecimal', '0x1F'],
    ['signo más', '+5'],
    ['HTML', '<b>5</b>'],
    ['comillas', '"5"'],
    ['dígitos de ancho completo', '５ ６'],
    ['carácter de control', '5' + String.fromCharCode(0)],
    ['marca de dirección', String.fromCharCode(0x202e) + '5 6'],
    ['texto gigante', '9 '.repeat(100_000)],
    ['NaN', 'NaN'],
    ['número en vez de texto', 5],
    ['lista en vez de texto', [1, 2]],
    ['null', null],
    ['objeto', { toString: () => '1 2' }],
  ])('rechaza %s', (_n, entrada) => {
    const r = validarListaEnteros(entrada, TOPES_MEZCLA);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.length).toBeLessThan(120);
  });
});

describe('validarEnteroConSigno (el número que se busca)', () => {
  const buscar = (e: unknown) => validarEnteroConSigno(e, TOPES_BUSQUEDA.min, TOPES_BUSQUEDA.max);

  it('acepta un entero con o sin signo menos, con espacios alrededor', () => {
    expect(buscar('23')).toEqual({ ok: true, valor: 23 });
    expect(buscar(' -5 ')).toEqual({ ok: true, valor: -5 });
    expect(buscar('-999')).toEqual({ ok: true, valor: -999 });
    expect(buscar('-0')).toEqual({ ok: true, valor: 0 });
  });

  it('con mínimo 0 (hash), rechaza el signo menos', () => {
    expect(validarEnteroConSigno('-3', TOPES_HASH.min, TOPES_HASH.max).ok).toBe(false);
    expect(validarEnteroConSigno('22', TOPES_HASH.min, TOPES_HASH.max)).toEqual({
      ok: true,
      valor: 22,
    });
  });

  it.each([
    ['vacío', ''],
    ['solo espacios', '   '],
    ['dos números', '5 6'],
    ['con coma', '5,6'],
    ['fuera de rango', '1000'],
    ['fuera de rango negativo', '-1000'],
    ['largo', '1'.repeat(MAX_CARACTERES_ENTERO + 1)],
    ['gigante', '9'.repeat(100_000)],
    ['decimal', '2.5'],
    ['notación científica', '1e2'],
    ['hexadecimal', '0x1F'],
    ['signo más', '+5'],
    ['doble signo', '--5'],
    ['menos suelto', '-'],
    ['signo detrás', '5-'],
    ['dígitos árabes', '٣'],
    ['dígitos de ancho completo', '５'],
    ['carácter de control', '5' + String.fromCharCode(0)],
    ['marca de dirección', String.fromCharCode(0x202e) + '5'],
    ['espacio sin separación', String.fromCharCode(0xa0) + '5'],
    ['HTML', '<b>5</b>'],
    ['NaN', 'NaN'],
    ['número en vez de texto', 5],
    ['null', null],
    ['objeto', { toString: () => '5' }],
  ])('rechaza %s', (_n, entrada) => {
    const r = buscar(entrada);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.length).toBeLessThan(120);
  });
});

describe('validarTamanoTabla (lista blanca 5, 7, 11)', () => {
  it('acepta solo los textos de la lista', () => {
    expect(validarTamanoTabla('5', TAMANOS_TABLA)).toEqual({ ok: true, valor: 5 });
    expect(validarTamanoTabla('11', TAMANOS_TABLA)).toEqual({ ok: true, valor: 11 });
  });

  it.each([['6'], ['13'], ['07'], [' 7'], ['7.0'], ['0'], [''], ['siete'], [7], [null], [{}]])(
    'rechaza %j',
    (entrada) => {
      expect(validarTamanoTabla(entrada, TAMANOS_TABLA).ok).toBe(false);
    },
  );
});

describe('validarEnteroConSigno: más bordes', () => {
  it.each([['\n5'], ['5\n'], ['5\r'], ['\t\n']])('rechaza saltos de línea: %j', (entrada) => {
    expect(validarEnteroConSigno(entrada, -999, 999).ok).toBe(false);
  });

  it('acepta tabuladores ASCII alrededor', () => {
    expect(validarEnteroConSigno('\t7\t', -999, 999)).toEqual({ ok: true, valor: 7 });
  });

  it('con mínimo mayor que 0, rechaza lo que queda por debajo', () => {
    expect(validarEnteroConSigno('0', 1, 9).ok).toBe(false);
    expect(validarEnteroConSigno('1', 1, 9)).toEqual({ ok: true, valor: 1 });
  });

  it('el mensaje nunca repite la entrada', () => {
    for (const entrada of ['<script>alert(1)</script>', 'abcdefghijk', '1e3', '٣٣']) {
      const r = validarEnteroConSigno(entrada, -999, 999);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).not.toContain(entrada);
    }
  });
});
