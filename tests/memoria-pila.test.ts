// Motor de memoria, segunda parte: pila (ámbitos, marcos, recursión, huecos
// reutilizados), liberaciones y cada tope ante entradas hostiles.

import { describe, expect, it } from 'vitest';
import {
  ErrorEscenario,
  esSimple,
  TOPES,
  generarPasos,
  type Escenario,
  type Operacion,
  type Paso,
} from '../src/engines/memoria.ts';

const ultimo = (pasos: readonly Paso[]): Paso => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};
const variables = (p: Paso) =>
  Object.fromEntries((p.pila.at(-1)?.variables ?? []).filter(esSimple).map((v) => [v.nombre, v]));
const escenario = (operaciones: readonly Operacion[], lineas = 30): Escenario => ({
  lineas,
  funcion: 'main',
  operaciones,
});
const entero = (linea: number, nombre: string, n = 0): Operacion => ({
  op: 'declarar',
  linea,
  nombre,
  tipo: 'int',
  valor: { entero: n },
});

describe('pila: ámbitos, marcos y recursión', () => {
  it('un puntero a una local que ya no existe queda colgante, aunque otra variable ocupe su hueco', () => {
    const pasos = generarPasos(
      escenario([
        entero(1, 'x', 4),
        { op: 'direccion', linea: 2, nombre: 'p', de: 'x' },
        { op: 'fuera', linea: 3, nombre: 'p' },
        { op: 'direccion', linea: 4, nombre: 'q', de: 'x' },
        { op: 'fuera', linea: 5, nombre: 'x' },
      ]),
    );
    // x salió de su ámbito (no era la última: su hueco no se reutiliza aún).
    const tras = ultimo(pasos);
    const q = variables(tras)['q'];
    expect(tras.avisos.map((a) => [a.tipo, a.objetivo])).toContainEqual(['colgante', q?.id]);
  });

  it('el colgante se mantiene cuando una variable nueva reutiliza el mismo hueco', () => {
    const pasos = generarPasos(
      escenario([
        { op: 'declarar', linea: 1, nombre: 'p', tipo: 'int*', valor: { nulo: true } },
        entero(2, 'x', 4),
        { op: 'asignar', linea: 3, nombre: 'p', valor: { direccionDe: 'x' } },
        // x es la última de la pila: al salir, su hueco se reutiliza.
        { op: 'fuera', linea: 4, nombre: 'x' },
        entero(5, 'y', 9),
      ]),
    );
    const fin = ultimo(pasos);
    const p = variables(fin)['p'];
    const y = variables(fin)['y'];
    expect(p?.valor).toMatchObject({ tipo: 'puntero', dir: y?.dir });
    expect(fin.avisos.map((a) => [a.tipo, a.objetivo])).toContainEqual(['colgante', p?.id]);
    // Mientras x vivía, p no era colgante.
    expect(pasos[2]?.avisos).toEqual([]);
  });

  it('con recursión, cada marco tiene ids propios', () => {
    const llamada = (linea: number, n: number): Operacion => ({
      op: 'llamar',
      linea,
      funcion: 'fact',
      parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: n } }],
    });
    const fin = ultimo(generarPasos(escenario([llamada(1, 3), llamada(2, 2), llamada(3, 1)])));
    const ids = fin.pila.flatMap((m) => m.variables.map((v) => v.id));
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    const dirs = fin.pila.flatMap((m) => m.variables.filter(esSimple).map((v) => v.dir));
    expect(new Set(dirs).size).toBe(3);
  });

  it('al volver, el marco devuelve exactamente su espacio (aunque una variable saliera antes)', () => {
    const pasos = generarPasos(
      escenario([
        { op: 'llamar', linea: 1, funcion: 'f', parametros: [] },
        entero(2, 'a', 1),
        entero(3, 'b', 2),
        { op: 'fuera', linea: 4, nombre: 'a' },
        { op: 'volver', linea: 5 },
        entero(6, 'c', 3),
      ]),
    );
    expect(variables(ultimo(pasos))['c']?.dir).toBe(0x7ff0);
  });

  it('el peor caso de la pila no baja de 0 ni pisa el heap', () => {
    const ops: Operacion[] = [];
    for (let m = 0; m < TOPES.marcos - 1 && ops.length < TOPES.operaciones; m++) {
      ops.push({ op: 'llamar', linea: 1, funcion: 'f', parametros: [] });
      for (let v = 0; v < TOPES.variablesPorMarco && ops.length < TOPES.operaciones; v++) {
        ops.push(entero(1, `v${String(v)}`));
      }
    }
    const fin = ultimo(generarPasos(escenario(ops, 1)));
    const dirs = fin.pila.flatMap((m) => m.variables.filter(esSimple).map((v) => v.dir));
    // Heap como mucho: 32 bloques de hasta 0x40 desde 0x100.
    expect(Math.min(...dirs)).toBeGreaterThan(0x100 + TOPES.bloques * 0x40);
  });
});

describe('liberaciones', () => {
  it('new liberado con delete[] es una liberación incorrecta', () => {
    const pasos = generarPasos(
      escenario([
        {
          op: 'nuevo',
          linea: 1,
          nombre: 'p',
          tipo: 'Nodo',
          campos: [{ nombre: 'dato', valor: { entero: 1 } }],
        },
        { op: 'liberar', linea: 2, puntero: 'p', arreglo: true },
      ]),
    );
    expect(ultimo(pasos).avisos.map((a) => a.tipo)).toContain('liberacion-incorrecta');
  });
});

describe('topes y errores alcanzables', () => {
  const casos: [string, unknown][] = [
    [
      'delete de &a (no viene de new)',
      escenario([
        entero(1, 'a', 1),
        { op: 'direccion', linea: 2, nombre: 'p', de: 'a' },
        { op: 'liberar', linea: 3, puntero: 'p', arreglo: false },
      ]),
    ],
    ['variable declarada dos veces', escenario([entero(1, 'a'), entero(2, 'a')])],
    ['entero negativo enorme', escenario([entero(1, 'a', -1e7)])],
    [
      'demasiados bloques',
      escenario(
        Array.from({ length: TOPES.bloques + 1 }, (_, i) => ({
          op: 'nuevoArreglo' as const,
          linea: 1,
          nombre: `v${String(i)}`,
          valores: [1],
        })),
      ),
    ],
    [
      'demasiadas variables en un marco',
      escenario(
        Array.from({ length: TOPES.variablesPorMarco + 1 }, (_, i) => entero(1, `v${String(i)}`)),
      ),
    ],
    [
      'demasiados campos',
      escenario([
        {
          op: 'nuevo',
          linea: 1,
          nombre: 'p',
          tipo: 'Nodo',
          campos: Array.from({ length: TOPES.campos + 1 }, (_, i) => ({
            nombre: `c${String(i)}`,
            valor: { entero: 0 },
          })),
        },
      ]),
    ],
    [
      'campo repetido',
      escenario([
        {
          op: 'nuevo',
          linea: 1,
          nombre: 'p',
          tipo: 'Nodo',
          campos: [
            { nombre: 'dato', valor: { entero: 0 } },
            { nombre: 'dato', valor: { entero: 1 } },
          ],
        },
      ]),
    ],
    [
      'demasiados parámetros',
      escenario([
        {
          op: 'llamar',
          linea: 1,
          funcion: 'f',
          parametros: Array.from({ length: 1000 }, (_, i) => ({
            nombre: `p${String(i)}`,
            tipo: 'int',
            valor: { entero: 0 },
          })),
        },
      ]),
    ],
    [
      'mensaje enorme',
      escenario([{ op: 'nota', linea: 1, mensaje: 'x'.repeat(TOPES.mensaje + 1) }]),
    ],
    [
      'leer un campo de un bloque liberado',
      escenario([
        {
          op: 'nuevo',
          linea: 1,
          nombre: 'p',
          tipo: 'Nodo',
          campos: [{ nombre: 'sig', valor: { nulo: true } }],
        },
        { op: 'liberar', linea: 2, puntero: 'p', arreglo: false },
        { op: 'declarar', linea: 3, nombre: 'q', tipo: 'Nodo*', valor: { campo: 'sig', de: 'p' } },
      ]),
    ],
    ['fuera de una variable que no existe', escenario([{ op: 'fuera', linea: 1, nombre: 'zz' }])],
  ];

  it.each(casos)('%s → ErrorEscenario', (_caso, entrada) => {
    expect(() => generarPasos(entrada)).toThrow(ErrorEscenario);
  });
});
