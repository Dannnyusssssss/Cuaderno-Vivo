import { describe, expect, it } from 'vitest';
import {
  MAX_CARACTERES_LISTA,
  enteroEnRango,
  unoDe,
  validarListaEnteros,
} from '../src/lib/validation.ts';

const ORDENAMIENTO = { min: 0, max: 99, maxCantidad: 12 } as const;

describe('validarListaEnteros', () => {
  it.each([
    ['5, 3, 8', [5, 3, 8]],
    ['5 3 8', [5, 3, 8]],
    ['  5,3 ,  8  ', [5, 3, 8]],
    ['0', [0]],
    ['99', [99]],
    ['7, 7, 7', [7, 7, 7]],
    ['1,2,3,4,5,6,7,8,9,10,11,12', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]],
  ])('acepta «%s»', (entrada, esperado) => {
    expect(validarListaEnteros(entrada, ORDENAMIENTO)).toEqual({ ok: true, valor: esperado });
  });

  it('acepta negativos cuando el rango los admite', () => {
    expect(validarListaEnteros('-5, 0, 5', { min: -10, max: 10, maxCantidad: 5 })).toEqual({
      ok: true,
      valor: [-5, 0, 5],
    });
  });

  it('acepta una lista vacía solo si minCantidad es 0', () => {
    expect(validarListaEnteros('', { ...ORDENAMIENTO, minCantidad: 0 })).toEqual({
      ok: true,
      valor: [],
    });
    expect(validarListaEnteros('', ORDENAMIENTO).ok).toBe(false);
  });

  it('da mensajes en lenguaje humano', () => {
    const r = validarListaEnteros('5, 300', ORDENAMIENTO);
    expect(r).toEqual({ ok: false, error: '300 está fuera del rango: usa números de 0 a 99.' });
  });

  it('convierte -0 en 0 cuando el rango admite negativos', () => {
    const r = validarListaEnteros('-0, 3', { min: -10, max: 10, maxCantidad: 5 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(Object.is(r.valor[0], 0)).toBe(true);
    }
  });

  it('recorta en el mensaje los fragmentos largos de la entrada', () => {
    const r = validarListaEnteros('1'.repeat(150), ORDENAMIENTO);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.length).toBeLessThan(60);
    }
  });

  it('rechaza opciones mal configuradas (error del programador)', () => {
    expect(() => validarListaEnteros('1', { min: 10, max: 0, maxCantidad: 3 })).toThrow();
    expect(() => validarListaEnteros('1', { min: 0, max: 9, maxCantidad: 2.5 })).toThrow();
  });
});

// SECURITY.md §14: entradas hostiles. Todas se rechazan sin romper nada.
describe('validarListaEnteros ante entradas hostiles', () => {
  const hostiles: [string, unknown][] = [
    ['vacío', ''],
    ['solo espacios', '   '],
    ['solo comas', ',,,'],
    ['gigante (más de 1 MB)', '1,'.repeat(600_000)],
    ['justo por encima del tope', '1'.repeat(MAX_CARACTERES_LISTA + 1)],
    ['caracteres de control', '1,' + String.fromCharCode(0) + ',2'],
    ['separador de línea Unicode', '1' + String.fromCharCode(0x2028) + '2'],
    ['espacio sin separación', '1' + String.fromCharCode(0xa0) + '2'],
    ['tabulador vertical', '1' + String.fromCharCode(0x0b) + '2'],
    ['emoji', '1, 😀, 2'],
    ['HTML con script', '<script>alert(1)</script>'],
    ['HTML con img onerror', '<img src=x onerror=alert(1)>'],
    ['SQL', "' OR 1=1 --"],
    ['ruta', '../../etc/passwd'],
    ['fuera de rango por arriba', '100'],
    ['negativo con mínimo 0', '-1'],
    ['menos cero con mínimo 0', '-0'],
    ['decimal', '3.5'],
    ['notación científica', '1e3'],
    ['hexadecimal', '0x10'],
    ['signo más', '+5'],
    ['doble signo', '--5'],
    ['menos suelto', '-'],
    ['dígitos árabes', '٣'],
    ['dígitos de ancho completo', '５'],
    ['NaN', 'NaN'],
    ['Infinity', 'Infinity'],
    ['número enorme', '9999999999999999999'],
    ['demasiados valores', '1,2,3,4,5,6,7,8,9,10,11,12,13'],
    ['número en vez de texto', 5],
    ['null', null],
    ['undefined', undefined],
    ['arreglo', [1, 2, 3]],
    ['objeto', { toString: () => '1,2' }],
  ];

  it.each(hostiles)('rechaza %s', (_nombre, entrada) => {
    const resultado = validarListaEnteros(entrada, ORDENAMIENTO);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.length).toBeGreaterThan(0);
      expect(resultado.error.length).toBeLessThan(120);
    }
  });

  it('no repite en el mensaje textos largos de la entrada', () => {
    const resultado = validarListaEnteros('1'.repeat(MAX_CARACTERES_LISTA + 1), ORDENAMIENTO);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error).not.toContain('1'.repeat(20));
    }
  });
});

describe('validadores combinables', () => {
  it('unoDe acepta solo los valores de la lista', () => {
    const modo = unoDe(['completo', 'esencial', 'repaso'] as const);
    expect(modo('esencial')).toEqual({ ok: true, valor: 'esencial' });
    expect(modo('otro').ok).toBe(false);
    expect(modo(undefined).ok).toBe(false);
    expect(modo({ valueOf: () => 'completo' }).ok).toBe(false);
  });

  it('enteroEnRango rechaza no enteros, NaN e inseguros', () => {
    const caja = enteroEnRango(1, 3);
    expect(caja(2)).toEqual({ ok: true, valor: 2 });
    for (const malo of [0, 4, 1.5, Number.NaN, Infinity, '2', null, 2 ** 60]) {
      expect(caja(malo).ok).toBe(false);
    }
  });
});
