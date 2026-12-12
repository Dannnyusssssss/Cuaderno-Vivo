// Qué dibuja cada paso de las cintas de mezcla (src/lib/vista-mezcla.ts, la
// lógica que comparten el build y la isla): cada celda con el estado que dice el
// motor, un solo tramo abierto, la línea de variables con lo que lee o escribe
// cada archivo y las descripciones para el lector de pantalla.

import { describe, expect, it } from 'vitest';
import {
  ALGORITMOS_MEZCLA,
  CINTAS,
  EJEMPLOS_MEZCLA,
  pasosMezcla,
  type PasoMezcla,
} from '../src/engines/mezcla.ts';
import {
  LEYENDA_CINTAS,
  textoCuentaMezcla,
  vistaCinta,
  vistaMezcla,
} from '../src/lib/vista-mezcla.ts';

const todos: { alg: (typeof ALGORITMOS_MEZCLA)[number]; pasos: PasoMezcla[] }[] =
  ALGORITMOS_MEZCLA.flatMap((alg) =>
    [...EJEMPLOS_MEZCLA[alg].map((e) => e.valores), [7], [3, 3, 3], [9, 8, 7, 6, 5, 4, 3, 2]].map(
      (valores) => ({ alg, pasos: pasosMezcla(alg, valores) }),
    ),
  );

describe('vistaMezcla', () => {
  it('cada celda lleva el estado del motor, en todos los pasos', () => {
    for (const { pasos } of todos) {
      for (const paso of pasos) {
        const vista = vistaMezcla(paso);
        expect(vista.cintas.map((c) => c.nombre)).toEqual([...CINTAS]);
        for (const c of vista.cintas) {
          const motor = paso.cintas[c.nombre];
          const celdas = c.tramos.flatMap((t) => t.celdas);
          expect(celdas.map((x) => x.valor)).toEqual(motor.tramos.flat());
          expect(c.tramos.map((t) => t.celdas.length)).toEqual(motor.tramos.map((t) => t.length));
          celdas.forEach((x, i) => {
            if (x.valor === null) expect(x.estado).toBe('vacia');
            else if (motor.escribe === i) expect(x.estado).toBe('escribe');
            else if (motor.lee === i) expect(x.estado).toBe('lee');
            else if (i < motor.leidas) expect(x.estado).toBe('hecha');
            else expect(x.estado).toBe('normal');
          });
          // A lo sumo un tramo abierto, el que dice el motor.
          const abiertos = c.tramos.flatMap((t, k) => (t.abierto ? [k] : []));
          expect(abiertos).toEqual(motor.abierto === null ? [] : [motor.abierto]);
        }
      }
    }
  });

  it('la línea de variables dice qué lee y qué escribe cada archivo', () => {
    for (const { pasos } of todos) {
      for (const paso of pasos) {
        const { variables } = vistaMezcla(paso);
        const valor = (c: (typeof CINTAS)[number], i: number | null) =>
          i === null ? null : paso.cintas[c].tramos.flat()[i];
        for (const c of CINTAS) {
          const leido = valor(c, paso.cintas[c].lee);
          const escrito = valor(c, paso.cintas[c].escribe);
          if (leido !== null && leido !== undefined) {
            expect(variables).toContain(`${c} lee el ${String(leido)}`);
          }
          if (escrito !== null && escrito !== undefined) {
            expect(variables).toContain(`${c} escribe el ${String(escrito)}`);
          }
        }
        // n lo dice el primer mensaje y la pasada, la cuenta.
        expect(variables).not.toMatch(/(^|· )(n|pasada) =/);
      }
    }
  });

  it('una comparación se escribe como en DESIGN.md (lecturas, escritura, variables)', () => {
    const pasos = pasosMezcla('directa', [12, 5, 33, 7, 19, 2, 45, 8]);
    const comparacion = pasos.find((p) => p.linea === 'f1' && p.pasada === 2);
    expect(comparacion).toBeDefined();
    if (comparacion === undefined) return;
    expect(vistaMezcla(comparacion).variables).toMatch(
      /^F1 lee el \d+ · F2 lee el \d+ · F escribe el \d+ · t = 2 · tramo = \d+$/,
    );
    // En el reparto lee F y escribe F1 o F2.
    const reparto = pasos.find((p) => p.linea === 'rep');
    expect(vistaMezcla(reparto ?? comparacion).variables).toBe(
      'F lee el 12 · F1 escribe el 12 · t = 1',
    );
  });

  it('describe cada cinta en texto, con las celdas por llenar', () => {
    const pasos = pasosMezcla('directa', [12, 5, 33, 7, 19, 2, 45, 8]);
    const [primero] = pasos;
    if (primero === undefined) throw new Error('sin pasos');
    const inicio = vistaMezcla(primero);
    expect(inicio.cintas[0]?.descripcion).toBe('F1: vacía.');
    expect(inicio.cintas[1]?.descripcion).toBe('F2: vacía.');
    expect(inicio.cintas[2]?.descripcion).toBe('F, 8 tramos: 12 | 5 | 33 | 7 | 19 | 2 | 45 | 8.');
    // El primer paso que escribe en F: un número escrito y el resto por llenar.
    const escribeF = pasos.find((p) => p.cintas.F.escribe === 0);
    if (escribeF === undefined) throw new Error('sin escritura en F');
    expect(vistaCinta(escribeF, 'F').descripcion).toBe(
      'F, 4 tramos: 5 y 1 por llenar | 2 por llenar | 2 por llenar | 2 por llenar.',
    );
    const ultimo = pasos.at(-1);
    if (ultimo === undefined) throw new Error('sin pasos');
    expect(vistaCinta(ultimo, 'F').descripcion).toBe('F, 1 tramo: 2 5 7 8 12 19 33 45.');
  });

  it('las celdas por llenar están siempre al final de su cinta', () => {
    for (const { pasos } of todos) {
      for (const paso of pasos) {
        for (const c of vistaMezcla(paso).cintas) {
          const estados = c.tramos.flatMap((t) => t.celdas.map((x) => x.estado));
          const primera = estados.indexOf('vacia');
          if (primera !== -1) expect(estados.slice(primera).every((e) => e === 'vacia')).toBe(true);
        }
      }
    }
  });
});

describe('estados fijos y texto de las celdas', () => {
  const pasos = pasosMezcla('directa', [12, 5, 33, 7, 19, 2, 45, 8]);
  const celdas = (paso: PasoMezcla | undefined, c: (typeof CINTAS)[number]) =>
    paso === undefined ? [] : vistaCinta(paso, c).tramos.flatMap((t) => t.celdas);

  it('en el reparto, la de F que se lee es «lee» (no «hecha») y las anteriores, «hecha»', () => {
    const tercero = pasos.filter((p) => p.linea === 'rep')[2];
    expect(celdas(tercero, 'F').map((x) => x.estado)).toEqual([
      'hecha',
      'hecha',
      'lee',
      'normal',
      'normal',
      'normal',
      'normal',
      'normal',
    ]);
    // F1 escribe el 33 (su 2.º número) y lo demás está por llenar.
    expect(celdas(tercero, 'F1').map((x) => [x.estado, x.texto, x.marca])).toEqual([
      ['normal', '12', ''],
      ['escribe', '33', '↑'],
      ['vacia', '·', ''],
      ['vacia', '·', ''],
    ]);
  });

  it('en una comparación, lo ya leído de F1 y F2 queda «hecha» y la celda comparada, «lee» con ↑', () => {
    const comparacion = pasos.filter((p) => p.linea === 'f1' || p.linea === 'f2')[1];
    const f1 = celdas(comparacion, 'F1');
    const f2 = celdas(comparacion, 'F2');
    expect([...f1, ...f2].filter((x) => x.estado === 'lee').map((x) => x.marca)).toEqual([
      '↑',
      '↑',
    ]);
    expect([...f1, ...f2].some((x) => x.estado === 'hecha')).toBe(true);
    expect(celdas(comparacion, 'F').filter((x) => x.estado === 'escribe')).toHaveLength(1);
  });
});

describe('textoCuentaMezcla', () => {
  it('«Paso k de N · pasada p de P», y sin pasadas con un solo número en la directa', () => {
    const pasos = pasosMezcla('directa', [12, 5, 33, 7, 19, 2, 45, 8]);
    const total = pasos.length - 1;
    const [primero] = pasos;
    const ultimo = pasos.at(-1);
    if (primero === undefined || ultimo === undefined) throw new Error('sin pasos');
    expect(textoCuentaMezcla(0, total, primero)).toBe(`Paso 0 de ${String(total)} · pasada 0 de 3`);
    expect(textoCuentaMezcla(total, total, ultimo)).toBe(
      `Paso ${String(total)} de ${String(total)} · pasada 3 de 3`,
    );
    const solo = pasosMezcla('directa', [7]);
    expect(textoCuentaMezcla(0, solo.length - 1, solo[0] ?? primero)).toBe(
      'Paso 0 de 2 · sin pasadas',
    );
    const natural = pasosMezcla('natural', [7]);
    expect(textoCuentaMezcla(1, natural.length - 1, natural[1] ?? primero)).toMatch(
      / · pasada 1 de 1$/,
    );
  });
});

describe('leyenda de las cintas', () => {
  it('nombra cada trazo con palabras (ninguno depende solo del color)', () => {
    expect(LEYENDA_CINTAS).toEqual([
      'caja: un tramo ordenado',
      'caja discontinua de color: el tramo que se escribe',
      'celda con resaltador y ↑: la que se lee o se escribe',
      'celda discontinua: ya leída',
      'celda punteada: por llenar',
    ]);
  });
});
