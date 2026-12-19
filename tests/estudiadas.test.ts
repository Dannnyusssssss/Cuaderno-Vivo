// Unidades marcadas como estudiadas: lista blanca de lo guardado en el navegador,
// marcar y desmarcar, y la línea que resume el mapa del sílabo.

import { describe, expect, it } from 'vitest';
import {
  MAX_ESTUDIADAS,
  claveProgreso,
  leerEstudiadas,
  marcarEstudiada,
  resumenEstudiadas,
  validarEstudiadas,
} from '../src/lib/estudiadas.ts';
import { borrarTodo, claveCompleta, contarPropias, type Almacen } from '../src/lib/storage.ts';

const MATERIA = 'estructura-de-datos';
const CLAVE = 'cuaderno:v1:progreso:estructura-de-datos';

class AlmacenFalso implements Almacen {
  readonly datos = new Map<string, string>();
  lleno = false;
  get length(): number {
    return this.datos.size;
  }
  key(indice: number): string | null {
    return [...this.datos.keys()][indice] ?? null;
  }
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    if (this.lleno) throw new DOMException('cuota llena', 'QuotaExceededError');
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

describe('lista blanca de lo guardado', () => {
  it('acepta números de unidad sin repetir, también ninguno', () => {
    for (const lista of [[], ['0'], ['0', '1.1', '2.5', '10.12']]) {
      expect(validarEstudiadas(lista)).toEqual({ ok: true, valor: lista });
    }
  });

  it.each([
    ['null', null],
    ['un texto', '1.1'],
    ['un objeto', { '1.1': true }],
    ['un número en la lista', [1.1]],
    ['una repetida', ['1.1', '1.1']],
    ['un subtema', ['1.1.1']],
    ['ceros a la izquierda', ['01.1']],
    ['con espacios', [' 1.1']],
    ['con salto de línea al final', ['1.1\n']],
    ['HTML', ['<img src=x onerror=alert(1)>']],
    ['una clave de prototipo', ['__proto__']],
    ['una lista dentro', [['1.1']]],
    ['una buena y una mala', ['1.1', 'x']],
    ['demasiadas', Array.from({ length: MAX_ESTUDIADAS + 1 }, (_, i) => `${String(i)}.1`)],
  ])('descarta entera la lista si trae %s', (_, entrada) => {
    expect(validarEstudiadas(entrada).ok).toBe(false);
  });

  it('un dato corrupto, enorme o de otra forma vale por «ninguna» y se borra', () => {
    for (const malo of ['{', '["1.1","<b>"]', '{"a":1}', `["${'1'.repeat(20_000)}"]`]) {
      const almacen = new AlmacenFalso();
      almacen.datos.set(CLAVE, malo);
      expect(leerEstudiadas(MATERIA, almacen)).toEqual([]);
      expect(almacen.datos.has(CLAVE)).toBe(false);
    }
  });

  it('no lee otra versión de la clave', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('cuaderno:v2:progreso:estructura-de-datos', '["1.1"]');
    expect(leerEstudiadas(MATERIA, almacen)).toEqual([]);
  });
});

describe('la clave', () => {
  it('es cuaderno:v1:progreso:<materia>, solo con materias del sitio', () => {
    expect(claveCompleta(claveProgreso(MATERIA))).toBe(CLAVE);
    for (const mala of ['', 'otra', '__proto__', 'estructura-de-datos:x']) {
      expect(() => claveProgreso(mala)).toThrow(/materia no válida/);
    }
  });

  it('la cubre el borrado de datos del pie, sin tocar la de otro sitio', () => {
    const almacen = new AlmacenFalso();
    almacen.datos.set('otro-sitio:x', '1');
    marcarEstudiada(MATERIA, '1.1', true, almacen);
    expect(contarPropias(almacen)).toBe(1);
    borrarTodo(almacen);
    expect([...almacen.datos.keys()]).toEqual(['otro-sitio:x']);
  });
});

describe('marcar y desmarcar', () => {
  it('guarda la lista ordenada, sin decir en qué orden se marcaron', () => {
    const almacen = new AlmacenFalso();
    for (const n of ['2.1', '0', '1.3'])
      expect(marcarEstudiada(MATERIA, n, true, almacen)).toBe(true);
    expect(almacen.datos.get(CLAVE)).toBe('["0","1.3","2.1"]');
    marcarEstudiada(MATERIA, '1.3', true, almacen);
    expect(leerEstudiadas(MATERIA, almacen)).toEqual(['0', '1.3', '2.1']);
    marcarEstudiada(MATERIA, '1.3', false, almacen);
    expect(leerEstudiadas(MATERIA, almacen)).toEqual(['0', '2.1']);
  });

  it('ordena por número, no como texto', () => {
    const almacen = new AlmacenFalso();
    for (const n of ['10.1', '1.10', '2.1', '1.9']) marcarEstudiada(MATERIA, n, true, almacen);
    expect(leerEstudiadas(MATERIA, almacen)).toEqual(['1.9', '1.10', '2.1', '10.1']);
  });

  it('avisa si no se pudo guardar: cuota llena, sin almacén o un número mal formado', () => {
    const almacen = new AlmacenFalso();
    expect(marcarEstudiada(MATERIA, 'x', true, almacen)).toBe(false);
    almacen.lleno = true;
    expect(marcarEstudiada(MATERIA, '1.1', true, almacen)).toBe(false);
    expect(marcarEstudiada(MATERIA, '1.1', true, null)).toBe(false);
    expect(almacen.datos.size).toBe(0);
  });
});

describe('resumen del mapa', () => {
  const unidades = [
    { numero: '0', titulo: 'Antes de empezar' },
    { numero: '1.1', titulo: 'TDA' },
    { numero: '1.2', titulo: 'Recursividad' },
  ];
  it.each([
    [[], 'Todavía no marcas ninguna unidad. El botón «Estudiado» está al final de cada una.'],
    [['1.1'], 'Llevas 1 de 3 unidades estudiadas. Te faltan 2; la primera es 0 Antes de empezar.'],
    [['0', '1.2'], 'Llevas 2 de 3 unidades estudiadas. Te falta una: 1.1 TDA.'],
    [['0', '1.1', '1.2'], 'Estudiaste las 3 unidades publicadas.'],
    // Una unidad que ya no existe no cuenta.
    [['9.9'], 'Todavía no marcas ninguna unidad. El botón «Estudiado» está al final de cada una.'],
  ])('%j', (estudiadas, texto) => {
    expect(resumenEstudiadas(unidades, estudiadas)).toBe(texto);
  });
});
