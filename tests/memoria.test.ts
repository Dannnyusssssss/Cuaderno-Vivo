// Motor de memoria: pasos completos, direcciones de ejemplo, avisos (colgante,
// fuga, doble liberación, delete/delete[] cruzados) y entradas hostiles.

import { describe, expect, it } from 'vitest';
import {
  ErrorEscenario,
  esSimple,
  TOPES,
  generarPasos,
  hex,
  type Escenario,
  type Paso,
} from '../src/engines/memoria.ts';
import { ESCENARIOS_MEMORIA, esIdEscenarioMemoria } from '../src/engines/escenarios/index.ts';
import {
  CODIGO_DOBLE_DELETE,
  CODIGO_NODO_CADENA,
  CODIGO_SIN_DELETE,
  LINEAS_NODO_CADENA,
  escenarioDobleDelete,
  escenarioNodoCadena,
  escenarioSinDelete,
} from '../src/engines/escenarios/nodo-cadena.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';

const ultimo = (pasos: readonly Paso[]): Paso => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};
const en = (pasos: readonly Paso[], i: number): Paso => {
  const p = pasos[i];
  if (p === undefined) throw new Error(`sin paso ${String(i)}`);
  return p;
};
const tipos = (p: Paso) => p.avisos.map((a) => a.tipo);
const variables = (p: Paso) =>
  Object.fromEntries((p.pila.at(-1)?.variables ?? []).filter(esSimple).map((v) => [v.nombre, v]));

describe('escenario correcto de nodo-cadena', () => {
  const pasos = generarPasos(escenarioNodoCadena([5, 8, 3]));

  it('cada línea usada contiene lo esperado en el main.cpp real', () => {
    const lineas = leerArchivo(CODIGO_NODO_CADENA.ejercicio, CODIGO_NODO_CADENA.archivo).split(
      '\n',
    );
    for (const [n, texto] of Object.entries(LINEAS_NODO_CADENA)) {
      expect(lineas[Number(n) - 1], `línea ${n}`).toContain(texto);
    }
    for (const p of pasos) {
      expect(LINEAS_NODO_CADENA[p.linea], `línea ${String(p.linea)} sin comprobar`).toBeDefined();
      expect(p.linea).toBeGreaterThanOrEqual(CODIGO_NODO_CADENA.desde);
      expect(p.linea).toBeLessThanOrEqual(CODIGO_NODO_CADENA.hasta);
    }
  });

  it('crea los tres nodos en direcciones de ejemplo deterministas y los enlaza', () => {
    const tras = pasos.find((p) => p.linea === 51);
    expect(tras?.heap.map((b) => hex(b.dir))).toEqual(['0x100', '0x120', '0x140']);
    expect(tras?.heap.map((b) => b.campos.map((c) => c.valor))).toEqual([
      [
        { tipo: 'entero', n: 5 },
        { tipo: 'puntero', dir: 0x120 },
      ],
      [
        { tipo: 'entero', n: 8 },
        { tipo: 'puntero', dir: 0x140 },
      ],
      [
        { tipo: 'entero', n: 3 },
        { tipo: 'puntero', dir: null },
      ],
    ]);
    expect(tras?.avisos).toEqual([]);
  });

  it('tras el ciclo, primero, segundo y tercero quedan colgantes hasta valer NULL', () => {
    const finCiclo = pasos.filter((p) => p.linea === 58).at(-1);
    expect(finCiclo === undefined ? [] : tipos(finCiclo).sort()).toEqual([
      'colgante',
      'colgante',
      'colgante',
    ]);
    const trasAnular = pasos.find((p) => p.linea === 65);
    expect(trasAnular?.avisos).toEqual([]);
    expect(trasAnular?.heap.every((b) => b.liberado)).toBe(true);
  });

  it('siguiente reutiliza el mismo hueco de la pila en cada vuelta del ciclo', () => {
    const dirs = new Set(
      pasos.flatMap(
        (p) =>
          p.pila[0]?.variables
            .filter(esSimple)
            .filter((v) => v.nombre === 'siguiente')
            .map((v) => v.dir) ?? [],
      ),
    );
    expect([...dirs]).toEqual([0x7fb8]);
  });

  it('cada paso trae el estado entero (se puede saltar a cualquiera)', () => {
    const p = pasos[7];
    expect(p?.pila[0]?.funcion).toBe('main');
    expect(p?.mensaje.length).toBeGreaterThan(0);
    expect(p?.cambios.length).toBeGreaterThan(0);
    // Los pasos son copias: cambiar uno no altera otro.
    const antes = JSON.stringify(pasos[3]);
    void generarPasos(escenarioNodoCadena([1, 2, 3]));
    expect(JSON.stringify(pasos[3])).toBe(antes);
  });

  it('los mensajes llevan los números concretos', () => {
    expect(pasos.some((p) => p.mensaje.includes('5 -> 8 -> 3 -> NULL'))).toBe(true);
    expect(pasos.some((p) => p.mensaje.includes('0x120'))).toBe(true);
  });

  it('termina sin memoria pendiente y con la pila vacía', () => {
    const fin = ultimo(pasos);
    expect(fin.avisos).toEqual([]);
    expect(fin.pila[0]?.variables).toEqual([]);
  });

  it('exige exactamente tres datos', () => {
    expect(() => escenarioNodoCadena([1, 2])).toThrow();
  });
});

describe('trampas', () => {
  it('olvidar el delete: fuga de los dos bloques al perder los punteros', () => {
    const pasos = generarPasos(escenarioSinDelete());
    expect(pasos.every((p) => p.linea <= CODIGO_SIN_DELETE.length)).toBe(true);
    // primero = NULL: el primer nodo ya queda perdido (segundo solo llega al segundo).
    expect(pasos[4]?.avisos.map((a) => [a.tipo, a.objetivo])).toEqual([['fuga', 'bloque:0x100']]);
    expect(tipos(ultimo(pasos))).toEqual(['fuga', 'fuga']);
  });

  it('liberar dos veces: colgante tras el primer delete y doble liberación en el segundo', () => {
    const pasos = generarPasos(escenarioDobleDelete());
    expect(pasos.every((p) => p.linea <= CODIGO_DOBLE_DELETE.length)).toBe(true);
    expect(tipos(en(pasos, 2)).sort()).toEqual(['colgante', 'colgante']);
    expect(tipos(en(pasos, 3))).toContain('doble-liberacion');
  });

  it('el registro solo conoce sus ids', () => {
    expect(esIdEscenarioMemoria('nodo-cadena')).toBe(true);
    for (const malo of ['toString', '__proto__', 'constructor', '', 'otro', 1]) {
      expect(esIdEscenarioMemoria(malo)).toBe(false);
    }
    for (const v of ESCENARIOS_MEMORIA['nodo-cadena'].variantes) {
      expect(() => generarPasos(v.construir([5, 8, 3]))).not.toThrow();
    }
  });
});

describe('operaciones generales', () => {
  const base = (operaciones: Escenario['operaciones']): Escenario => ({
    lineas: 20,
    funcion: 'main',
    operaciones,
  });

  it('arreglos: new[] contiguo, *(v + i), delete[] y el cruce con delete', () => {
    const pasos = generarPasos(
      base([
        { op: 'nuevoArreglo', linea: 1, nombre: 'v', valores: [4, 7, 1] },
        { op: 'escribir', linea: 2, puntero: 'v', indice: 2, valor: 9 },
        { op: 'liberar', linea: 3, puntero: 'v', arreglo: false },
      ]),
    );
    expect(pasos[0]?.heap[0]?.tipo).toBe('int[3]');
    expect(pasos[1]?.mensaje).toContain('0x108');
    expect(pasos[1]?.heap[0]?.campos[2]?.valor).toEqual({ tipo: 'entero', n: 9 });
    expect(tipos(en(pasos, 2))).toContain('liberacion-incorrecta');
  });

  it('&a y *p escriben en la variable de la pila', () => {
    const pasos = generarPasos(
      base([
        { op: 'declarar', linea: 1, nombre: 'a', tipo: 'int', valor: { entero: 3 } },
        { op: 'direccion', linea: 2, nombre: 'p', de: 'a' },
        { op: 'escribir', linea: 3, puntero: 'p', valor: 7 },
      ]),
    );
    expect(variables(ultimo(pasos))['a']?.valor).toEqual({ tipo: 'entero', n: 7 });
    expect(variables(ultimo(pasos))['p']?.valor).toMatchObject({ tipo: 'puntero', dir: 0x7ff0 });
  });

  it('llamar y volver: un marco por llamada; el puntero a una local que se va queda colgante', () => {
    const pasos = generarPasos(
      base([
        { op: 'declarar', linea: 1, nombre: 'x', tipo: 'int', valor: { entero: 2 } },
        {
          op: 'llamar',
          linea: 2,
          funcion: 'doble',
          parametros: [{ nombre: 'n', tipo: 'int', valor: { variable: 'x' } }],
        },
        { op: 'volver', linea: 3 },
      ]),
    );
    expect(pasos[1]?.pila.map((m) => m.funcion)).toEqual(['main', 'doble']);
    expect(pasos[1]?.pila[1]?.variables.find(esSimple)?.valor).toEqual({
      tipo: 'entero',
      n: 2,
    });
    expect(pasos[2]?.pila.map((m) => m.funcion)).toEqual(['main']);
  });

  it('delete sobre NULL no hace nada', () => {
    const pasos = generarPasos(
      base([
        { op: 'declarar', linea: 1, nombre: 'p', tipo: 'Nodo*', valor: { nulo: true } },
        { op: 'liberar', linea: 2, puntero: 'p', arreglo: false },
      ]),
    );
    expect(pasos[1]?.mensaje).toContain('no hace nada');
    expect(pasos[1]?.avisos).toEqual([]);
  });
});

describe('entradas hostiles', () => {
  const op = { op: 'nota', linea: 1, mensaje: 'x' } as const;
  const casos: [string, unknown][] = [
    ['null', null],
    ['texto', 'escenario'],
    ['sin operaciones', { lineas: 5, funcion: 'main', operaciones: [] }],
    ['operaciones no lista', { lineas: 5, funcion: 'main', operaciones: 'x' }],
    [
      'demasiadas operaciones',
      { lineas: 5, funcion: 'main', operaciones: Array(TOPES.operaciones + 1).fill(op) },
    ],
    ['líneas enormes', { lineas: 1e9, funcion: 'main', operaciones: [op] }],
    ['línea fuera del código', { lineas: 2, funcion: 'main', operaciones: [{ ...op, linea: 3 }] }],
    ['línea decimal', { lineas: 2, funcion: 'main', operaciones: [{ ...op, linea: 1.5 }] }],
    ['función con HTML', { lineas: 2, funcion: '<img src=x>', operaciones: [op] }],
    [
      'operación desconocida',
      { lineas: 2, funcion: 'main', operaciones: [{ op: 'eval', linea: 1 }] },
    ],
    ['operación no objeto', { lineas: 2, funcion: 'main', operaciones: [7] }],
    [
      'nombre con HTML',
      {
        lineas: 2,
        funcion: 'main',
        operaciones: [
          { op: 'declarar', linea: 1, nombre: '<b>', tipo: 'int', valor: { entero: 1 } },
        ],
      },
    ],
    [
      'tipo no permitido',
      {
        lineas: 2,
        funcion: 'main',
        operaciones: [
          { op: 'declarar', linea: 1, nombre: 'a', tipo: 'long double', valor: { entero: 1 } },
        ],
      },
    ],
    [
      'entero enorme',
      {
        lineas: 2,
        funcion: 'main',
        operaciones: [
          { op: 'declarar', linea: 1, nombre: 'a', tipo: 'int', valor: { entero: 1e12 } },
        ],
      },
    ],
    [
      'valor no objeto',
      {
        lineas: 2,
        funcion: 'main',
        operaciones: [{ op: 'declarar', linea: 1, nombre: 'a', tipo: 'int', valor: 5 }],
      },
    ],
    [
      'variable inexistente',
      {
        lineas: 2,
        funcion: 'main',
        operaciones: [{ op: 'asignar', linea: 1, nombre: 'zz', valor: { entero: 1 } }],
      },
    ],
    [
      'campos no lista',
      {
        lineas: 2,
        funcion: 'main',
        operaciones: [{ op: 'nuevo', linea: 1, nombre: 'p', tipo: 'Nodo', campos: 'x' }],
      },
    ],
    [
      'arreglo enorme',
      {
        lineas: 2,
        funcion: 'main',
        operaciones: [{ op: 'nuevoArreglo', linea: 1, nombre: 'v', valores: Array(1000).fill(1) }],
      },
    ],
    [
      'llamadas sin fin',
      {
        lineas: 2,
        funcion: 'main',
        operaciones: Array(TOPES.marcos + 1).fill({
          op: 'llamar',
          linea: 1,
          funcion: 'f',
          parametros: [],
        }),
      },
    ],
    [
      'escritura fuera del arreglo',
      {
        lineas: 3,
        funcion: 'main',
        operaciones: [
          { op: 'nuevoArreglo', linea: 1, nombre: 'v', valores: [1, 2] },
          { op: 'escribir', linea: 2, puntero: 'v', indice: 5, valor: 1 },
        ],
      },
    ],
    [
      'escribir en un bloque liberado',
      {
        lineas: 3,
        funcion: 'main',
        operaciones: [
          { op: 'nuevoArreglo', linea: 1, nombre: 'v', valores: [1] },
          { op: 'liberar', linea: 2, puntero: 'v', arreglo: true },
          { op: 'escribir', linea: 3, puntero: 'v', valor: 1 },
        ],
      },
    ],
    [
      '__proto__ como operación',
      JSON.parse('{"lineas":2,"funcion":"main","operaciones":[{"op":"__proto__","linea":1}]}'),
    ],
  ];

  it.each(casos)('%s → ErrorEscenario, nunca otro error', (_caso, entrada) => {
    expect(() => generarPasos(entrada)).toThrow(ErrorEscenario);
  });

  it('el peor caso permitido termina rápido y con tope de pasos', () => {
    const ops = Array.from({ length: TOPES.operaciones }, (_, i) => ({
      op: 'nota' as const,
      linea: 1,
      mensaje: `paso ${String(i)}`,
    }));
    const inicio = performance.now();
    const pasos = generarPasos({ lineas: 1, funcion: 'main', operaciones: ops });
    expect(pasos).toHaveLength(TOPES.operaciones);
    expect(performance.now() - inicio).toBeLessThan(500);
  });
});
