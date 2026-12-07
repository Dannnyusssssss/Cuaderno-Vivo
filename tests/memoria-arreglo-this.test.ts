// Motor de memoria: las celdas de un arreglo miembro dentro de un método, a
// través de `this` (Hito 5 C0). En PilaEstatica::apilar, `*(datos + tope) = valor;`
// escribe la celda del objeto que vive en el marco de main; el método solo tiene
// su dirección. Incluye las entradas hostiles de lo nuevo.

import { describe, expect, it } from 'vitest';
import {
  ErrorEscenario,
  esCampoArreglo,
  generarPasos,
  type CampoArreglo,
  type Operacion,
  type Paso,
  type VariableSimple,
} from '../src/engines/memoria.ts';

const pasos = (operaciones: readonly Operacion[]): Paso[] =>
  generarPasos({ lineas: 40, funcion: 'main', operaciones });

const ultimo = (ops: readonly Operacion[]): Paso => {
  const p = pasos(ops).at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};

/** El arreglo `datos` del objeto `pila` de main en el paso. */
const datosDe = (p: Paso): CampoArreglo => {
  const v = p.pila[0]?.variables.find((x) => x.nombre === 'pila');
  if (v?.forma !== 'objeto') throw new Error('sin objeto pila');
  const c = v.campos.find((x) => x.nombre === 'datos');
  if (c === undefined || !esCampoArreglo(c)) throw new Error('sin arreglo datos');
  return c;
};
const valores = (p: Paso): (number | null)[] =>
  datosDe(p).celdas.map((c) =>
    c.valor.tipo === 'entero' && c.valor.sinIniciar !== true ? c.valor.n : null,
  );

const pilaEstatica = (n = 5, tope = -1, celdas?: (number | null)[]): Operacion => ({
  op: 'objeto',
  linea: 1,
  nombre: 'pila',
  tipo: 'PilaEstatica',
  campos: [
    {
      nombre: 'datos',
      tipo: 'int',
      arreglo: n,
      vista: 'pila',
      ...(celdas ? { valores: celdas } : {}),
    },
    { nombre: 'tope', tipo: 'int', valor: { entero: tope } },
  ],
});

const llamar = (
  funcion: string,
  parametros: { nombre: string; tipo: string; valor: object }[] = [],
  tipoThis = 'PilaEstatica*',
): Operacion =>
  ({
    op: 'llamar',
    linea: 3,
    funcion,
    parametros: [{ nombre: 'this', tipo: tipoThis, valor: { direccionDe: 'pila' } }, ...parametros],
  }) as Operacion;

/** apilar(valor) dentro del método: tope++; y *(datos + tope) = valor; */
const apilar = (tope: number, valor: number): Operacion[] => [
  llamar('apilar', [{ nombre: 'valor', tipo: 'int', valor: { entero: valor } }]),
  { op: 'asignar', linea: 4, nombre: 'tope', valor: { entero: tope } },
  { op: 'escribir', linea: 5, puntero: 'datos', indice: tope, valor },
  { op: 'volver', linea: 6 },
];

describe('arreglo miembro a través de this', () => {
  it('*(datos + tope) = valor; escribe la celda del objeto de main', () => {
    const todos = pasos([pilaEstatica(), ...apilar(0, 7), ...apilar(1, 4)]);
    const escritura = todos.find((p) => p.linea === 5);
    expect(escritura?.mensaje).toContain('datos[0], en 0x');
    expect(escritura?.mensaje).toContain('ahora vale 7.');
    expect(escritura?.cambios).toEqual(['main@0.pila.datos[0]']);
    const fin = todos.at(-1);
    if (fin === undefined) throw new Error('sin pasos');
    expect(valores(fin)).toEqual([7, 4, null, null, null]);
    expect(datosDe(fin).marcas).toEqual([{ nombre: 'tope', indice: 1 }]);
    expect(fin.pila).toHaveLength(1);
    expect(fin.avisos).toEqual([]);
  });

  it('desapilar lee la celda por this y la devuelve; el valor sigue escrito, fuera de la pila', () => {
    const fin = ultimo([
      pilaEstatica(5, 1, [7, 4, null, null, null]),
      llamar('desapilar'),
      {
        op: 'declarar',
        linea: 4,
        nombre: 'valor',
        tipo: 'int',
        valor: { apuntado: 'datos', indice: 1 },
      },
      { op: 'asignar', linea: 5, nombre: 'tope', valor: { entero: 0 } },
      { op: 'devolver', linea: 6, valor: { variable: 'valor' } },
      { op: 'volver', linea: 7, declara: 'x' },
    ]);
    const x = fin.pila[0]?.variables.find((v) => v.nombre === 'x') as VariableSimple;
    expect(x.valor).toMatchObject({ tipo: 'entero', n: 4 });
    expect(valores(fin)).toEqual([7, 4, null, null, null]);
    expect(datosDe(fin).fuera).toContain(1);
    expect(datosDe(fin).marcas).toEqual([{ nombre: 'tope', indice: 0 }]);
  });

  it('la operación leer también nombra la celda sin ruta', () => {
    const fin = ultimo([
      pilaEstatica(5, 0, [9, null, null, null, null]),
      llamar('cima'),
      { op: 'leer', linea: 4, puntero: 'datos', indice: 0 },
    ]);
    expect(fin.mensaje).toContain('datos[0] está en 0x');
    expect(fin.mensaje).toContain('vale 9.');
  });

  it('apilar en la pila llena: tope++ deja tope en 5 y el aviso lo nombra, sin escribir', () => {
    const llena = [1, 2, 3, 4, 5];
    const fin = ultimo([
      pilaEstatica(5, 4, llena),
      llamar('apilar', [{ nombre: 'valor', tipo: 'int', valor: { entero: 6 } }]),
      { op: 'asignar', linea: 4, nombre: 'tope', valor: { entero: 5 }, agrupar: true },
      { op: 'escribir', linea: 5, puntero: 'datos', indice: 5, valor: 6 },
    ]);
    expect(fin.mensaje).toContain('datos[5] no existe: datos tiene 5 celdas, de [0] a [4].');
    expect(fin.avisos).toEqual([
      {
        tipo: 'desbordamiento',
        objetivo: 'main@0.pila.datos',
        texto: 'desbordamiento: tope = 5 y datos solo llega hasta [4].',
      },
    ]);
    expect(valores(fin)).toEqual(llena);
  });
});

describe('arreglo miembro a través de this: entradas hostiles', () => {
  it('en un método const se lee la celda, pero no se escribe', () => {
    const conConst = [
      pilaEstatica(5, 0, [9, null, null, null, null]),
      llamar('cima', [], 'const PilaEstatica*'),
    ];
    const leido = ultimo([...conConst, { op: 'leer', linea: 4, puntero: 'datos', indice: 0 }]);
    expect(leido.mensaje).toContain('vale 9.');
    expect(valores(leido)).toEqual([9, null, null, null, null]);
    expect(() =>
      pasos([...conConst, { op: 'escribir', linea: 4, puntero: 'datos', indice: 0, valor: 1 }]),
    ).toThrow(/es const/);
    // Tampoco como fuente de una declaración se cuela una escritura: la celda sigue en 9.
    const declarado = ultimo([
      ...conConst,
      {
        op: 'declarar',
        linea: 4,
        nombre: 'v',
        tipo: 'int',
        valor: { apuntado: 'datos', indice: 0 },
      },
    ]);
    expect(valores(declarado)).toEqual([9, null, null, null, null]);
  });

  it('un this que apunta al heap no da acceso al arreglo (solo objetos de la pila)', () => {
    expect(() =>
      pasos([
        { op: 'nuevoEntero', linea: 1, nombre: 'p', valor: { entero: 3 } },
        {
          op: 'llamar',
          linea: 2,
          funcion: 'apilar',
          parametros: [{ nombre: 'this', tipo: 'PilaEstatica*', valor: { variable: 'p' } }],
        },
        { op: 'escribir', linea: 3, puntero: 'datos', indice: 0, valor: 1 },
      ]),
    ).toThrow(ErrorEscenario);
  });

  it('sin this (en main) el nombre no existe', () => {
    expect(() =>
      pasos([pilaEstatica(), { op: 'escribir', linea: 2, puntero: 'datos', indice: 0, valor: 1 }]),
    ).toThrow(ErrorEscenario);
    expect(() =>
      pasos([pilaEstatica(), { op: 'leer', linea: 2, puntero: 'datos', indice: 0 }]),
    ).toThrow(ErrorEscenario);
  });

  it('un this de otro tipo no da acceso al arreglo', () => {
    expect(() =>
      pasos([
        pilaEstatica(),
        llamar('apilar', [], 'ListaSimple*'),
        { op: 'escribir', linea: 4, puntero: 'datos', indice: 0, valor: 1 },
      ]),
    ).toThrow(ErrorEscenario);
  });

  it('una local con el mismo nombre tapa al arreglo del objeto', () => {
    expect(() =>
      pasos([
        pilaEstatica(),
        llamar('apilar'),
        { op: 'declarar', linea: 4, nombre: 'datos', tipo: 'int', valor: { entero: 0 } },
        { op: 'escribir', linea: 5, puntero: 'datos', indice: 0, valor: 1 },
      ]),
    ).toThrow(ErrorEscenario);
  });

  it('índices y valores fuera de rango, y nombres que no son campos', () => {
    const base = [pilaEstatica(), llamar('apilar')];
    for (const indice of [-1, 1.5, Number.NaN, 1e9, '0'] as unknown[]) {
      expect(() =>
        pasos([
          ...base,
          { op: 'escribir', linea: 4, puntero: 'datos', indice, valor: 1 } as Operacion,
        ]),
      ).toThrow(ErrorEscenario);
    }
    expect(() =>
      pasos([...base, { op: 'escribir', linea: 4, puntero: 'datos', indice: 0, valor: 100 }]),
    ).toThrow(ErrorEscenario);
    for (const nombre of ['__proto__', 'constructor', 'tope', 'toString']) {
      expect(() =>
        pasos([...base, { op: 'escribir', linea: 4, puntero: nombre, indice: 0, valor: 1 }]),
      ).toThrow(ErrorEscenario);
    }
  });

  it('el arreglo entero sigue sin nombrarse como valor', () => {
    expect(() =>
      pasos([
        pilaEstatica(),
        llamar('apilar'),
        { op: 'declarar', linea: 4, nombre: 'p', tipo: 'int', valor: { variable: 'datos' } },
      ]),
    ).toThrow(/se nombra una de sus celdas/);
  });
});

describe('desbordamiento: tope sin subir y ya subido, por las dos rutas', () => {
  const llena = [1, 2, 3, 4, 5];
  it('por this, datos[++tope] (tope aún en 4): «tope + 1 = 5»', () => {
    const fin = ultimo([
      pilaEstatica(5, 4, llena),
      llamar('apilar'),
      { op: 'escribir', linea: 4, puntero: 'datos', indice: 5, valor: 6 },
    ]);
    expect(fin.avisos[0]?.texto).toBe('desbordamiento: tope + 1 = 5 y datos solo llega hasta [4].');
  });
  it('por la ruta pila.datos, con tope ya en 5: «tope = 5»', () => {
    const fin = ultimo([
      pilaEstatica(5, 4, llena),
      { op: 'asignar', linea: 2, nombre: 'pila.tope', valor: { entero: 5 }, agrupar: true },
      { op: 'escribir', linea: 2, puntero: 'pila.datos', indice: 5, valor: 6 },
    ]);
    expect(fin.avisos[0]?.texto).toBe('desbordamiento: tope = 5 y datos solo llega hasta [4].');
    expect(valores(fin)).toEqual(llena);
  });
});
