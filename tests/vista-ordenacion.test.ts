// Qué se dibuja en cada paso de las barras y las cubetas (src/lib/vista-ordenacion.ts),
// con los estados de DESIGN.md §5 (D1–D9): la escala en 51 escalones, un estado
// por barra con su prioridad, los marcadores en filas fijas, el pivote a la
// altura de su valor, los grupos de shellsort, la tira con lo ya repartido y el
// dígito de radix. Los momentos son los de la maqueta de A0.

import { describe, expect, it } from 'vitest';
import { EJEMPLOS_CUBETAS, pasosCubetas, type PasoCubetas } from '../src/engines/cubetas.ts';
import { ALGORITMOS_BARRAS, EJEMPLOS_BARRAS, pasosBarras } from '../src/engines/ordenacion.ts';
import {
  ESCALONES,
  FILAS_MARCAS,
  altoDe,
  leyendaBarras,
  partesDigito,
  textoPosiciones,
  textoVariables,
  vistaBarras,
  vistaCubetas,
} from '../src/lib/vista-ordenacion.ts';

const clase = (alg: keyof typeof EJEMPLOS_BARRAS) => EJEMPLOS_BARRAS[alg][0]?.valores ?? [];
const buscar = <T>(pasos: readonly T[], f: (p: T) => boolean, que: string): T => {
  const p = pasos.find(f);
  if (p === undefined) throw new Error(`no hay paso: ${que}`);
  return p;
};

describe('escala de las barras', () => {
  it('51 escalones: 0 sin barra, el mayor arriba y todo valor positivo se ve', () => {
    expect(altoDe(0, 99)).toBe(0);
    expect(altoDe(99, 99)).toBe(ESCALONES);
    expect(altoDe(1, 99)).toBe(1);
    expect(altoDe(5, 0)).toBe(0);
    for (let v = 1; v < 99; v++) expect(altoDe(v + 1, 99)).toBeGreaterThanOrEqual(altoDe(v, 99));
  });
});

describe('barras', () => {
  it('burbuja: los dos vecinos que se intercambian, el último ya en su sitio y «↑ j», «↑ j+1»', () => {
    const valores = clase('burbuja');
    const pasos = pasosBarras('burbuja', valores);
    const paso = buscar(
      pasos,
      (p) => p.mueve.length > 0 && p.fijos.length > 0,
      'intercambio en la 2.ª pasada',
    );
    const v = vistaBarras('burbuja', paso, Math.max(...valores));
    for (const k of paso.mueve) expect(v.barras[k]?.estado).toBe('intercambia');
    for (const k of paso.fijos) expect(v.barras[k]?.estado).toBe('fijo');
    const j = paso.marcas['j'] ?? -1;
    expect(v.barras[j]?.marcas).toEqual(['↑ j']);
    expect(v.barras[j + 1]?.marcas).toEqual(['↑ j+1']);
    expect(v.pivote).toBeNull();
    expect(v.rotulo).toBe('');
  });

  it('quicksort: fuera del tramo punteado, la línea del pivote a la altura de su valor y su rótulo', () => {
    const valores = clase('quicksort');
    const pasos = pasosBarras('quicksort', valores);
    const paso = buscar(
      pasos,
      (p) => p.tramo?.[0] === 1 && p.tramo[1] === 6 && p.pivote !== null,
      'quicksort(a, 1, 6) con pivote',
    );
    const mayor = Math.max(...valores);
    const v = vistaBarras('quicksort', paso, mayor);
    expect(v.barras[0]?.estado).toBe('fuera');
    expect(v.barras[1]?.marcas[0]).toBe('↑ izq');
    expect(v.barras[6]?.marcas[0]).toBe('↑ der');
    const pivote = paso.variables['pivote'];
    expect(typeof pivote).toBe('number');
    expect(v.pivote).toEqual({ valor: pivote, alto: altoDe(Number(pivote), mayor) });
    expect(v.rotulo).toBe(
      `pivote = ${String(pivote)}: lo menor va a la izquierda, lo mayor a la derecha`,
    );
    expect(v.variables).toContain(`pivote = ${String(pivote)}`);
  });

  it('quicksort: si i y j coinciden van en la misma celda («↑ i/j»)', () => {
    const encontrado = EJEMPLOS_BARRAS.quicksort
      .flatMap((e) => pasosBarras('quicksort', e.valores).map((p) => ({ p, e })))
      .find(({ p }) => p.marcas['i'] !== undefined && p.marcas['i'] === p.marcas['j']);
    if (encontrado === undefined) throw new Error('ningún ejemplo junta i y j');
    const { p, e } = encontrado;
    const v = vistaBarras('quicksort', p, Math.max(...e.valores));
    expect(v.barras[p.marcas['i'] ?? -1]?.marcas[1]).toBe('↑ i/j');
  });

  it('shellsort: el hueco discontinuo, los otros grupos atenuados y «salto 4: posiciones 2 y 6»', () => {
    const valores = clase('shellsort');
    const pasos = pasosBarras('shellsort', valores);
    const paso = buscar(
      pasos,
      (p) => p.salto === 4 && p.hueco === 6 && p.compara.includes(2),
      'salto 4, hueco en 6, compara la 2',
    );
    const v = vistaBarras('shellsort', paso, Math.max(...valores));
    expect(v.barras[6]?.estado).toBe('hueco');
    expect(v.barras[2]?.estado).toBe('compara');
    for (const k of [0, 1, 3, 4, 5, 7]) expect(v.barras[k]?.estado).toBe('fuera');
    expect(v.rotulo).toBe('salto 4: posiciones 2 y 6');
    expect(v.barras[2]?.marcas).toEqual(['', '', '↑ j-salto']);
    expect(v.barras[6]?.marcas).toEqual(['', '↑ j', '']);
  });

  it('shellsort: al anunciar el salto (sin grupo todavía) ninguna barra va atenuada', () => {
    const valores = clase('shellsort');
    const paso = buscar(
      pasosBarras('shellsort', valores),
      (p) => p.linea === 'fors' && p.salto !== null,
      'anuncio del salto',
    );
    const v = vistaBarras('shellsort', paso, Math.max(...valores));
    expect(v.barras.every((b) => b.estado === 'normal')).toBe(true);
    expect(v.rotulo).toBe('');
  });

  it('quicksort: un marcador que sale del arreglo al cruzarse no se dibuja (las variables lo dicen)', () => {
    const fuera = EJEMPLOS_BARRAS.quicksort
      .flatMap((e) => pasosBarras('quicksort', e.valores).map((p) => ({ p, e })))
      .find(({ p }) => Object.values(p.marcas).some((k) => k < 0 || k >= p.arreglo.length));
    if (fuera === undefined) throw new Error('ningún ejemplo saca un marcador del arreglo');
    const { p, e } = fuera;
    const v = vistaBarras('quicksort', p, Math.max(...e.valores));
    const [nombre, k] =
      Object.entries(p.marcas).find(([, x]) => x < 0 || x >= p.arreglo.length) ?? [];
    if (nombre === undefined || k === undefined) throw new Error('sin marcador fuera');
    const dibujados = v.barras.flatMap((b) =>
      b.marcas.flatMap((m) => (m === '' ? [] : m.replace('↑ ', '').split('/'))),
    );
    expect(dibujados).not.toContain(nombre);
    expect(v.variables).toContain(`${nombre} = ${String(k)}`);
  });

  it.each(ALGORITMOS_BARRAS)(
    '%s: en todos los pasos de sus ejemplos, el estado sale del paso',
    (alg) => {
      for (const e of EJEMPLOS_BARRAS[alg]) {
        const mayor = Math.max(...e.valores);
        for (const p of pasosBarras(alg, e.valores)) {
          const v = vistaBarras(alg, p, mayor);
          expect(v.barras).toHaveLength(p.arreglo.length);
          v.barras.forEach((b, k) => {
            expect(b.valor).toBe(p.arreglo[k]);
            expect(b.marcas).toHaveLength(FILAS_MARCAS[alg].length);
            // Prioridad completa: hueco > intercambia > compara > fijo > fuera > normal.
            const ancla = p.marcas['i'] ?? p.marcas['j'] ?? p.hueco;
            const otroGrupo = p.salto !== null && ancla !== null && k % p.salto !== ancla % p.salto;
            const fueraDelTramo = p.tramo !== null && (k < p.tramo[0] || k > p.tramo[1]);
            const esperado =
              p.hueco === k
                ? 'hueco'
                : p.mueve.includes(k)
                  ? 'intercambia'
                  : p.compara.includes(k)
                    ? 'compara'
                    : p.fijos.includes(k)
                      ? 'fijo'
                      : fueraDelTramo || otroGrupo
                        ? 'fuera'
                        : 'normal';
            expect(b.estado, `${alg} paso «${p.linea}», barra ${String(k)}`).toBe(esperado);
          });
          // Cada marcador del motor dentro del arreglo aparece en su fila.
          for (const [nombre, k] of Object.entries(p.marcas)) {
            const fila = FILAS_MARCAS[alg].findIndex((f) => f.includes(nombre));
            expect(fila, `${alg}: marcador «${nombre}» sin fila`).toBeGreaterThanOrEqual(0);
            if (k < 0 || k >= p.arreglo.length) continue;
            expect(v.barras[k]?.marcas[fila] ?? '').toContain(nombre);
          }
          expect(v.variables).toBe(textoVariables(p.variables));
        }
      }
    },
  );

  it('la leyenda nombra solo los trazos del algoritmo', () => {
    expect(leyendaBarras('burbuja').some((t) => t.includes('punteado'))).toBe(false);
    expect(leyendaBarras('quicksort').some((t) => t.includes('fuera del tramo'))).toBe(true);
    expect(leyendaBarras('shellsort').some((t) => t.includes('hueco'))).toBe(true);
  });
});

describe('cubetas', () => {
  const radix = EJEMPLOS_CUBETAS.radix[0]?.valores ?? [];
  const pasosRadix = pasosCubetas('radix', radix);
  const mayorRadix = Math.max(...radix);

  it('radix, pasada de las unidades: a[4] = 802 se lee, las anteriores ya repartidas, dígito subrayado', () => {
    const paso = buscar(
      pasosRadix,
      (p: PasoCubetas) => p.linea === 'd' && p.actual === 4 && p.variables['exp'] === 1,
      'leer a[4] en las unidades',
    );
    const v = vistaCubetas('radix', paso, mayorRadix);
    expect(v.celdas.map((c) => c.estado)).toEqual([
      'hecha',
      'hecha',
      'hecha',
      'hecha',
      'lee',
      'normal',
      'normal',
      'normal',
    ]);
    expect(v.celdas[4]?.digito).toEqual({ antes: '80', digito: '2', despues: '' });
    expect(v.cubetas).toHaveLength(10);
  });

  it('radix: al encolar, la cubeta del paso y el elemento que acaba de entrar', () => {
    const paso = buscar(pasosRadix, (p) => p.linea === 'enc' && p.actual === 4, 'encolar 802');
    const v = vistaCubetas('radix', paso, mayorRadix);
    const activa = v.cubetas.filter((c) => c.activa);
    expect(activa.map((c) => c.numero)).toEqual([2]);
    expect(activa[0]?.elementos.at(-1)).toMatchObject({ valor: 802, nuevo: true });
    expect(v.cubetas.flatMap((c) => c.elementos).filter((e) => e.nuevo)).toHaveLength(1);
  });

  it('radix: en las decenas, el 2 se subraya como «02»; con exp mayor que el mayor, sin dígito', () => {
    const decenas = buscar(pasosRadix, (p) => p.variables['exp'] === 10, 'pasada de las decenas');
    const v = vistaCubetas('radix', decenas, mayorRadix);
    const dos = v.celdas.find((c) => c.valor === 2);
    expect(dos?.digito).toEqual({ antes: '', digito: '0', despues: '2' });
    const fin = buscar(pasosRadix, (p) => p.variables['exp'] === 1000, 'exp = 1000');
    expect(vistaCubetas('radix', fin, mayorRadix).celdas.every((c) => c.digito === null)).toBe(
      true,
    );
  });

  it('al recoger, lo no reescrito queda como repartido y la celda escrita se resalta', () => {
    const paso = buscar(
      pasosRadix,
      (p) => p.linea === 'deq' && p.actual === 2,
      'escribir la posición 2',
    );
    const v = vistaCubetas('radix', paso, mayorRadix);
    expect(v.celdas[2]?.estado).toBe('lee');
    expect(v.celdas.slice(0, 2).every((c) => c.estado === 'normal')).toBe(true);
    expect(v.celdas.slice(3).every((c) => c.estado === 'hecha')).toBe(true);
  });

  it('distribución nunca subraya dígitos y termina sin nada repartido a medias', () => {
    const valores = EJEMPLOS_CUBETAS.distribucion[0]?.valores ?? [];
    const pasos = pasosCubetas('distribucion', valores);
    for (const p of pasos) {
      const v = vistaCubetas('distribucion', p, Math.max(...valores));
      expect(v.celdas.every((c) => c.digito === null)).toBe(true);
      expect(v.cubetas.flatMap((c) => c.elementos).every((e) => e.digito === null)).toBe(true);
    }
    const final = pasos.at(-1);
    if (final === undefined) throw new Error('sin pasos');
    const v = vistaCubetas('distribucion', final, 9);
    expect(v.celdas.every((c) => c.estado === 'normal')).toBe(true);
    expect(v.celdas.map((c) => c.valor)).toEqual([...valores].sort((a, b) => a - b));
  });

  it('en todos los pasos de los ejemplos, a lo sumo una celda leída y una cubeta activa', () => {
    for (const alg of ['distribucion', 'radix'] as const) {
      for (const e of EJEMPLOS_CUBETAS[alg]) {
        for (const p of pasosCubetas(alg, e.valores)) {
          const v = vistaCubetas(alg, p, Math.max(...e.valores));
          expect(v.celdas.filter((c) => c.estado === 'lee').length).toBeLessThanOrEqual(1);
          expect(v.cubetas.filter((c) => c.activa).length).toBeLessThanOrEqual(1);
          expect(v.cubetas.map((c) => c.elementos.map((x) => x.valor))).toEqual(p.cubetas);
        }
      }
    }
  });
});

describe('textos', () => {
  it('posiciones, dígitos y variables', () => {
    expect(textoPosiciones([3])).toBe('posición 3');
    expect(textoPosiciones([2, 6])).toBe('posiciones 2 y 6');
    expect(textoPosiciones([0, 2, 4, 6])).toBe('posiciones 0, 2, 4 y 6');
    expect(partesDigito(170, 1)).toEqual({ antes: '17', digito: '0', despues: '' });
    expect(partesDigito(170, 100)).toEqual({ antes: '', digito: '1', despues: '70' });
    expect(partesDigito(5, 100)).toEqual({ antes: '', digito: '0', despues: '05' });
    expect(partesDigito(45, 100)).toEqual({ antes: '', digito: '0', despues: '45' });
    expect(textoVariables({ izq: 1, der: 6, cambio: 'true' })).toBe(
      'izq = 1 · der = 6 · cambio = true',
    );
    expect(textoVariables({})).toBe('');
  });
});
