// Qué dibuja cada paso de la tira de búsqueda (src/lib/vista-busqueda.ts): el
// estado de cada celda en el CSS de la tira, las marcas («↑ i»; «↑» e
// «izq/med/der»; «✓ encontrado»), la línea de variables con las comparaciones,
// la descripción para el lector de pantalla y los ejemplos de las pastillas.

import { describe, expect, it } from 'vitest';
import {
  ALGORITMOS_BUSQUEDA,
  EJEMPLOS_BUSQUEDA,
  TOPES_BUSQUEDA,
  pasosBusqueda,
} from '../src/engines/busqueda.ts';
import { validarListaEnteros } from '../src/lib/validation.ts';
import {
  AVISO_COPIA_ORDENADA,
  EJEMPLOS_TIRA,
  LEYENDA_BUSQUEDA,
  estaOrdenada,
  validarDatosBusqueda,
  vistaBusqueda,
} from '../src/lib/vista-busqueda.ts';

const SIN_HTML = /<[a-z/]|&[a-z]+;/i;

/** El elemento k de la lista (desde el final si es negativo); si no está, el test falla. */
function en<T>(lista: readonly T[], k: number): T {
  const x = lista.at(k);
  if (x === undefined) throw new Error(`No hay elemento ${String(k)}.`);
  return x;
}

/** El primero que cumple; si no hay, el test falla. */
function hallar<T>(lista: readonly T[], cumple: (x: T) => boolean): T {
  const x = lista.find(cumple);
  if (x === undefined) throw new Error('No hay ninguno.');
  return x;
}

describe('vistaBusqueda: secuencial', () => {
  const pasos = pasosBusqueda('secuencial', [4, 9, 2, 7, 1], 7);

  it('la comparada se lee, las ya vistas quedan discontinuas y «↑ i» va bajo la comparada', () => {
    const v = vistaBusqueda('secuencial', en(pasos, 3), 7);
    expect(v.celdas.map((c) => c.estado)).toEqual(['hecha', 'hecha', 'lee', 'normal', 'normal']);
    expect(v.celdas.map((c) => c.marca)).toEqual([[], [], ['↑ i'], [], []]);
    expect(v.variables).toBe('i = 2 · x = 7 · comparaciones = 3');
    expect(v.descripcion).toBe('Arreglo de 5 números: 4, 9, 2, 7, 1. Marcas: i en la posición 2.');
  });

  it('el paso 0 no marca nada y cuenta 0 comparaciones', () => {
    const v = vistaBusqueda('secuencial', en(pasos, 0), 7);
    expect(v.celdas.every((c) => c.estado === 'normal' && c.marca.length === 0)).toBe(true);
    expect(v.variables).toBe('x = 7 · comparaciones = 0');
  });

  it('la encontrada: contorno de acierto y «✓ encontrado» en dos renglones', () => {
    const v = vistaBusqueda('secuencial', en(pasos, -1), 7);
    expect(v.celdas[3]).toEqual({ valor: 7, estado: 'encontrado', marca: ['✓', 'encontrado'] });
    expect(v.celdas.filter((c) => c.marca.length > 0)).toHaveLength(1);
    expect(v.variables).toBe('i = 3 · x = 7 · comparaciones = 4');
    expect(v.descripcion).toContain('Encontrado en la posición 3.');
  });

  it('si no está, todas quedan vistas, sin marcas, con n comparaciones', () => {
    const fin = en(pasosBusqueda('secuencial', [4, 9, 2], 5), -1);
    const v = vistaBusqueda('secuencial', fin, 5);
    expect(v.celdas.map((c) => c.estado)).toEqual(['hecha', 'hecha', 'hecha']);
    expect(v.celdas.every((c) => c.marca.length === 0)).toBe(true);
    expect(v.variables).toBe('x = 5 · comparaciones = 3');
    expect(v.descripcion).toBe('Arreglo de 3 números: 4, 9, 2.');
  });
});

describe('vistaBusqueda: binaria', () => {
  it('«↑» y el nombre debajo; fuera del tramo, discontinuas', () => {
    const pasos = pasosBusqueda('binaria', [2, 5, 8, 12, 16, 23, 38], 23);
    const cero = vistaBusqueda('binaria', en(pasos, 0), 23);
    expect(cero.celdas[0]?.marca).toEqual(['↑', 'izq']);
    expect(cero.celdas[6]?.marca).toEqual(['↑', 'der']);
    expect(cero.variables).toBe('izq = 0 · der = 6 · x = 23 · comparaciones = 0');
    const uno = vistaBusqueda('binaria', en(pasos, 1), 23);
    expect(uno.celdas[3]).toEqual({ valor: 12, estado: 'lee', marca: ['↑', 'med'] });
    expect(uno.variables).toBe('izq = 0 · der = 6 · med = 3 · x = 23 · comparaciones = 1');
    expect(uno.descripcion).toContain(
      'Marcas: izq en la posición 0, med en la posición 3, der en la posición 6.',
    );
    // Acierto: solo «✓ encontrado» (izq y der quedan en la línea de variables).
    const fin = vistaBusqueda('binaria', en(pasos, 2), 23);
    expect(fin.celdas.map((c) => c.estado)).toEqual([
      'hecha',
      'hecha',
      'hecha',
      'hecha',
      'normal',
      'encontrado',
      'normal',
    ]);
    expect(fin.celdas.map((c) => c.marca.join(' '))).toEqual([
      '',
      '',
      '',
      '',
      '',
      '✓ encontrado',
      '',
    ]);
    expect(fin.variables).toBe('izq = 4 · der = 6 · med = 5 · x = 23 · comparaciones = 2');
  });

  it('si coinciden, en un renglón y en el orden izq, med, der', () => {
    // [2, 5]: izq = med = 0 y der = 1; luego izq = der = med = 1.
    const pasos = pasosBusqueda('binaria', [2, 5], 6);
    expect(vistaBusqueda('binaria', en(pasos, 1), 6).celdas.map((c) => c.marca)).toEqual([
      ['↑', 'izq/med'],
      ['↑', 'der'],
    ]);
    expect(vistaBusqueda('binaria', en(pasos, 2), 6).celdas[1]?.marca).toEqual([
      '↑',
      'izq/med/der',
    ]);
    // El tramo vacío: sin marcas.
    const fin = vistaBusqueda('binaria', en(pasos, -1), 6);
    expect(fin.celdas.every((c) => c.marca.length === 0 && c.estado === 'hecha')).toBe(true);
    expect(fin.variables).toBe('x = 6 · comparaciones = 2');
  });

  it('un renglón de marca nunca pasa de 11 caracteres (izq/med/der, encontrado)', () => {
    for (const alg of ALGORITMOS_BUSQUEDA) {
      const a = Array.from({ length: 14 }, (_, k) => k * 2);
      for (let x = -1; x <= 28; x++) {
        for (const p of pasosBusqueda(alg, a, x)) {
          for (const c of vistaBusqueda(alg, p, x).celdas)
            for (const r of c.marca) expect(r.length).toBeLessThanOrEqual(11);
        }
      }
    }
  });
});

describe('textos y ejemplos', () => {
  it('ni la vista ni la leyenda traen HTML', () => {
    for (const alg of ALGORITMOS_BUSQUEDA) {
      for (const texto of LEYENDA_BUSQUEDA[alg]) expect(texto).not.toMatch(SIN_HTML);
      for (const p of pasosBusqueda(alg, [3, -1, 7, 7, 0], 7)) {
        const v = vistaBusqueda(alg, p, 7);
        expect(v.variables + v.descripcion).not.toMatch(SIN_HTML);
      }
    }
    expect(AVISO_COPIA_ORDENADA).not.toMatch(SIN_HTML);
  });

  it('el primer ejemplo es el de clase del motor y todos pasan por el borde de validación', () => {
    for (const alg of ALGORITMOS_BUSQUEDA) {
      const [primero, ...resto] = EJEMPLOS_TIRA[alg];
      expect(primero).toEqual({ nombre: 'Ejemplo de clase', ...EJEMPLOS_BUSQUEDA[alg] });
      expect(primero).toBeDefined();
      for (const e of resto.concat(primero ?? [])) {
        const r = validarListaEnteros(e.valores.join(' '), TOPES_BUSQUEDA);
        expect(r.ok, e.nombre).toBe(true);
        expect(e.buscado).toBeGreaterThanOrEqual(TOPES_BUSQUEDA.min);
        expect(e.buscado).toBeLessThanOrEqual(TOPES_BUSQUEDA.max);
        expect(() => pasosBusqueda(alg, e.valores, e.buscado)).not.toThrow();
      }
      const nombres = EJEMPLOS_TIRA[alg].map((e) => e.nombre);
      expect(new Set(nombres).size).toBe(nombres.length);
    }
  });

  it('«No está» termina en -1; «14 números» llena el tope con los extremos; «Desordenada» avisa', () => {
    for (const alg of ALGORITMOS_BUSQUEDA) {
      const no = hallar(EJEMPLOS_TIRA[alg], (e) => e.nombre === 'No está');
      expect(pasosBusqueda(alg, no.valores, no.buscado).at(-1)?.mensaje).toContain('return -1;');
      const catorce = hallar(EJEMPLOS_TIRA[alg], (e) => e.nombre === '14 números');
      expect(catorce.valores).toHaveLength(TOPES_BUSQUEDA.maxCantidad);
      expect(catorce.valores).toContain(TOPES_BUSQUEDA.min);
      expect(catorce.valores).toContain(TOPES_BUSQUEDA.max);
      expect(pasosBusqueda(alg, catorce.valores, catorce.buscado).at(-1)?.estados).toContain(
        'encontrado',
      );
    }
    const desordenada = hallar(EJEMPLOS_TIRA.binaria, (e) => e.nombre === 'Desordenada');
    expect(estaOrdenada(desordenada.valores)).toBe(false);
    // Los demás de la binaria ya vienen ordenados: no avisan.
    for (const e of EJEMPLOS_TIRA.binaria.filter((x) => x !== desordenada))
      expect(estaOrdenada(e.valores), e.nombre).toBe(true);
  });

  it('estaOrdenada: con repetidos sí, con un número sí, al revés no', () => {
    expect(estaOrdenada([1, 1, 2])).toBe(true);
    expect(estaOrdenada([5])).toBe(true);
    expect(estaOrdenada([-999, 999])).toBe(true);
    expect(estaOrdenada([2, 1])).toBe(false);
  });
});

describe('validarDatosBusqueda: el primer campo que falla, en el orden en que se ven', () => {
  it('acepta y normaliza los dos, con signo', () => {
    expect(validarDatosBusqueda(' 2  -5 8 ', ' -5 ')).toEqual({
      ok: true,
      valor: { valores: [2, -5, 8], x: -5 },
    });
  });

  it.each([
    ['lista vacía', '', '3', 'lista'],
    ['15 números', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15', '1', 'lista'],
    ['número de 4 cifras', '1000', '1', 'lista'],
    ['letras en la lista', '1 a 3', '1', 'lista'],
    ['x mayor que 999', '1 2', '1000', 'buscada'],
    ['x menor que -999', '1 2', '-1000', 'buscada'],
    ['x vacía', '1 2', '', 'buscada'],
    ['x con letras', '1 2', '2e1', 'buscada'],
    ['x con dos números', '1 2', '1 2', 'buscada'],
    ['todo mal: manda la lista', 'x', 'y', 'lista'],
  ])('%s → %s', (_n, lista, buscado, campo) => {
    const r = validarDatosBusqueda(lista, buscado);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.campo).toBe(campo);
    if (campo === 'buscada') expect(r.error).toMatch(/^Buscar x: /);
    else expect(r.error).not.toMatch(/^Buscar x: /);
    expect(r.error).not.toMatch(SIN_HTML);
  });

  it('rechaza lo que no es texto', () => {
    expect(validarDatosBusqueda(['1'], '1')).toMatchObject({ ok: false, campo: 'lista' });
    expect(validarDatosBusqueda('1', 1)).toMatchObject({ ok: false, campo: 'buscada' });
  });

  it('los topes son los del motor', () => {
    const tope = Array.from({ length: TOPES_BUSQUEDA.maxCantidad }, () => TOPES_BUSQUEDA.max);
    expect(validarDatosBusqueda(tope.join(' '), String(TOPES_BUSQUEDA.min)).ok).toBe(true);
    expect(validarDatosBusqueda([...tope, 1].join(' '), '1')).toMatchObject({ campo: 'lista' });
  });
});
