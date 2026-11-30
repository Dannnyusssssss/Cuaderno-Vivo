import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { progresoMateria, type MateriaProgreso } from '../src/lib/progreso.ts';

const tres: MateriaProgreso = {
  estado: 'abierta',
  unidades: [{ numero: '1' }, { numero: '2' }, { numero: '3' }],
};

describe('progresoMateria', () => {
  it('devuelve null si la materia está en preparación', () => {
    expect(progresoMateria({ ...tres, estado: 'en-preparacion' }, [{ unidad: '1' }])).toBeNull();
  });

  it('devuelve null si no hay unidades del sílabo', () => {
    expect(progresoMateria({ estado: 'abierta', unidades: [] }, [])).toBeNull();
    const soloCero: MateriaProgreso = {
      estado: 'abierta',
      unidades: [{ numero: '0', fueraDelSilabo: true }],
    };
    expect(progresoMateria(soloCero, [{ unidad: '0' }])).toBeNull();
  });

  it('con 0 publicadas da 0 %', () => {
    expect(progresoMateria(tres, [])).toEqual({ publicadas: 0, total: 3, porcentaje: 0 });
  });

  it('la unidad fuera del sílabo no cuenta ni en el total ni en publicadas', () => {
    const materia: MateriaProgreso = {
      estado: 'abierta',
      unidades: [{ numero: '0', fueraDelSilabo: true }, { numero: '1' }],
    };
    expect(progresoMateria(materia, [{ unidad: '0' }])).toEqual({
      publicadas: 0,
      total: 1,
      porcentaje: 0,
    });
  });

  it('ignora repetidas y desconocidas', () => {
    const r = progresoMateria(tres, [{ unidad: '1' }, { unidad: '1' }, { unidad: '9' }]);
    expect(r).toEqual({ publicadas: 1, total: 3, porcentaje: 33 });
  });

  it('1 de 3 redondea hacia abajo a 33 y todas dan 100', () => {
    expect(progresoMateria(tres, [{ unidad: '2' }])?.porcentaje).toBe(33);
    const todas = progresoMateria(tres, [{ unidad: '1' }, { unidad: '2' }, { unidad: '3' }]);
    expect(todas).toEqual({ publicadas: 3, total: 3, porcentaje: 100 });
  });

  it('usa la estructura real de Estructura de Datos (10 del sílabo y la 0)', () => {
    const url = new URL('../src/content/materias/estructura-de-datos.json', import.meta.url);
    const materia = JSON.parse(readFileSync(url, 'utf8')) as MateriaProgreso;
    const r = progresoMateria({ ...materia, estado: 'abierta' }, [
      { unidad: '0' },
      ...materia.unidades.slice(1, 4).map((u) => ({ unidad: u.numero })),
    ]);
    expect(r).toEqual({ publicadas: 3, total: 10, porcentaje: 30 });
  });
});
