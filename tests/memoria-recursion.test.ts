// Recursión en el motor de memoria (DOMAIN.md §6; DESIGN.md §5, «Recursión»):
// etiqueta y línea de retorno del marco, «↩ devuelve», el valor que llega al
// marco que llamó, el compactado desde 5 marcos, factorial y potencia con sus
// topes, y que los escenarios sin recursión no cambian.

import { describe, expect, it } from 'vitest';
import {
  ErrorEscenario,
  TOPES,
  generarPasos,
  type Escenario,
  type Operacion,
} from '../src/engines/memoria.ts';
import {
  TOPES_RECURSION,
  escenarioFactorial,
  escenarioPotencia,
  type LineasRecursion,
} from '../src/engines/escenarios/recursion.ts';
import { ESCENARIOS_MEMORIA } from '../src/engines/escenarios/index.ts';
import {
  marcoCompacto,
  marcoEnCurso,
  nombreDeMarco,
  textoMarcoCompacto,
  textoRecibido,
  textoRetorno,
} from '../src/lib/dibujo-memoria.ts';

const LINEAS: LineasRecursion = {
  total: 6,
  cabecera: 1,
  condicion: 2,
  base: 3,
  recursivo: 5,
  llamadaMain: 9,
  variable: 'r',
};

const escenario = (operaciones: Operacion[]): Escenario => ({
  lineas: 10,
  funcion: 'main',
  operaciones,
});

describe('llamar, devolver y volver con valor', () => {
  const pasos = generarPasos(
    escenario([
      {
        op: 'llamar',
        linea: 1,
        funcion: 'doble',
        etiqueta: 'doble(4)',
        vuelveA: 9,
        parametros: [{ nombre: 'n', tipo: 'int', valor: { entero: 4 } }],
      },
      { op: 'devolver', linea: 2, valor: { entero: 8 } },
      { op: 'volver', linea: 2, declara: 'r' },
    ]),
  );

  it('el marco lleva su etiqueta, a dónde vuelve y que está en curso', () => {
    const p = pasos[0];
    const m = p?.pila[1];
    if (p === undefined || m === undefined) throw new Error('falta el paso');
    expect(nombreDeMarco(m)).toBe('doble(4)');
    expect(textoRetorno(m)).toBe('vuelve a main · línea 9');
    expect(marcoEnCurso(p, 1)).toBe(true);
    expect(marcoEnCurso(p, 0)).toBe(false);
    expect(p.mensaje).toMatch(/main llama a doble\(4\).*vuelve a la línea 9/);
  });

  it('«devuelve 8» en su paso; después el marco sale y el valor llega a r', () => {
    expect(pasos[1]?.pila[1]?.devuelve).toBe(8);
    expect(pasos[1]?.mensaje).toMatch(/doble\(4\) termina y devuelve 8 a main/);
    const fin = pasos[2];
    if (fin === undefined) throw new Error('falta el paso');
    expect(fin.pila).toHaveLength(1);
    const r = fin.pila[0]?.variables.find((v) => v.nombre === 'r');
    expect(r?.forma === 'simple' && r.valor.tipo === 'entero' ? r.valor.n : undefined).toBe(8);
    expect(fin.cambios).toContain(r?.id);
    expect(textoRecibido(fin, r?.id ?? '')).toBe('recibió 8 de doble(4)');
    // Lo recibido se ve solo en ese paso.
    expect(pasos.slice(0, 2).every((p) => p.recibido === undefined)).toBe(true);
  });

  it('sin etiqueta ni retorno, el marco se dibuja como siempre', () => {
    const [p] = generarPasos(escenario([{ op: 'llamar', linea: 1, funcion: 'f', parametros: [] }]));
    const m = p?.pila[1];
    if (p === undefined || m === undefined) throw new Error('falta el paso');
    expect(m.etiqueta).toBeUndefined();
    expect(m.retorno).toBeUndefined();
    expect(textoRetorno(m)).toBeUndefined();
    expect(marcoEnCurso(p, 1)).toBe(false);
    expect(p.mensaje).toBe('Se llama a f: se apila un marco nuevo.');
  });

  it.each<[string, Operacion[]]>([
    [
      'etiqueta con HTML',
      [{ op: 'llamar', linea: 1, funcion: 'f', etiqueta: 'f(<b>1</b>)', parametros: [] }],
    ],
    [
      'etiqueta demasiado larga',
      [
        {
          op: 'llamar',
          linea: 1,
          funcion: 'f',
          etiqueta: `f(${'1, '.repeat(9)}1)`,
          parametros: [],
        },
      ],
    ],
    [
      'retorno fuera de rango',
      [{ op: 'llamar', linea: 1, funcion: 'f', vuelveA: 0, parametros: [] }],
    ],
    ['main no devuelve', [{ op: 'devolver', linea: 1, valor: { entero: 1 } }]],
    ['main no tiene a quién llevar un valor', [{ op: 'volver', linea: 1, declara: 'r' }]],
    [
      'devolver dos veces',
      [
        { op: 'llamar', linea: 1, funcion: 'f', parametros: [] },
        { op: 'devolver', linea: 1, valor: { entero: 1 } },
        { op: 'devolver', linea: 1, valor: { entero: 2 } },
      ],
    ],
    [
      'devolver un valor enorme',
      [
        { op: 'llamar', linea: 1, funcion: 'f', parametros: [] },
        { op: 'devolver', linea: 1, valor: { entero: TOPES.valorAbsoluto + 1 } },
      ],
    ],
    [
      'guardar sin haber devuelto',
      [
        { op: 'llamar', linea: 1, funcion: 'f', parametros: [] },
        { op: 'volver', linea: 1, declara: 'r' },
      ],
    ],
    [
      'destino y declara a la vez',
      [
        { op: 'declarar', linea: 1, nombre: 'r', tipo: 'int', valor: { entero: 0 } },
        { op: 'llamar', linea: 1, funcion: 'f', parametros: [] },
        { op: 'devolver', linea: 1, valor: { entero: 1 } },
        { op: 'volver', linea: 1, destino: 'r', declara: 's' },
      ],
    ],
    [
      'destino que no es un int',
      [
        { op: 'declarar', linea: 1, nombre: 'p', tipo: 'int*', valor: { nulo: true } },
        { op: 'llamar', linea: 1, funcion: 'f', parametros: [] },
        { op: 'devolver', linea: 1, valor: { entero: 1 } },
        { op: 'volver', linea: 1, destino: 'p' },
      ],
    ],
  ])('rechaza: %s', (_, ops) => {
    expect(() => generarPasos(escenario(ops))).toThrow(ErrorEscenario);
  });

  it('destino: el valor llega a una variable que ya existía', () => {
    const pasos2 = generarPasos(
      escenario([
        { op: 'declarar', linea: 1, nombre: 'r', tipo: 'int', valor: { entero: 0 } },
        { op: 'llamar', linea: 1, funcion: 'f', vuelveA: 3, parametros: [] },
        { op: 'devolver', linea: 1, valor: { entero: 5 } },
        { op: 'volver', linea: 1, destino: 'r' },
      ]),
    );
    const r = pasos2.at(-1)?.pila[0]?.variables[0];
    expect(r?.forma === 'simple' && r.valor.tipo === 'entero' ? r.valor.n : undefined).toBe(5);
  });
});

describe('factorial', () => {
  it.each([0, 1, 3, 8])('factorial(%i) termina con r = n! y la pila vacía de llamadas', (n) => {
    const pasos = generarPasos(escenarioFactorial(n, LINEAS));
    const fin = pasos.at(-1);
    const esperado = Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
    const r = fin?.pila[0]?.variables.find((v) => v.nombre === 'r');
    expect(fin?.pila).toHaveLength(1);
    expect(r?.forma === 'simple' && r.valor.tipo === 'entero' ? r.valor.n : undefined).toBe(
      esperado,
    );
    if (fin === undefined) throw new Error('sin pasos');
    expect(textoRecibido(fin, r?.id ?? '')).toBe(
      `recibió ${String(esperado)} de factorial(${String(n)})`,
    );
  });

  it('factorial(8): la pila llega a 9 marcos (main y 8 llamadas) y compacta los que esperan', () => {
    const pasos = generarPasos(escenarioFactorial(8, LINEAS));
    expect(Math.max(...pasos.map((p) => p.pila.length))).toBe(9);
    const lleno = pasos.find((p) => p.pila.length === 9);
    if (lleno === undefined) throw new Error('no llega a 9 marcos');
    // main (0) y el de arriba (8) completos; los de en medio, en una línea.
    expect(marcoCompacto(lleno, 0)).toBe(false);
    expect(marcoCompacto(lleno, 8)).toBe(false);
    expect(marcoEnCurso(lleno, 8)).toBe(true);
    expect([1, 2, 3, 4, 5, 6, 7].every((i) => marcoCompacto(lleno, i))).toBe(true);
    const m = lleno.pila[2];
    if (m === undefined) throw new Error('falta el marco');
    expect(textoMarcoCompacto(m)).toBe('factorial(7) · n = 7 · vuelve a factorial(8) · línea 5');
    // Con menos de 5 marcos no se compacta nada.
    const pocos = pasos.find((p) => p.pila.length === 4);
    if (pocos === undefined) throw new Error('no pasa por 4 marcos');
    expect(pocos.pila.some((_, i) => marcoCompacto(pocos, i))).toBe(false);
  });

  it('cada marco devuelve n · lo recibido, con la cuenta en el mensaje', () => {
    const pasos = generarPasos(escenarioFactorial(3, LINEAS));
    const devueltos = pasos.flatMap((p) => {
      const arriba = p.pila.at(-1);
      return arriba?.devuelve === undefined ? [] : [[arriba.etiqueta, arriba.devuelve]];
    });
    expect(devueltos).toEqual([
      ['factorial(1)', 1],
      ['factorial(2)', 2],
      ['factorial(3)', 6],
    ]);
    expect(pasos.some((p) => p.mensaje.includes('3 · 2 = 6'))).toBe(true);
  });

  it.each([-1, 9, 2.5, Number.NaN])('rechaza n = %p (tope de 0 a 8)', (n) => {
    expect(() => escenarioFactorial(n, LINEAS)).toThrow(/factorial/);
  });

  it('el caso más grande cabe en los topes del motor', () => {
    const e = escenarioFactorial(TOPES_RECURSION.factorial.max, LINEAS);
    expect(e.operaciones.length).toBeLessThanOrEqual(TOPES.operaciones);
  });
});

describe('potencia', () => {
  it.each<[number, number]>([
    [2, 0],
    [2, 5],
    [-3, 3],
    [5, 8],
    [-5, 8],
  ])('potencia(%i, %i) termina con r = base^exponente', (b, e) => {
    const fin = generarPasos(escenarioPotencia(b, e, LINEAS)).at(-1);
    const r = fin?.pila[0]?.variables.find((v) => v.nombre === 'r');
    expect(r?.forma === 'simple' && r.valor.tipo === 'entero' ? r.valor.n : undefined).toBe(b ** e);
  });

  it.each<[number, number]>([
    [6, 2],
    [-6, 2],
    [2, 9],
    [2, -1],
    [1.5, 2],
  ])('rechaza potencia(%p, %p)', (b, e) => {
    expect(() => escenarioPotencia(b, e, LINEAS)).toThrow(/potencia/);
  });
});

describe('los escenarios sin recursión no cambian', () => {
  it('ningún paso de los escenarios publicados sin recursión trae etiqueta, retorno, devuelve o recibido', () => {
    for (const [nombre, def] of Object.entries(ESCENARIOS_MEMORIA)) {
      // La pila de la 1.2 es justamente la recursión (tests/escenarios-unidad12.test.ts).
      if (nombre === 'pila-recursion') continue;
      // contar-ciclos (3.2) no es recursión, pero su función devuelve la cuenta a main
      // (int vueltas = lineal(n);) con el mismo mecanismo: marco con nombre, «↩ devuelve»
      // y el valor que llega (tests/escenarios-unidad32.test.ts).
      if (nombre === 'contar-ciclos') continue;
      // Lo mismo las dos funciones del cambio de monedas (3.1): int total = voraz(monedas, k, m);
      // (tests/escenarios-unidad31.test.ts).
      if (nombre === 'cambio-voraz' || nombre === 'cambio-pd') continue;
      for (const v of def.variantes) {
        // factorialRecursivo de la 1.4 también es recursión (tests/escenarios-unidad14.test.ts).
        if (nombre === 'factorial-pila' && v.id === 'recursivo') continue;
        const datos = 'datos' in v ? v.datos.porDefecto : [];
        const pasos = generarPasos(v.construir(datos));
        for (const p of pasos) {
          expect(p.recibido, nombre).toBeUndefined();
          for (const m of p.pila) {
            expect([m.etiqueta, m.retorno, m.devuelve], `${nombre}/${v.id}`).toEqual([
              undefined,
              undefined,
              undefined,
            ]);
          }
        }
      }
    }
  });
});
