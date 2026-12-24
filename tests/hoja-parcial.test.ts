// Hojas de repaso por parcial: qué unidades entran en cada una y las líneas que se
// escriben distinto con a[i].

import { describe, expect, it } from 'vitest';
import { hojaDeEjercicio, type FragmentoHoja } from '../src/lib/hoja-nucleo.ts';
import {
  equivalencias,
  parcialesDe,
  unidadesDeHoja,
  unidadesDeHojaR,
} from '../src/lib/hoja-parcial.ts';
import { indiceDeMateria } from '../src/lib/indice.ts';
import { aCorchetes } from '../src/lib/notacion-cpp.ts';

const unidad = (numero: string, fuera?: true) => ({
  numero,
  titulo: `Unidad ${numero}`,
  subtemas: [],
  ...(fuera === undefined ? {} : { fueraDelSilabo: fuera }),
});
const SILABO = [unidad('0', true), unidad('1.1'), unidad('1.2'), unidad('2.1'), unidad('3.1')];
const de = (publicadas: string[]) =>
  parcialesDe('estructura-de-datos', indiceDeMateria('estructura-de-datos', SILABO, publicadas));

describe('parciales de una materia', () => {
  it('agrupa por el primer número, sin la Unidad 0 ni las que faltan por publicar', () => {
    expect(
      de(['0', '1.1', '1.2', '2.1']).map((p) => [
        p.nombre,
        p.ruta,
        p.unidades.map((u) => u.numero),
      ]),
    ).toEqual([
      ['1.er parcial', 'materias/estructura-de-datos/repaso/parcial-1/', ['1.1', '1.2']],
      ['2.º parcial', 'materias/estructura-de-datos/repaso/parcial-2/', ['2.1']],
    ]);
  });

  it('sin unidades del sílabo publicadas no hay hojas', () => {
    expect(de(['0'])).toEqual([]);
  });

  it('una unidad sin contenido o sin código núcleo detiene el build', () => {
    const [parcial] = de(['1.1']);
    if (parcial === undefined) throw new Error('falta el parcial');
    expect(() => unidadesDeHoja(parcial, [])).toThrow(/no trae su contenido/);
    const vacia = { unidad: '1.1', frase: 'f', recordar: ['r'], propuestos: [] };
    expect(() => unidadesDeHoja(parcial, [vacia])).toThrow(/no tiene código núcleo/);
  });

  it('la hoja de Estadística lleva fórmulas y funciones de R; si faltan, detiene el build', () => {
    const [parcial] = de(['1.1']);
    if (parcial === undefined) throw new Error('falta el parcial');
    const base = { unidad: '1.1', frase: 'f', recordar: ['r'] };
    const formulas = [{ expr: 'x', descripcion: 'd' }];
    const funcionesR = [{ funcion: 'mean', uso: 'u' }];
    expect(unidadesDeHojaR(parcial, [{ ...base, formulas, funcionesR }])).toMatchObject([
      { numero: '1.1', formulas, funciones: funcionesR },
    ]);
    expect(() => unidadesDeHojaR(parcial, [{ ...base, funcionesR }])).toThrow(/no tiene fórmulas/);
    expect(() => unidadesDeHojaR(parcial, [])).toThrow(/no trae su contenido/);
  });
});

describe('las dos notaciones', () => {
  const fragmentos = (ruta: string): readonly FragmentoHoja[] => {
    const hoja = hojaDeEjercicio(ruta);
    if (hoja === undefined) throw new Error(`${ruta} no tiene núcleo`);
    return hoja.fragmentos;
  };

  it('cada par es la misma línea pasada a corchetes, y están todas las que cambian', () => {
    const cpp = fragmentos('estructura-de-datos/2-1-ordenacion-interna/ordenamiento').at(-1);
    if (cpp === undefined) throw new Error('falta el .cpp');
    const pares = equivalencias(cpp);
    expect(pares.length).toBeGreaterThan(5);
    for (const { punteros, corchetes } of pares) {
      expect(punteros).toContain('*(');
      expect(aCorchetes(punteros)).toBe(corchetes);
    }
    const lineas = (cpp.vistas[0]?.lineas ?? []).map((l) =>
      l.fragmentos
        .map((f) => f.texto)
        .join('')
        .trim(),
    );
    const cambian = new Set(lineas.filter((l) => aCorchetes(l) !== l));
    expect(new Set(pares.map((p) => p.punteros))).toEqual(cambian);
  });

  it('sin cambios no hay pares; con otra cantidad de líneas, lanza', () => {
    const base = { archivo: 'a.cpp', desde: 1, hasta: 1, rotulo: 'a.cpp' };
    const linea = { sangria: 0, fragmentos: [{ texto: 'x', clase: undefined }] };
    expect(equivalencias({ ...base, vistas: [{ vista: 'unica', lineas: [linea] }] })).toEqual([]);
    expect(() =>
      equivalencias({
        ...base,
        vistas: [
          { vista: 'punteros', lineas: [linea] },
          { vista: 'corchetes', lineas: [] },
        ],
      }),
    ).toThrow(/mismas líneas/);
  });
});
