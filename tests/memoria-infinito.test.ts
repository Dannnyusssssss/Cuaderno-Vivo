// «INF» en el motor de memoria: el entero que vale `infinito` se lee «INF» en las
// celdas, las variables y los mensajes; el número no cambia y, sin `infinito`,
// tampoco la salida.

import { describe, expect, it } from 'vitest';
import {
  ErrorEscenario,
  generarPasos,
  textoDeValor,
  type Operacion,
  type Paso,
} from '../src/engines/memoria.ts';

const INF = 100_000;
const correr = (operaciones: readonly Operacion[], infinito?: unknown): Paso[] =>
  generarPasos({
    lineas: 9,
    funcion: 'main',
    operaciones,
    ...(infinito === undefined ? {} : { infinito }),
  });
const celdas = (p: Paso | undefined) => p?.heap[0]?.campos.map((c) => textoDeValor(c.valor));

const DP: Operacion[] = [
  { op: 'nuevoArreglo', linea: 1, nombre: 'dp', valores: [0, 1, INF, null] },
  { op: 'escribir', linea: 2, puntero: 'dp', indice: 3, valor: INF },
  { op: 'leer', linea: 3, puntero: 'dp', indice: 3 },
  { op: 'declarar', linea: 4, nombre: 'x', tipo: 'int', valor: { apuntado: 'dp', indice: 2 } },
  { op: 'asignar', linea: 5, nombre: 'x', valor: { entero: 7 } },
  { op: 'asignar', linea: 5, nombre: 'x', valor: { entero: INF } },
  { op: 'escribir', linea: 6, puntero: 'dp', indice: 2, valor: 2 },
  { op: 'nuevoEntero', linea: 7, nombre: 'q', valor: { variable: 'x' } },
  { op: 'escribir', linea: 8, puntero: 'q', valor: INF },
  { op: 'direccion', linea: 8, nombre: 'r', de: 'x' },
  { op: 'escribir', linea: 8, puntero: 'r', valor: INF },
];

describe('Escenario.infinito', () => {
  it('se lee «INF» en las celdas y en todos los mensajes; el número sigue en el valor', () => {
    const pasos = correr(DP, INF);
    expect(celdas(pasos[0])).toEqual(['0', '1', 'INF', '?']);
    expect(celdas(pasos[1])).toEqual(['0', '1', 'INF', 'INF']);
    expect(celdas(pasos[6])).toEqual(['0', '1', '2', 'INF']);
    expect(pasos[0]?.heap[0]?.campos[2]?.valor).toEqual({ tipo: 'entero', n: INF, rotulo: 'INF' });
    for (const i of [1, 2, 3, 5, 7, 8, 10]) expect(pasos[i]?.mensaje).toMatch(/\bINF\b/u);
    expect(pasos.every((p) => !p.mensaje.includes(String(INF)))).toBe(true);
    // Al dejar de valer eso, el rótulo desaparece.
    expect(pasos[6]?.heap[0]?.campos[2]?.valor).toEqual({ tipo: 'entero', n: 2 });
  });

  it('solo el número exacto: uno más o uno menos se escriben tal cual', () => {
    const valores = [INF - 1, INF, INF + 1];
    const pasos = correr([{ op: 'nuevoArreglo', linea: 1, nombre: 'dp', valores }], INF);
    expect(celdas(pasos[0])).toEqual(['99999', 'INF', '100001']);
  });

  it('solo cambia lo escrito: quitando el rótulo, es la salida de siempre', () => {
    const sinRotulo = (pasos: Paso[]): unknown =>
      JSON.parse(
        JSON.stringify(pasos, (k, v: unknown) => (k === 'rotulo' ? undefined : v)).replaceAll(
          'INF',
          String(INF),
        ),
      );
    const siempre = correr(DP);
    expect(sinRotulo(correr(DP, INF))).toEqual(siempre);
    expect(JSON.stringify(siempre)).not.toMatch(/INF|rotulo/u);
    // Un infinito que nadie usa tampoco cambia nada.
    expect(correr(DP, 999_999)).toEqual(siempre);
  });

  it('en un arreglo dentro de un objeto: al crear, al escribir y en su nota', () => {
    const pasos = correr(
      [
        {
          op: 'objeto',
          linea: 1,
          nombre: 'pila',
          tipo: 'Pila',
          campos: [
            { nombre: 'datos', tipo: 'int', arreglo: 2, valores: [99, null], vista: 'pila' },
            { nombre: 'tope', tipo: 'int', valor: { entero: -1 } },
          ],
        },
        { op: 'escribir', linea: 2, puntero: 'pila.datos', indice: 1, valor: 99 },
      ],
      99,
    );
    expect(pasos[0]?.mensaje).toContain('INF');
    expect(pasos[1]?.mensaje).toMatch(/ahora vale INF\.$/u);
    expect(JSON.stringify(pasos[1])).toContain('el INF');
  });

  it('una función no lo devuelve: falla en vez de mostrar el número a secas', () => {
    const ops: Operacion[] = [
      { op: 'llamar', linea: 1, funcion: 'f', parametros: [] },
      { op: 'devolver', linea: 2, valor: { entero: INF } },
      { op: 'volver', linea: 2 },
    ];
    expect(() => correr(ops, INF)).toThrow(/el infinito no se devuelve/u);
    expect(correr(ops)).toHaveLength(3);
  });

  it.each([0, -5, 1.5, Number.NaN, Infinity, 1_000_000, '100000', null, {}, [INF], true])(
    'rechaza infinito = %s',
    (infinito) => {
      expect(() => correr(DP, infinito)).toThrow(ErrorEscenario);
    },
  );
});
