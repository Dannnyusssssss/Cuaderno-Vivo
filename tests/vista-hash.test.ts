// Lo que dibuja la tabla hash en cada paso (src/lib/vista-hash.ts): estados de la
// casilla, el nodo o la clave del paso, la prueba escrita en las casillas ya
// probadas, «✓ encontrado», el factor de carga y los ejemplos. Lo comparten el
// build y la isla, así que basta probarlo aquí.

import { describe, expect, it } from 'vitest';
import {
  EJEMPLO_HASH,
  METODOS_HASH,
  TAMANOS_TABLA,
  TOPES_HASH,
  pasosHash,
  type PasoHash,
} from '../src/engines/hash.ts';
import {
  EJEMPLOS_HASH,
  LEYENDA_HASH,
  avisoHash,
  factorDeCarga,
  validarDatosHash,
  vistaHash,
  type CasillaVista,
} from '../src/lib/vista-hash.ts';

const SIN_HTML = /<[a-z/]|&[a-z]+;/i;

/** El paso k, o falla el test (sin aserciones no nulas). */
function en(pasos: readonly PasoHash[], k: number): PasoHash {
  const p = pasos.at(k);
  if (p === undefined) throw new Error(`Sin paso ${String(k)}`);
  return p;
}

function hallar(pasos: readonly PasoHash[], f: (p: PasoHash) => boolean): PasoHash {
  const p = pasos.find(f);
  if (p === undefined) throw new Error('Sin el paso buscado');
  return p;
}

const casilla = (casillas: readonly CasillaVista[], k: number): CasillaVista => {
  const c = casillas[k];
  if (c === undefined) throw new Error(`Sin casilla ${String(k)}`);
  return c;
};

const { claves, m, buscada } = EJEMPLO_HASH;

describe('vista de la tabla hash', () => {
  it('siempre todas las casillas, con su número', () => {
    for (const metodo of METODOS_HASH) {
      for (const t of TAMANOS_TABLA) {
        for (const p of pasosHash(metodo, t, [1, 2, 3], 2)) {
          const v = vistaHash(metodo, p, t);
          expect(v.casillas.map((c) => c.numero)).toEqual(Array.from({ length: t }, (_, k) => k));
        }
      }
    }
  });

  it('paso 0: tabla vacía, sin casilla del paso ni notas, y α = 0', () => {
    for (const metodo of METODOS_HASH) {
      const v = vistaHash(metodo, en(pasosHash(metodo, m, claves, buscada), 0), m);
      expect(v.casillas.every((c) => c.estado === 'normal' && c.nodos.length === 0)).toBe(true);
      expect(v.casillas.every((c) => c.nota === null)).toBe(true);
      expect(v.variables).toBe('n = 0 · m = 7 · α = n / m = 0 / 7 = 0');
    }
  });

  it('encadenamiento: el nodo que entra por la cabeza va resaltado', () => {
    const pasos = pasosHash('encadenamiento', m, claves, buscada);
    // 22 % 7 = 1: queda 22 → 8 → 15 y el 22 es el nodo del paso.
    const v = vistaHash(
      'encadenamiento',
      hallar(pasos, (p) => p.linea === 'enlaza' && p.listas[1]?.[0] === 22),
      m,
    );
    const c = casilla(v.casillas, 1);
    expect(c.estado).toBe('activa');
    expect(c.nodos).toEqual([
      { valor: 22, marca: 'paso' },
      { valor: 8, marca: null },
      { valor: 15, marca: null },
    ]);
    expect(v.casillas.filter((x) => x.estado !== 'normal')).toHaveLength(1);
  });

  it('encadenamiento: la encontrada lleva su marca y «✓ encontrado»; el resto, nada', () => {
    const v = vistaHash('encadenamiento', en(pasosHash('encadenamiento', m, claves, 8), -1), m);
    const c = casilla(v.casillas, 1);
    expect(c.nodos.map((n) => n.marca)).toEqual([null, 'encontrado', null]);
    expect(c.nota).toBe('✓ encontrado');
    expect(v.casillas.filter((x) => x.nota !== null)).toHaveLength(1);
    expect(v.descripcion).toContain('Encontrada en la casilla 1.');
  });

  it('sondeo: «libre», la clave del paso y la prueba escrita en las ya probadas', () => {
    const pasos = pasosHash('sondeo', m, claves, buscada);
    // Se guarda el 12 en la 0 tras probar la 5 y la 6.
    const v = vistaHash(
      'sondeo',
      hallar(pasos, (p) => p.linea === 'guarda' && p.activa === 0),
      m,
    );
    expect(casilla(v.casillas, 0)).toEqual({
      numero: 0,
      estado: 'activa',
      nodos: [{ valor: 12, marca: 'paso' }],
      nota: null,
    });
    expect(casilla(v.casillas, 5)).toMatchObject({
      estado: 'probada',
      nota: '1.ª prueba · ocupada',
    });
    expect(casilla(v.casillas, 6)).toMatchObject({
      estado: 'probada',
      nota: '2.ª prueba · ocupada',
    });
    expect(casilla(v.casillas, 4)).toEqual({ numero: 4, estado: 'normal', nodos: [], nota: null });
    expect(v.descripcion).toContain('Ya probadas: 5, 6.');
  });

  it('sondeo: al buscar, la prueba dice «no es»; la encontrada, «✓ encontrado»', () => {
    const v = vistaHash('sondeo', en(pasosHash('sondeo', m, claves, buscada), -1), m);
    expect(casilla(v.casillas, 1).nota).toBe('1.ª prueba · no es');
    expect(casilla(v.casillas, 2).nota).toBe('2.ª prueba · no es');
    expect(casilla(v.casillas, 3)).toMatchObject({
      estado: 'activa',
      nodos: [{ valor: 22, marca: 'encontrado' }],
      nota: '✓ encontrado',
    });
  });

  it('sondeo: tabla llena, todas probadas y ninguna del paso', () => {
    const pasos = pasosHash('sondeo', 5, [0, 5, 10, 15, 20, 25], 3);
    const v = vistaHash(
      'sondeo',
      hallar(pasos, (p) => p.linea === 'llena'),
      5,
    );
    expect(v.casillas.map((c) => c.estado)).toEqual(Array.from({ length: 5 }, () => 'probada'));
    expect(v.casillas.map((c) => c.nota)).toEqual([
      '1.ª prueba · ocupada',
      '2.ª prueba · ocupada',
      '3.ª prueba · ocupada',
      '4.ª prueba · ocupada',
      '5.ª prueba · ocupada',
    ]);
    expect(v.variables).toBe('n = 5 · m = 5 · α = n / m = 5 / 5 = 1');
  });

  it('el nodo marcado es siempre el del paso, en la casilla del paso', () => {
    for (const metodo of METODOS_HASH) {
      for (const e of EJEMPLOS_HASH[metodo]) {
        for (const p of pasosHash(metodo, e.m, e.claves, e.buscada)) {
          const v = vistaHash(metodo, p, e.m);
          const marcados = v.casillas.flatMap((c) =>
            c.nodos.flatMap((n, i) => (n.marca === null ? [] : [[c.numero, i]])),
          );
          expect(marcados).toEqual(
            p.nodo === null || p.activa === null ? [] : [[p.activa, p.nodo]],
          );
          for (const c of v.casillas) {
            expect(c.nota ?? '').not.toMatch(SIN_HTML);
          }
          expect(v.descripcion).not.toMatch(SIN_HTML);
        }
      }
    }
  });

  it('en el último paso de una búsqueda con acierto, el valor marcado es la clave buscada', () => {
    for (const metodo of METODOS_HASH) {
      for (const x of claves) {
        const v = vistaHash(metodo, en(pasosHash(metodo, m, claves, x), -1), m);
        const marcados = v.casillas.flatMap((c) => c.nodos.filter((n) => n.marca !== null));
        expect(marcados, `${metodo} x = ${String(x)}`).toEqual([{ valor: x, marca: 'encontrado' }]);
      }
    }
  });

  it('el factor de carga cuenta las claves guardadas (con encadenamiento pasa de 1)', () => {
    const doce = EJEMPLOS_HASH.encadenamiento[2];
    expect(doce?.nombre).toBe('12 en una casilla');
    const fin = en(pasosHash('encadenamiento', 5, doce?.claves ?? [], 1), -1);
    expect(vistaHash('encadenamiento', fin, 5).variables).toBe(
      'n = 12 · m = 5 · α = n / m = 12 / 5 = 2,4',
    );
    const clase = en(pasosHash('sondeo', m, claves, buscada), -1);
    expect(vistaHash('sondeo', clase, m).variables).toBe(
      'n = 6 · m = 7 · α = n / m = 6 / 7 ≈ 0,86',
    );
  });

  it('factorDeCarga: dos decimales con coma, «=» solo si es exacto', () => {
    for (const t of TAMANOS_TABLA) {
      for (let n = 0; n <= TOPES_HASH.maxCantidad; n++) {
        const texto = factorDeCarga(n, t);
        expect(texto).toMatch(/^α = n \/ m = \d+ \/ \d+ [=≈] \d+(,\d{1,2})?$/);
        const valor = Number(texto.slice(texto.lastIndexOf(' ') + 1).replace(',', '.'));
        expect(Math.abs(valor - n / t)).toBeLessThanOrEqual(0.005 + 1e-9);
        expect(texto.includes(' = ' + texto.slice(texto.lastIndexOf(' ') + 1))).toBe(
          valor * t === n,
        );
      }
    }
    expect(factorDeCarga(3, 11)).toBe('α = n / m = 3 / 11 ≈ 0,27');
    expect(factorDeCarga(1, 5)).toBe('α = n / m = 1 / 5 = 0,2');
  });

  it('avisa solo con sondeo y más claves que casillas', () => {
    expect(avisoHash('sondeo', 5, [0, 5, 10, 15, 20, 25])).toBe(
      'Hay 6 claves y m = 5 casillas: con sondeo lineal la tabla se llena y la última no entra.',
    );
    expect(avisoHash('sondeo', 5, [1, 2, 3, 4, 5, 6, 7])).toContain('las últimas 2 no entran');
    expect(avisoHash('sondeo', 5, [1, 2, 3, 4, 5])).toBe('');
    expect(avisoHash('encadenamiento', 5, [1, 2, 3, 4, 5, 6, 7])).toBe('');
  });
});

describe('ejemplos de la tabla hash', () => {
  it('el primero es el ejemplo de clase del motor y todos caben en los topes', () => {
    for (const metodo of METODOS_HASH) {
      const [primero, ...resto] = EJEMPLOS_HASH[metodo];
      expect(primero).toMatchObject({ nombre: 'Ejemplo de clase', ...EJEMPLO_HASH });
      for (const e of [primero, ...resto]) {
        expect(TAMANOS_TABLA).toContain(e?.m);
        expect(e?.claves.length).toBeLessThanOrEqual(TOPES_HASH.maxCantidad);
        for (const c of [...(e?.claves ?? []), e?.buscada ?? -1]) {
          expect(c).toBeGreaterThanOrEqual(TOPES_HASH.min);
          expect(c).toBeLessThanOrEqual(TOPES_HASH.max);
        }
      }
      expect(LEYENDA_HASH[metodo].length).toBeGreaterThan(0);
    }
  });

  it('«No está» termina sin encontrarla', () => {
    for (const metodo of METODOS_HASH) {
      const e = EJEMPLOS_HASH[metodo].find((x) => x.nombre === 'No está');
      const fin = en(pasosHash(metodo, e?.m, e?.claves, e?.buscada), -1);
      expect(fin.encontrada).toBeNull();
    }
  });

  it('«12 en una casilla»: doce claves de tres cifras en la misma casilla con m = 11', () => {
    const e = EJEMPLOS_HASH.encadenamiento.find((x) => x.nombre === '12 en una casilla');
    expect(e?.m).toBe(11);
    expect(e?.claves).toHaveLength(12);
    expect(new Set(e?.claves.map((c) => c % 11)).size).toBe(1);
    expect(e?.claves.every((c) => c >= 100)).toBe(true);
    // Se busca la primera que entró: está al final de la cadena (recorre los 12 nodos).
    const fin = en(pasosHash('encadenamiento', e?.m, e?.claves, e?.buscada), -1);
    expect(fin.nodo).toBe(11);
  });

  it('«Tabla llena» (sondeo): el escenario de error, con más claves que casillas', () => {
    const e = EJEMPLOS_HASH.sondeo.find((x) => x.nombre === 'Tabla llena');
    const pasos = pasosHash('sondeo', e?.m, e?.claves, e?.buscada);
    expect(pasos.some((p) => p.linea === 'llena')).toBe(true);
    expect(avisoHash('sondeo', e?.m ?? 0, e?.claves ?? [])).not.toBe('');
  });
});

describe('validarDatosHash: el primer campo que falla, en el orden en que se ven', () => {
  it('acepta y normaliza los tres', () => {
    expect(validarDatosHash(' 15  27 8 ', '11', ' 8 ')).toEqual({
      ok: true,
      valor: { claves: [15, 27, 8], m: 11, x: 8 },
    });
  });

  it.each([
    ['claves con signo', '15 -3', '7', '22', 'claves'],
    ['13 claves', '1 2 3 4 5 6 7 8 9 10 11 12 13', '7', '1', 'claves'],
    ['clave de 4 cifras', '1000', '7', '1', 'claves'],
    ['m fuera de la lista blanca', '15 27', '13', '22', 'tamano'],
    ['m con espacios', '15 27', ' 7', '22', 'tamano'],
    ['m vacío', '15 27', '', '22', 'tamano'],
    ['x mayor que 999', '15 27', '7', '1000', 'buscada'],
    ['x con signo', '15 27', '7', '-5', 'buscada'],
    ['x vacía', '15 27', '7', '', 'buscada'],
    ['x con letras', '15 27', '7', '2e1', 'buscada'],
    ['todo mal: manda el primero', 'x', '13', '-1', 'claves'],
    ['m y x mal: manda m', '1', '6', '-1', 'tamano'],
  ])('%s → %s', (_n, claves, tamano, buscada, campo) => {
    const r = validarDatosHash(claves, tamano, buscada);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.campo).toBe(campo);
    if (campo === 'tamano') expect(r.error).toMatch(/^Tamaño m: /);
    if (campo === 'buscada') expect(r.error).toMatch(/^Buscar x: /);
    expect(r.error).not.toMatch(SIN_HTML);
  });

  it('rechaza lo que no es texto', () => {
    expect(validarDatosHash(['1'], '7', '1')).toMatchObject({ ok: false, campo: 'claves' });
    expect(validarDatosHash('1', 7, '1')).toMatchObject({ ok: false, campo: 'tamano' });
    expect(validarDatosHash('1', '7', 1)).toMatchObject({ ok: false, campo: 'buscada' });
  });
});
