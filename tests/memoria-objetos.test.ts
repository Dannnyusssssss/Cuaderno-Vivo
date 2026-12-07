// Motor de memoria, tercera parte: referencias (alias sin dirección propia),
// objetos en la pila con sus campos y destructor, copia superficial frente a
// copia profunda, entradas hostiles de lo nuevo y su dibujo en el build.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import DibujoMemoria from '../src/components/DibujoMemoria.astro';
import {
  DIRECCIONES,
  ErrorEscenario,
  TOPES,
  esCampoArreglo,
  generarPasos,
  type Escenario,
  type Operacion,
  type Paso,
  type Variable,
  type VariableObjeto,
  type VariableReferencia,
  type VariableSimple,
  textoDeValor,
} from '../src/engines/memoria.ts';
import { esPuntero, estadoVariable, textoDeReferencia } from '../src/lib/dibujo-memoria.ts';

const ultimo = (pasos: readonly Paso[]): Paso => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};
const escenario = (operaciones: readonly Operacion[], lineas = 40): Escenario => ({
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
/** Variable de un marco por nombre (marco -1 = el de arriba). */
const buscar = (p: Paso, nombre: string, marco = -1): Variable | undefined =>
  p.pila.at(marco)?.variables.find((v) => v.nombre === nombre);
const simple = (p: Paso, nombre: string, marco = -1): VariableSimple => {
  const v = buscar(p, nombre, marco);
  if (v?.forma !== 'simple') throw new Error(`«${nombre}» no es simple`);
  return v;
};
const objeto = (p: Paso, nombre: string, marco = -1): VariableObjeto => {
  const v = buscar(p, nombre, marco);
  if (v?.forma !== 'objeto') throw new Error(`«${nombre}» no es un objeto`);
  return v;
};
const referencia = (p: Paso, nombre: string, marco = -1): VariableReferencia => {
  const v = buscar(p, nombre, marco);
  if (v?.forma !== 'referencia') throw new Error(`«${nombre}» no es una referencia`);
  return v;
};
const campo = (o: VariableObjeto, nombre: string) => {
  const c = o.campos.find((x) => x.nombre === nombre);
  if (c === undefined || esCampoArreglo(c)) throw new Error(`sin campo ${nombre}`);
  return c;
};

/** `Arreglo nombre(n)` con su bloque en 0, como el constructor del ejercicio. */
const arreglo = (linea: number, nombre: string, valores: readonly number[]): Operacion => ({
  op: 'objeto',
  linea,
  nombre,
  tipo: 'Arreglo',
  campos: [
    { nombre: 'datos', tipo: 'int*', nuevoArreglo: valores },
    { nombre: 'tam', tipo: 'int', valor: { entero: valores.length } },
  ],
  destructor: { libera: 'datos', arreglo: true },
});

/** El intercambio con tres formas de pasar los parámetros (como Intercambio.cpp). */
const intercambio = (tipo: 'int' | 'int&'): Operacion[] => [
  entero(1, 'x', 3),
  entero(2, 'y', 8),
  {
    op: 'llamar',
    linea: 3,
    funcion: 'intercambiar',
    parametros: [
      { nombre: 'a', tipo, valor: { variable: 'x' } },
      { nombre: 'b', tipo, valor: { variable: 'y' } },
    ],
  },
  { op: 'declarar', linea: 4, nombre: 'aux', tipo: 'int', valor: { variable: 'a' } },
  { op: 'asignar', linea: 5, nombre: 'a', valor: { variable: 'b' } },
  { op: 'asignar', linea: 6, nombre: 'b', valor: { variable: 'aux' } },
  { op: 'volver', linea: 7 },
];

describe('referencias', () => {
  it('por referencia, a y b son x e y: el intercambio se ve afuera', () => {
    const pasos = generarPasos(escenario(intercambio('int&')));
    const dentro = pasos[2];
    if (dentro === undefined) throw new Error('sin paso');
    const a = referencia(dentro, 'a');
    expect(a.tipo).toBe('int&');
    expect(a.de).toEqual({ id: 'main@0.x', nombre: 'x', funcion: 'main' });
    expect('dir' in a).toBe(false);
    // a = b escribe en x (la de main) y lo dice.
    const asignacion = pasos[4];
    expect(asignacion?.mensaje).toBe('a es x: x ahora guarda 8.');
    expect(asignacion?.cambios).toEqual(['main@0.x']);
    const fin = ultimo(pasos);
    expect(simple(fin, 'x').valor).toEqual({ tipo: 'entero', n: 8 });
    expect(simple(fin, 'y').valor).toEqual({ tipo: 'entero', n: 3 });
  });

  it('por valor, a y b son copias: afuera no cambia nada', () => {
    const fin = ultimo(generarPasos(escenario(intercambio('int'))));
    expect(simple(fin, 'x').valor).toEqual({ tipo: 'entero', n: 3 });
    expect(simple(fin, 'y').valor).toEqual({ tipo: 'entero', n: 8 });
  });

  it('una referencia no ocupa lugar en la pila', () => {
    const pasos = generarPasos(escenario(intercambio('int&')));
    const conAux = pasos[3];
    if (conAux === undefined) throw new Error('sin paso');
    // x en 0x7ff0, y en 0x7fe8: aux toma el siguiente hueco, como si a y b no existieran.
    expect(simple(conAux, 'aux').dir).toBe(DIRECCIONES.pilaInicio - 2 * DIRECCIONES.pilaPaso);
  });

  it('una referencia a otra referencia nombra a la original; & da la dirección de la original', () => {
    const pasos = generarPasos(
      escenario([
        entero(1, 'x', 4),
        { op: 'declarar', linea: 2, nombre: 'r', tipo: 'int&', valor: { variable: 'x' } },
        { op: 'declarar', linea: 3, nombre: 's', tipo: 'int&', valor: { variable: 'r' } },
        { op: 'direccion', linea: 4, nombre: 'p', de: 's' },
        { op: 'escribir', linea: 5, puntero: 'p', valor: 9 },
      ]),
    );
    const fin = ultimo(pasos);
    expect(referencia(fin, 's').de.nombre).toBe('x');
    expect(simple(fin, 'p').valor).toMatchObject({ dir: simple(fin, 'x').dir });
    expect(simple(fin, 'x').valor).toEqual({ tipo: 'entero', n: 9 });
    expect(pasos[1]?.mensaje).toBe(
      'r es otro nombre de x: no ocupa lugar propio en la pila; lo que se haga con r se hace con x.',
    );
  });

  it('si la original sale de su ámbito, la referencia queda colgante (y usarla es un error)', () => {
    const ops: Operacion[] = [
      entero(1, 'x', 4),
      { op: 'declarar', linea: 2, nombre: 'r', tipo: 'int&', valor: { variable: 'x' } },
      { op: 'fuera', linea: 3, nombre: 'x' },
    ];
    const fin = ultimo(generarPasos(escenario(ops)));
    const r = referencia(fin, 'r');
    expect(fin.avisos).toContainEqual(
      expect.objectContaining({ tipo: 'colgante', objetivo: r.id }),
    );
    expect(estadoVariable(fin, r)).toBe('colgante');
    expect(textoDeReferencia(r, fin.pila[0] ?? { funcion: 'main', variables: [] })).toBe(
      'ya no nombra a nada',
    );
    expect(() =>
      generarPasos(
        escenario([...ops, { op: 'asignar', linea: 4, nombre: 'r', valor: { entero: 1 } }]),
      ),
    ).toThrow(ErrorEscenario);
  });

  it('el texto del dibujo dice de qué marco es la original', () => {
    const dentro = generarPasos(escenario(intercambio('int&')))[2];
    if (dentro === undefined) throw new Error('sin paso');
    const marco = dentro.pila[1];
    if (marco === undefined) throw new Error('sin marco');
    expect(textoDeReferencia(referencia(dentro, 'a'), marco)).toBe('es x (de main)');
  });
});

describe('objetos en la pila', () => {
  it('Arreglo original(3): el objeto en la pila con sus campos y sus enteros en el heap', () => {
    const pasos = generarPasos(escenario([arreglo(1, 'original', [0, 0, 0]), entero(2, 'n', 3)]));
    const tras = pasos[0];
    if (tras === undefined) throw new Error('sin paso');
    const o = objeto(tras, 'original');
    // Dos campos: ocupa 0x7ff0 y 0x7fe8; el objeto está en la dirección más baja.
    expect(o.dir).toBe(DIRECCIONES.pilaInicio - DIRECCIONES.pilaPaso);
    expect(o.campos.map((c) => [c.id, c.tipo])).toEqual([
      ['main@0.original.datos', 'int*'],
      ['main@0.original.tam', 'int'],
    ]);
    expect(campo(o, 'datos').valor).toEqual({ tipo: 'puntero', dir: 0x100 });
    expect(tras.heap[0]?.tipo).toBe('int[3]');
    expect(tras.cambios).toEqual(['main@0.original', 'bloque:0x100']);
    expect(tras.mensaje).toBe(
      'Se crea original (Arreglo) en la pila, en 0x7fe8; new[] reserva 3 int seguidos en el heap, desde 0x100 (12 bytes): datos = 0x100, tam = 3.',
    );
    // La siguiente variable va debajo del objeto.
    expect(simple(ultimo(pasos), 'n').dir).toBe(o.dir - DIRECCIONES.pilaPaso);
  });

  it('se escribe a través de un campo: original.datos y original.tam', () => {
    const fin = ultimo(
      generarPasos(
        escenario([
          arreglo(1, 'original', [0, 0, 0]),
          { op: 'escribir', linea: 2, puntero: 'original.datos', indice: 1, valor: 7 },
          { op: 'asignar', linea: 3, nombre: 'original.tam', valor: { entero: 2 } },
        ]),
      ),
    );
    expect(fin.heap[0]?.campos[1]?.valor).toEqual({ tipo: 'entero', n: 7 });
    expect(campo(objeto(fin, 'original'), 'tam').valor).toEqual({ tipo: 'entero', n: 2 });
    expect(fin.mensaje).toBe('original.tam ahora guarda 2.');
  });

  it('copia profunda: cada objeto con su bloque; al terminar, dos destructores en orden inverso', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'original', [5, 8]),
        arreglo(2, 'copia', [5, 8]),
        { op: 'volver', linea: 3 },
      ]),
    );
    const finales = pasos.slice(-3);
    expect(finales.map((p) => p.mensaje)).toEqual([
      'Termina main: se destruye copia; su destructor (~Arreglo) hace delete[] copia.datos y libera el bloque de 0x120.',
      'Termina main: se destruye original; su destructor (~Arreglo) hace delete[] original.datos y libera el bloque de 0x100.',
      'Termina main: sus variables de la pila desaparecen.',
    ]);
    // Mientras se destruye copia, original sigue en la pila.
    expect(finales[0]?.pila[0]?.variables.map((v) => v.nombre)).toEqual(['original']);
    const fin = ultimo(pasos);
    expect(fin.heap.every((b) => b.liberado)).toBe(true);
    expect(fin.avisos).toEqual([]);
  });

  it('copia superficial (Arreglo copia = original sin constructor de copia): doble liberación al final', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'original', [5, 8]),
        {
          op: 'declarar',
          linea: 2,
          nombre: 'copia',
          tipo: 'Arreglo',
          valor: { variable: 'original' },
        },
        { op: 'volver', linea: 3 },
      ]),
    );
    const copia = pasos[1];
    if (copia === undefined) throw new Error('sin paso');
    expect(campo(objeto(copia, 'copia'), 'datos').valor).toEqual(
      campo(objeto(copia, 'original'), 'datos').valor,
    );
    expect(copia.mensaje).toContain('copia superficial');
    expect(copia.heap).toHaveLength(1);
    // El primer destructor libera el bloque compartido: original.datos queda colgante.
    const primero = pasos[2];
    expect(primero?.avisos).toContainEqual(
      expect.objectContaining({ tipo: 'colgante', objetivo: 'main@0.original.datos' }),
    );
    const segundo = pasos[3];
    expect(segundo?.mensaje).toBe(
      'Termina main: se destruye original; su destructor (~Arreglo) hace delete[] sobre 0x100, que ya estaba liberado: doble liberación.',
    );
    expect(segundo?.avisos.map((a) => a.tipo)).toContain('doble-liberacion');
  });

  it('otro = copia sin operator= propio: el bloque viejo de otro queda en fuga', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'copia', [5, 8]),
        arreglo(2, 'otro', [0]),
        { op: 'asignar', linea: 3, nombre: 'otro', valor: { variable: 'copia' } },
      ]),
    );
    const fin = ultimo(pasos);
    expect(fin.mensaje).toBe(
      'otro = copia copia campo a campo (copia superficial): datos = 0x100, tam = 2.',
    );
    expect(fin.cambios).toEqual(['main@0.otro.datos', 'main@0.otro.tam']);
    expect(fin.avisos).toContainEqual(
      expect.objectContaining({ tipo: 'fuga', objetivo: 'bloque:0x120' }),
    );
  });

  it('operator= profundo (bloque nuevo, delete[] del viejo): sin fugas ni colgantes', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'copia', [5, 8]),
        arreglo(2, 'otro', [0]),
        { op: 'nuevoArreglo', linea: 3, nombre: 'nuevo', valores: [5, 8] },
        { op: 'liberar', linea: 4, puntero: 'otro.datos', arreglo: true },
        { op: 'asignar', linea: 5, nombre: 'otro.datos', valor: { variable: 'nuevo' } },
        { op: 'asignar', linea: 6, nombre: 'otro.tam', valor: { variable: 'copia.tam' } },
        { op: 'fuera', linea: 7, nombre: 'nuevo' },
        { op: 'volver', linea: 8 },
      ]),
    );
    expect(pasos[3]?.mensaje).toBe(
      'delete[] libera el bloque de 0x120. otro.datos sigue guardando 0x120.',
    );
    for (const p of pasos) expect(p.avisos.filter((a) => a.tipo !== 'colgante')).toEqual([]);
    expect(ultimo(pasos).avisos).toEqual([]);
    expect(ultimo(pasos).heap.every((b) => b.liberado)).toBe(true);
  });

  it('un campo puede recibir un arreglo nuevo: otro.datos = new int[2]', () => {
    const fin = ultimo(
      generarPasos(
        escenario([
          arreglo(1, 'otro', [0]),
          { op: 'liberar', linea: 2, puntero: 'otro.datos', arreglo: true },
          { op: 'nuevoArreglo', linea: 3, nombre: 'otro.datos', valores: [4, 6] },
        ]),
      ),
    );
    expect(campo(objeto(fin, 'otro'), 'datos').valor).toEqual({ tipo: 'puntero', dir: 0x120 });
    expect(fin.cambios).toEqual(['bloque:0x120', 'main@0.otro.datos']);
    expect(fin.avisos).toEqual([]);
  });

  it('Arreglo& mismo = otro: se escribe en otro a través de mismo y sin destructor propio', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'otro', [1, 2]),
        {
          op: 'declarar',
          linea: 2,
          nombre: 'mismo',
          tipo: 'Arreglo&',
          valor: { variable: 'otro' },
        },
        { op: 'asignar', linea: 3, nombre: 'mismo.tam', valor: { entero: 1 } },
        { op: 'volver', linea: 4 },
      ]),
    );
    expect(pasos[2]?.cambios).toEqual(['main@0.otro.tam']);
    // Un solo destructor (el de otro) y el cierre de main.
    expect(pasos.slice(3).map((p) => p.mensaje)).toEqual([
      'Termina main: se destruye otro; su destructor (~Arreglo) hace delete[] otro.datos y libera el bloque de 0x100.',
      'Termina main: sus variables de la pila desaparecen.',
    ]);
  });

  it('fuera de un objeto: su destructor corre en ese paso y su hueco se reutiliza', () => {
    const pasos = generarPasos(
      escenario([arreglo(1, 'tmp', [1]), { op: 'fuera', linea: 2, nombre: 'tmp' }, entero(3, 'n')]),
    );
    expect(pasos[1]?.mensaje).toBe(
      'Termina el bloque: se destruye tmp; su destructor (~Arreglo) hace delete[] tmp.datos y libera el bloque de 0x100.',
    );
    expect(pasos[1]?.pila[0]?.variables).toEqual([]);
    expect(simple(ultimo(pasos), 'n').dir).toBe(DIRECCIONES.pilaInicio);
  });

  it('un objeto pasado por valor se copia campo a campo y su destructor libera el bloque de afuera', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'original', [5]),
        {
          op: 'llamar',
          linea: 2,
          funcion: 'mostrar',
          parametros: [{ nombre: 'a', tipo: 'Arreglo', valor: { variable: 'original' } }],
        },
        { op: 'volver', linea: 3 },
      ]),
    );
    const trasVolver = ultimo(pasos);
    expect(trasVolver.avisos).toContainEqual(
      expect.objectContaining({ tipo: 'colgante', objetivo: 'main@0.original.datos' }),
    );
  });

  it('const Arreglo& no copia ni destruye', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'original', [5]),
        {
          op: 'llamar',
          linea: 2,
          funcion: 'mostrar',
          parametros: [{ nombre: 'a', tipo: 'const Arreglo&', valor: { variable: 'original' } }],
        },
        { op: 'volver', linea: 3 },
      ]),
    );
    expect(ultimo(pasos).avisos).toEqual([]);
    expect(ultimo(pasos).heap[0]?.liberado).toBe(false);
  });

  it('un destructor con el campo en NULL no libera nada; un objeto sin destructor solo sale', () => {
    const pasos = generarPasos(
      escenario([
        {
          op: 'objeto',
          linea: 1,
          nombre: 'vacio',
          tipo: 'Arreglo',
          campos: [
            { nombre: 'datos', tipo: 'int*', valor: { nulo: true } },
            { nombre: 'tam', tipo: 'int', valor: { entero: 0 } },
          ],
          destructor: { libera: 'datos', arreglo: true },
        },
        {
          op: 'objeto',
          linea: 2,
          nombre: 'punto',
          tipo: 'Punto',
          campos: [{ nombre: 'x', tipo: 'int', valor: { entero: 1 } }],
        },
        { op: 'volver', linea: 3 },
      ]),
    );
    expect(pasos.slice(2).map((p) => p.mensaje)).toEqual([
      'Termina main: se destruye punto (Punto) y sale de la pila con sus campos.',
      'Termina main: se destruye vacio; vacio.datos vale NULL, así que su destructor (~Arreglo) no libera nada.',
      'Termina main: sus variables de la pila desaparecen.',
    ]);
  });

  it('los escenarios sin objetos ni referencias no cambian: las variables siguen siendo simples', () => {
    const pasos = generarPasos(escenario(intercambio('int')));
    for (const p of pasos) {
      for (const m of p.pila) expect(m.variables.every((v) => v.forma === 'simple')).toBe(true);
    }
  });

  it('el peor caso con objetos no baja de la zona del heap', () => {
    const ops: Operacion[] = [];
    const campos = Array.from({ length: TOPES.campos }, (_, k) => ({
      nombre: `c${String(k)}`,
      tipo: 'int',
      valor: { entero: 0 },
    }));
    for (let m = 0; m < TOPES.marcos - 1 && ops.length < TOPES.operaciones; m++) {
      ops.push({ op: 'llamar', linea: 1, funcion: 'f', parametros: [] });
      for (let v = 0; v < TOPES.variablesPorMarco && ops.length < TOPES.operaciones; v++) {
        ops.push({ op: 'objeto', linea: 1, nombre: `o${String(v)}`, tipo: 'Punto', campos });
      }
    }
    const fin = ultimo(generarPasos(escenario(ops, 1)));
    const dirs = fin.pila.flatMap((m) =>
      m.variables.flatMap((v) => (v.forma === 'objeto' ? [v.dir] : [])),
    );
    expect(dirs.length).toBeGreaterThan(100);
    expect(Math.min(...dirs)).toBeGreaterThan(0x100 + TOPES.bloques * 0x40);
  });
});

describe('salida de ámbito y casos borde', () => {
  it('al volver, una referencia declarada después del objeto ya no está: nunca se ve colgante', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'otro', [1, 2]),
        {
          op: 'declarar',
          linea: 2,
          nombre: 'mismo',
          tipo: 'Arreglo&',
          valor: { variable: 'otro' },
        },
        { op: 'declarar', linea: 3, nombre: 'p', tipo: 'int*', valor: { variable: 'otro.datos' } },
        { op: 'volver', linea: 4 },
      ]),
    );
    for (const paso of pasos) expect(paso.avisos).toEqual([]);
    // El destructor de otro es el último paso antes del cierre: mismo y p ya salieron
    // sin paso propio, y otro sale en ese mismo paso.
    expect(pasos[3]?.mensaje).toContain('se destruye otro');
    expect(pasos[3]?.pila[0]?.variables).toEqual([]);
    expect(pasos).toHaveLength(5);
  });

  it('fuera de un objeto con una referencia viva: la referencia queda colgante', () => {
    const fin = ultimo(
      generarPasos(
        escenario([
          arreglo(1, 'tmp', [1]),
          { op: 'declarar', linea: 2, nombre: 'r', tipo: 'Arreglo&', valor: { variable: 'tmp' } },
          { op: 'fuera', linea: 3, nombre: 'tmp' },
        ]),
      ),
    );
    expect(fin.avisos).toContainEqual(
      expect.objectContaining({ tipo: 'colgante', objetivo: 'main@0.r' }),
    );
  });

  it('un destructor sin corchetes sobre un bloque de new[] avisa de la liberación incorrecta', () => {
    const fin = ultimo(
      generarPasos(
        escenario([
          { ...arreglo(1, 'o', [1]), destructor: { libera: 'datos', arreglo: false } } as Operacion,
          { op: 'volver', linea: 2 },
        ]),
      ),
    );
    const destructor = generarPasos(
      escenario([
        { ...arreglo(1, 'o', [1]), destructor: { libera: 'datos', arreglo: false } } as Operacion,
        { op: 'volver', linea: 2 },
      ]),
    )[1];
    expect(destructor?.avisos.map((a) => a.tipo)).toContain('liberacion-incorrecta');
    expect(fin.heap[0]?.liberado).toBe(true);
  });

  it('new y p->campo a través de una referencia a puntero (Nodo*& r = p)', () => {
    const fin = ultimo(
      generarPasos(
        escenario([
          { op: 'declarar', linea: 1, nombre: 'p', tipo: 'Nodo*', valor: { nulo: true } },
          { op: 'declarar', linea: 2, nombre: 'r', tipo: 'Nodo*&', valor: { variable: 'p' } },
          {
            op: 'nuevo',
            linea: 3,
            nombre: 'r',
            tipo: 'Nodo',
            campos: [{ nombre: 'dato', valor: { entero: 1 } }],
          },
          { op: 'campo', linea: 4, puntero: 'r', campo: 'dato', valor: { entero: 2 } },
        ]),
      ),
    );
    expect(simple(fin, 'p').valor).toEqual({ tipo: 'puntero', dir: 0x100 });
    expect(fin.heap[0]?.campos[0]?.valor).toEqual({ tipo: 'entero', n: 2 });
    expect(fin.avisos).toEqual([]);
  });

  it('copia por valor de un objeto con un campo Nodo*: los dos apuntan al mismo nodo', () => {
    const pasos = generarPasos(
      escenario([
        {
          op: 'nuevo',
          linea: 1,
          nombre: 'n',
          tipo: 'Nodo',
          campos: [{ nombre: 'dato', valor: { entero: 1 } }],
        },
        {
          op: 'objeto',
          linea: 2,
          nombre: 'lista',
          tipo: 'Lista',
          campos: [{ nombre: 'primero', tipo: 'Nodo*', valor: { variable: 'n' } }],
        },
        {
          op: 'llamar',
          linea: 3,
          funcion: 'f',
          parametros: [{ nombre: 'l', tipo: 'Lista', valor: { variable: 'lista' } }],
        },
      ]),
    );
    const fin = ultimo(pasos);
    expect(campo(objeto(fin, 'l'), 'primero').valor).toEqual(
      campo(objeto(fin, 'lista', 0), 'primero').valor,
    );
  });

  it('los mensajes caben en el tope con 6 campos y nombres de 16 caracteres', () => {
    const largo = (k: number) => `campolargo${String(k).padStart(6, '0')}`;
    const campos = [
      {
        nombre: largo(0),
        tipo: 'int*',
        nuevoArreglo: Array.from({ length: TOPES.elementosArreglo }, () => -999_999),
      },
      ...Array.from({ length: TOPES.campos - 1 }, (_, k) => ({
        nombre: largo(k + 1),
        tipo: 'int',
        valor: { entero: -999_999 },
      })),
    ];
    const obj = (linea: number, nombre: string): Operacion => ({
      op: 'objeto',
      linea,
      nombre,
      tipo: 'ClaseDeNombreLar',
      campos,
    });
    const pasos = generarPasos(
      escenario([
        obj(1, 'objetoconnombrea'),
        obj(2, 'objetoconnombreb'),
        {
          op: 'declarar',
          linea: 3,
          nombre: 'objetoconnombrec',
          tipo: 'ClaseDeNombreLar',
          valor: { variable: 'objetoconnombrea' },
        },
        {
          op: 'asignar',
          linea: 4,
          nombre: 'objetoconnombreb',
          valor: { variable: 'objetoconnombrea' },
        },
      ]),
    );
    for (const p of pasos) expect(p.mensaje.length).toBeLessThanOrEqual(TOPES.mensaje);
  });
});

describe('operaciones agrupadas y lectura por puntero', () => {
  it('agrupar: un solo paso con todos los cambios del grupo y su explicación', () => {
    const pasos = generarPasos(
      escenario([
        entero(1, 'x', 1),
        { op: 'declarar', linea: 2, nombre: 'y', tipo: 'int', valor: { entero: 2 }, agrupar: true },
        { op: 'asignar', linea: 2, nombre: 'x', valor: { entero: 5 }, agrupar: true },
        { op: 'nota', linea: 2, mensaje: 'Se crea y y x pasa a 5.' },
      ]),
    );
    expect(pasos).toHaveLength(2);
    expect(pasos[1]?.mensaje).toBe('Se crea y y x pasa a 5.');
    expect(pasos[1]?.cambios).toEqual(['main@0.y', 'main@0.x']);
  });

  it('agrupar conserva los avisos del grupo (un delete que no corresponde)', () => {
    const pasos = generarPasos(
      escenario([
        { op: 'nuevoArreglo', linea: 1, nombre: 'v', valores: [1] },
        { op: 'liberar', linea: 2, puntero: 'v', arreglo: false, agrupar: true },
        { op: 'nota', linea: 2, mensaje: 'Libera sin corchetes.' },
      ]),
    );
    expect(ultimo(pasos).avisos.map((a) => a.tipo)).toContain('liberacion-incorrecta');
  });

  it('textos fijados: *p en la pila, new[] de un solo int y nombres de función de 32', () => {
    const pasos = generarPasos(
      escenario([
        entero(1, 'x', 4),
        { op: 'direccion', linea: 2, nombre: 'p', de: 'x' },
        { op: 'escribir', linea: 3, puntero: 'p', valor: 6 },
        { op: 'nuevoArreglo', linea: 4, nombre: 'v', valores: [1] },
        { op: 'llamar', linea: 5, funcion: `f${'x'.repeat(31)}`, parametros: [] },
      ]),
    );
    expect(pasos[2]?.mensaje).toBe('*p es la variable de 0x7ff0, x: ahora vale 6.');
    expect(pasos[3]?.mensaje).toBe(
      'new[] reserva 1 int en el heap, en 0x100 (4 bytes); v guarda 0x100.',
    );
    expect(pasos[4]?.pila[1]?.funcion).toHaveLength(32);
  });

  it('agrupar con varios destructores: un paso con todos sus cambios y avisos', () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'a', [1]),
        { op: 'declarar', linea: 2, nombre: 'b', tipo: 'Arreglo', valor: { variable: 'a' } },
        { op: 'volver', linea: 3, agrupar: true },
        { op: 'nota', linea: 3, mensaje: 'Dos destructores, un bloque.' },
      ]),
    );
    const fin = ultimo(pasos);
    expect(pasos).toHaveLength(3);
    expect(fin.cambios).toEqual(['bloque:0x100']);
    expect(fin.avisos.map((a) => a.tipo)).toContain('doble-liberacion');
  });

  it('new int(x): un int suelto en el heap que se lee, se escribe y se libera con delete', () => {
    const pasos = generarPasos(
      escenario([
        entero(1, 'x', 5),
        { op: 'nuevoEntero', linea: 2, nombre: 'p', valor: { variable: 'x' } },
        { op: 'leer', linea: 3, puntero: 'p' },
        { op: 'escribir', linea: 4, puntero: 'p', valor: 10 },
        { op: 'nuevoEntero', linea: 5, nombre: 'p', valor: { entero: 1 } },
        { op: 'liberar', linea: 6, puntero: 'p', arreglo: true },
      ]),
    );
    expect(pasos[1]?.heap[0]).toMatchObject({ tipo: 'int', arreglo: false });
    expect(pasos[2]?.mensaje).toBe('*p lee el int del heap en 0x100: vale 5.');
    expect(pasos[2]?.cambios).toEqual(['campo:0x100.valor']);
    expect(pasos[3]?.mensaje).toBe('*p es el int del heap en 0x100: ahora vale 10.');
    // Reasignar p sin delete deja el primer int en fuga; delete[] sobre un new es incorrecto.
    expect(pasos[4]?.avisos.map((a) => a.tipo)).toContain('fuga');
    expect(ultimo(pasos).avisos.map((a) => a.tipo)).toContain('liberacion-incorrecta');
  });

  it('new int[n] sin inicializar se muestra «?» y se puede escribir; *p a una local se lee', () => {
    const pasos = generarPasos(
      escenario([
        { op: 'nuevoArreglo', linea: 1, nombre: 'v', valores: [null, null] },
        { op: 'escribir', linea: 2, puntero: 'v', indice: 1, valor: 3 },
        { op: 'leer', linea: 3, puntero: 'v', indice: 1 },
        entero(4, 'x', 2),
        { op: 'direccion', linea: 5, nombre: 'q', de: 'x' },
        { op: 'leer', linea: 6, puntero: 'q' },
      ]),
    );
    expect(pasos[0]?.heap[0]?.campos.map((c) => textoDeValor(c.valor))).toEqual(['?', '?']);
    expect(pasos[1]?.heap[0]?.campos.map((c) => textoDeValor(c.valor))).toEqual(['?', '3']);
    expect(pasos[2]?.mensaje).toBe('v + 1 es 0x104, 4 bytes después de v: *(v + 1) vale 3.');
    expect(ultimo(pasos).mensaje).toBe('*q lee la variable de 0x7fe8, x: vale 2.');
  });

  it('*a lee la variable apuntada; *(v + i), el elemento i', () => {
    const fin = ultimo(
      generarPasos(
        escenario([
          entero(1, 'x', 4),
          { op: 'direccion', linea: 2, nombre: 'p', de: 'x' },
          { op: 'declarar', linea: 3, nombre: 'a', tipo: 'int', valor: { apuntado: 'p' } },
          { op: 'nuevoArreglo', linea: 4, nombre: 'v', valores: [7, 9] },
          {
            op: 'declarar',
            linea: 5,
            nombre: 'b',
            tipo: 'int',
            valor: { apuntado: 'v', indice: 1 },
          },
        ]),
      ),
    );
    expect(simple(fin, 'a').valor).toEqual({ tipo: 'entero', n: 4 });
    expect(simple(fin, 'b').valor).toEqual({ tipo: 'entero', n: 9 });
  });
});

describe('entradas hostiles de referencias y objetos', () => {
  const base = [arreglo(1, 'original', [1, 2]), entero(2, 'x', 1)];
  const con = (...ops: unknown[]): unknown => escenario([...base, ...(ops as Operacion[])]);
  const objetoCon = (extra: Record<string, unknown>): unknown =>
    con({
      op: 'objeto',
      linea: 3,
      nombre: 'o',
      tipo: 'Punto',
      campos: [{ nombre: 'x', tipo: 'int', valor: { entero: 1 } }],
      ...extra,
    });
  const casos: [string, unknown][] = [
    ['objeto sin campos', objetoCon({ campos: [] })],
    [
      'objeto con demasiados campos',
      objetoCon({
        campos: Array.from({ length: TOPES.campos + 1 }, (_, k) => ({
          nombre: `c${String(k)}`,
          tipo: 'int',
          valor: { entero: 0 },
        })),
      }),
    ],
    ['campos que no son lista', objetoCon({ campos: 'x' })],
    [
      'campo repetido',
      objetoCon({
        campos: [
          { nombre: 'x', tipo: 'int', valor: { entero: 0 } },
          { nombre: 'x', tipo: 'int', valor: { entero: 0 } },
        ],
      }),
    ],
    [
      'campo de tipo objeto',
      objetoCon({ campos: [{ nombre: 'x', tipo: 'Arreglo', valor: { entero: 0 } }] }),
    ],
    ['campo sin tipo', objetoCon({ campos: [{ nombre: 'x', valor: { entero: 0 } }] })],
    [
      'campo int con una dirección',
      objetoCon({ campos: [{ nombre: 'x', tipo: 'int', valor: { nulo: true } }] }),
    ],
    [
      'new int[] en un campo int',
      objetoCon({ campos: [{ nombre: 'x', tipo: 'int', nuevoArreglo: [1] }] }),
    ],
    [
      'new int[] vacío en un campo',
      objetoCon({ campos: [{ nombre: 'x', tipo: 'int*', nuevoArreglo: [] }] }),
    ],
    [
      'new int[] que no es lista',
      objetoCon({ campos: [{ nombre: 'x', tipo: 'int*', nuevoArreglo: 3 }] }),
    ],
    ['tipo de objeto en minúscula', objetoCon({ tipo: 'punto' })],
    ['tipo de objeto con puntero', objetoCon({ tipo: 'Punto*' })],
    ['destructor que libera un int', objetoCon({ destructor: { libera: 'x', arreglo: false } })],
    [
      'destructor de un campo que no existe',
      objetoCon({ destructor: { libera: 'nada', arreglo: true } }),
    ],
    [
      'destructor sin booleano',
      con({
        op: 'objeto',
        linea: 3,
        nombre: 'o',
        tipo: 'Arreglo',
        campos: [{ nombre: 'datos', tipo: 'int*', valor: { nulo: true } }],
        destructor: { libera: 'datos', arreglo: 'sí' },
      }),
    ],
    ['destructor que no es objeto', objetoCon({ destructor: 'datos' })],
    ['objeto con nombre repetido', objetoCon({ nombre: 'x' })],
    [
      'referencia a un literal',
      con({ op: 'declarar', linea: 3, nombre: 'r', tipo: 'int&', valor: { entero: 1 } }),
    ],
    [
      'referencia a NULL',
      con({ op: 'declarar', linea: 3, nombre: 'r', tipo: 'int&', valor: { nulo: true } }),
    ],
    [
      'referencia a una variable que no existe',
      con({ op: 'declarar', linea: 3, nombre: 'r', tipo: 'int&', valor: { variable: 'z' } }),
    ],
    [
      'referencia a un campo',
      con({
        op: 'declarar',
        linea: 3,
        nombre: 'r',
        tipo: 'int&',
        valor: { variable: 'original.tam' },
      }),
    ],
    [
      'referencia de otro tipo',
      con({ op: 'declarar', linea: 3, nombre: 'r', tipo: 'Nodo*&', valor: { variable: 'x' } }),
    ],
    [
      'referencia a objeto de otra clase',
      con({
        op: 'declarar',
        linea: 3,
        nombre: 'r',
        tipo: 'Punto&',
        valor: { variable: 'original' },
      }),
    ],
    [
      'referencia doble',
      con({ op: 'declarar', linea: 3, nombre: 'r', tipo: 'int&&', valor: { variable: 'x' } }),
    ],
    [
      'parámetro referencia a un literal',
      con({
        op: 'llamar',
        linea: 3,
        funcion: 'f',
        parametros: [{ nombre: 'a', tipo: 'int&', valor: { entero: 1 } }],
      }),
    ],
    [
      'parámetro objeto de otra clase',
      con({
        op: 'llamar',
        linea: 3,
        funcion: 'f',
        parametros: [{ nombre: 'a', tipo: 'Punto', valor: { variable: 'original' } }],
      }),
    ],
    [
      'parámetro objeto desde un int',
      con({
        op: 'llamar',
        linea: 3,
        funcion: 'f',
        parametros: [{ nombre: 'a', tipo: 'Arreglo', valor: { variable: 'x' } }],
      }),
    ],
    [
      'copia de objeto desde un int',
      con({ op: 'declarar', linea: 3, nombre: 'c', tipo: 'Arreglo', valor: { variable: 'x' } }),
    ],
    [
      'copia de objeto desde un literal',
      con({ op: 'declarar', linea: 3, nombre: 'c', tipo: 'Arreglo', valor: { entero: 1 } }),
    ],
    [
      'copia de objeto de otra clase',
      con({
        op: 'declarar',
        linea: 3,
        nombre: 'c',
        tipo: 'Punto',
        valor: { variable: 'original' },
      }),
    ],
    [
      'un objeto entero donde va un valor',
      con({ op: 'declarar', linea: 3, nombre: 'y', tipo: 'int', valor: { variable: 'original' } }),
    ],
    [
      'asignar un int a un objeto',
      con({ op: 'asignar', linea: 3, nombre: 'original', valor: { variable: 'x' } }),
    ],
    [
      'asignar un objeto a un int',
      con({ op: 'asignar', linea: 3, nombre: 'x', valor: { variable: 'original' } }),
    ],
    [
      'ruta de tres partes',
      con({ op: 'asignar', linea: 3, nombre: 'original.datos.x', valor: { entero: 1 } }),
    ],
    [
      'ruta a un campo de un int',
      con({ op: 'asignar', linea: 3, nombre: 'x.tam', valor: { entero: 1 } }),
    ],
    [
      'ruta a un campo que no existe',
      con({ op: 'asignar', linea: 3, nombre: 'original.nada', valor: { entero: 1 } }),
    ],
    [
      'ruta con mayúscula inicial',
      con({ op: 'asignar', linea: 3, nombre: 'Original.tam', valor: { entero: 1 } }),
    ],
    [
      'campo int con una dirección al asignar',
      con({ op: 'asignar', linea: 3, nombre: 'original.tam', valor: { nulo: true } }),
    ],
    [
      'escribir por un campo int',
      con({ op: 'escribir', linea: 3, puntero: 'original.tam', valor: 1 }),
    ],
    [
      'escribir fuera del arreglo por un campo',
      con({ op: 'escribir', linea: 3, puntero: 'original.datos', indice: 2, valor: 1 }),
    ],
    [
      'liberar un campo int',
      con({ op: 'liberar', linea: 3, puntero: 'original.tam', arreglo: false }),
    ],
    [
      'liberar el objeto entero',
      con({ op: 'liberar', linea: 3, puntero: 'original', arreglo: true }),
    ],
    [
      'new int[] en un campo int',
      con({ op: 'nuevoArreglo', linea: 3, nombre: 'original.tam', valores: [1] }),
    ],
    ['dirección de un objeto', con({ op: 'direccion', linea: 3, nombre: 'p', de: 'original' })],
    ['dirección con ruta', con({ op: 'direccion', linea: 3, nombre: 'p', de: 'original.tam' })],
    ['agrupar que no es booleano', con({ op: 'nota', linea: 3, mensaje: 'x', agrupar: 'sí' })],
    ['la última operación agrupada', con({ op: 'nota', linea: 3, mensaje: 'x', agrupar: true })],
    [
      'leer un int sin inicializar',
      con(
        { op: 'nuevoArreglo', linea: 3, nombre: 'v', valores: [null] },
        { op: 'leer', linea: 4, puntero: 'v' },
      ),
    ],
    [
      'copiar un int sin inicializar',
      con(
        { op: 'nuevoArreglo', linea: 3, nombre: 'v', valores: [null] },
        { op: 'declarar', linea: 4, nombre: 'y', tipo: 'int', valor: { apuntado: 'v' } },
      ),
    ],
    [
      '*(p + 1) sobre un int suelto',
      con(
        { op: 'nuevoEntero', linea: 3, nombre: 'p', valor: { entero: 1 } },
        { op: 'leer', linea: 4, puntero: 'p', indice: 1 },
      ),
    ],
    [
      '*p sobre un new int ya liberado',
      con(
        { op: 'nuevoEntero', linea: 3, nombre: 'p', valor: { entero: 1 } },
        { op: 'liberar', linea: 4, puntero: 'p', arreglo: false },
        { op: 'escribir', linea: 5, puntero: 'p', valor: 2 },
      ),
    ],
    [
      'escribir *(p + 1) sobre un int suelto',
      con(
        { op: 'nuevoEntero', linea: 3, nombre: 'p', valor: { entero: 1 } },
        { op: 'escribir', linea: 4, puntero: 'p', indice: 1, valor: 2 },
      ),
    ],
    [
      'new int en un Nodo*',
      con(
        { op: 'declarar', linea: 3, nombre: 'n', tipo: 'Nodo*', valor: { nulo: true } },
        { op: 'nuevoEntero', linea: 4, nombre: 'n', valor: { entero: 1 } },
      ),
    ],
    [
      'new int a través de una referencia const',
      con(
        { op: 'declarar', linea: 3, nombre: 'p', tipo: 'int*', valor: { nulo: true } },
        { op: 'declarar', linea: 4, nombre: 'r', tipo: 'const int*&', valor: { variable: 'p' } },
        { op: 'nuevoEntero', linea: 5, nombre: 'r', valor: { entero: 1 } },
      ),
    ],
    ['leer con un puntero que no es texto', con({ op: 'leer', linea: 3, puntero: 7 })],
    [
      'new int con una dirección',
      con({ op: 'nuevoEntero', linea: 3, nombre: 'p', valor: { nulo: true } }),
    ],
    [
      'new int en una variable int',
      con({ op: 'nuevoEntero', linea: 3, nombre: 'x', valor: { entero: 1 } }),
    ],
    [
      'new int con ruta',
      con({ op: 'nuevoEntero', linea: 3, nombre: 'original.datos', valor: { entero: 1 } }),
    ],
    ['leer por un puntero a objeto', con({ op: 'leer', linea: 3, puntero: 'original' })],
    ['leer por un int', con({ op: 'leer', linea: 3, puntero: 'x' })],
    [
      'arreglo con un valor que no es entero ni null',
      con({ op: 'nuevoArreglo', linea: 3, nombre: 'v', valores: ['?'] }),
    ],
    [
      '*(datos + i) con índice null',
      con({
        op: 'declarar',
        linea: 3,
        nombre: 'y',
        tipo: 'int',
        valor: { apuntado: 'original.datos', indice: null },
      }),
    ],
    [
      '*(p + 1) con p a una variable de la pila',
      con(
        { op: 'direccion', linea: 3, nombre: 'p', de: 'x' },
        { op: 'declarar', linea: 4, nombre: 'y', tipo: 'int', valor: { apuntado: 'p', indice: 1 } },
      ),
    ],
    [
      '*p con la variable apuntada fuera de su ámbito',
      con(
        { op: 'direccion', linea: 3, nombre: 'p', de: 'x' },
        { op: 'fuera', linea: 4, nombre: 'x' },
        { op: 'declarar', linea: 5, nombre: 'y', tipo: 'int', valor: { apuntado: 'p' } },
      ),
    ],
    [
      '*p con p entero',
      con({ op: 'declarar', linea: 3, nombre: 'y', tipo: 'int', valor: { apuntado: 'x' } }),
    ],
    [
      '*(datos + i) fuera del arreglo',
      con({
        op: 'declarar',
        linea: 3,
        nombre: 'y',
        tipo: 'int',
        valor: { apuntado: 'original.datos', indice: 2 },
      }),
    ],
    [
      '*(datos + i) con índice negativo',
      con({
        op: 'declarar',
        linea: 3,
        nombre: 'y',
        tipo: 'int',
        valor: { apuntado: 'original.datos', indice: -1 },
      }),
    ],
    [
      '*(datos + i) con índice no entero',
      con({
        op: 'declarar',
        linea: 3,
        nombre: 'y',
        tipo: 'int',
        valor: { apuntado: 'original.datos', indice: 0.5 },
      }),
    ],
    [
      '*(datos + i) con índice de texto',
      con({
        op: 'declarar',
        linea: 3,
        nombre: 'y',
        tipo: 'int',
        valor: { apuntado: 'original.datos', indice: '0' },
      }),
    ],
    [
      '*p de un bloque liberado',
      con(
        { op: 'liberar', linea: 3, puntero: 'original.datos', arreglo: true },
        {
          op: 'declarar',
          linea: 4,
          nombre: 'y',
          tipo: 'int',
          valor: { apuntado: 'original.datos' },
        },
      ),
    ],
    [
      '*p con p en NULL',
      con(
        { op: 'declarar', linea: 3, nombre: 'p', tipo: 'int*', valor: { nulo: true } },
        { op: 'declarar', linea: 4, nombre: 'y', tipo: 'int', valor: { apuntado: 'p' } },
      ),
    ],
    [
      'nombre de función de más de 32 caracteres',
      con({ op: 'llamar', linea: 3, funcion: `f${'x'.repeat(32)}`, parametros: [] }),
    ],
    [
      'nombre de función con mayúscula inicial',
      con({ op: 'llamar', linea: 3, funcion: 'Mostrar', parametros: [] }),
    ],
    [
      'asignar entre objetos de la misma clase con campos distintos',
      con(
        {
          op: 'objeto',
          linea: 3,
          nombre: 'raro',
          tipo: 'Arreglo',
          campos: [{ nombre: 'tam', tipo: 'int', valor: { entero: 1 } }],
        },
        { op: 'asignar', linea: 4, nombre: 'raro', valor: { variable: 'original' } },
      ),
    ],
    [
      'asignar a través de una referencia const',
      con(
        { op: 'declarar', linea: 3, nombre: 'r', tipo: 'const int&', valor: { variable: 'x' } },
        { op: 'asignar', linea: 4, nombre: 'r', valor: { entero: 2 } },
      ),
    ],
    [
      'asignar un campo a través de una referencia const',
      con(
        {
          op: 'declarar',
          linea: 3,
          nombre: 'r',
          tipo: 'const Arreglo&',
          valor: { variable: 'original' },
        },
        { op: 'asignar', linea: 4, nombre: 'r.tam', valor: { entero: 2 } },
      ),
    ],
    [
      'asignar un objeto entero a través de una referencia const',
      con(
        {
          op: 'objeto',
          linea: 3,
          nombre: 'otro',
          tipo: 'Arreglo',
          campos: [
            { nombre: 'datos', tipo: 'int*', valor: { nulo: true } },
            { nombre: 'tam', tipo: 'int', valor: { entero: 0 } },
          ],
        },
        {
          op: 'declarar',
          linea: 4,
          nombre: 'r',
          tipo: 'const Arreglo&',
          valor: { variable: 'original' },
        },
        { op: 'asignar', linea: 5, nombre: 'r', valor: { variable: 'otro' } },
      ),
    ],
    [
      'new int[] en un campo a través de una referencia const',
      con(
        {
          op: 'declarar',
          linea: 3,
          nombre: 'r',
          tipo: 'const Arreglo&',
          valor: { variable: 'original' },
        },
        { op: 'nuevoArreglo', linea: 4, nombre: 'r.datos', valores: [1] },
      ),
    ],
    [
      'destructor que libera una variable de la pila',
      con(
        {
          op: 'objeto',
          linea: 3,
          nombre: 'o',
          tipo: 'Caja',
          campos: [{ nombre: 'p', tipo: 'int*', valor: { direccionDe: 'x' } }],
          destructor: { libera: 'p', arreglo: false },
        },
        { op: 'fuera', linea: 4, nombre: 'o' },
      ),
    ],
  ];

  it('las bases de los casos son válidas (cada caso falla por su cambio, no por la base)', () => {
    expect(generarPasos(con())).toHaveLength(2);
    expect(generarPasos(objetoCon({}))).toHaveLength(3);
  });

  it.each(casos)('%s → ErrorEscenario', (_caso, entrada) => {
    expect(() => generarPasos(entrada)).toThrow(ErrorEscenario);
  });
});

describe('dibujo del build con objetos y referencias', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });

  it('objeto: sus campos con tipo, id y valor; referencia: «es …» y sin dirección', async () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'original', [5, 8]),
        {
          op: 'llamar',
          linea: 2,
          funcion: 'mostrar',
          parametros: [{ nombre: 'a', tipo: 'const Arreglo&', valor: { variable: 'original' } }],
        },
      ]),
    );
    const html = await contenedor.renderToString(DibujoMemoria, { props: { paso: ultimo(pasos) } });
    expect(html).toContain('class="var var--objeto"');
    expect(html).toContain('class="var__campos"');
    expect(html).toContain('data-id="main@0.original.datos"');
    expect(html).toMatch(/datos <span class="var__tipo">int\*<\/span>/);
    expect(html).toContain('class="var var--referencia"');
    expect(html).toContain('es original (de main)');
    expect(html).toContain('otro nombre: sin dirección propia');
    // El elemento de la referencia no muestra ninguna dirección.
    const ref = /<li class="var var--referencia"[^>]*>([\s\S]*?)<\/li>/.exec(html)?.[1] ?? '';
    expect(ref).not.toMatch(/0x[0-9a-f]+/);
  });

  it('un campo de objeto colgante lleva su etiqueta escrita, no solo el color', async () => {
    const pasos = generarPasos(
      escenario([
        arreglo(1, 'original', [5]),
        {
          op: 'declarar',
          linea: 2,
          nombre: 'copia',
          tipo: 'Arreglo',
          valor: { variable: 'original' },
        },
        { op: 'fuera', linea: 3, nombre: 'copia' },
      ]),
    );
    const html = await contenedor.renderToString(DibujoMemoria, { props: { paso: ultimo(pasos) } });
    const campoDatos =
      /<div class="campo" data-id="main@0\.original\.datos"[^>]*>([\s\S]*?)<\/div>/.exec(
        html,
      )?.[0] ?? '';
    expect(campoDatos).toContain('data-estado="colgante"');
    expect(campoDatos).toContain('✗ colgante');
    const isla = readFileSync('src/islands/dibujo-memoria.ts', 'utf8');
    expect(isla).toContain('textoAviso(paso, c.id)');
  });
});

// Color de los punteros (Hito 3.4 A): data-puntero solo en un puntero con
// dirección y nunca dentro de un bloque liberado, igual en el build y en la isla.
describe('data-puntero: build e isla con la misma condición', () => {
  it('esPuntero: puntero con dirección sí; NULL y enteros no', () => {
    expect(esPuntero({ tipo: 'puntero', dir: 0x1000 })).toBe(true);
    expect(esPuntero({ tipo: 'puntero', dir: null })).toBe(false);
    expect(esPuntero({ tipo: 'entero', n: 4096 })).toBe(false);
  });

  it('el build usa esPuntero en los tres sitios y salta los campos de un bloque liberado', () => {
    const dibujo = readFileSync('src/components/DibujoMemoria.astro', 'utf8');
    expect(dibujo.match(/data-puntero=\{esPuntero\(/g)).toHaveLength(2);
    expect(dibujo).toContain("data-puntero={!b.liberado && esPuntero(c.valor) ? '' : undefined}");
  });

  it('la isla marca data-puntero con la misma condición y solo fuera de los bloques liberados', () => {
    const isla = readFileSync('src/islands/dibujo-memoria.ts', 'utf8');
    expect(isla).toMatch(
      /if \(valor\.tipo === 'puntero' && valor\.dir !== null\) \{[^}]*dataset\['puntero'\] = '';/,
    );
    expect(isla.match(/apuntaA\(/g)).toHaveLength(4);
    expect(isla).toContain('if (!b.liberado) apuntaA(valor, c.valor);');
  });
});

describe('Unidad 1.1: operadores, this y plantillas instanciadas con int', () => {
  const esc = (operaciones: readonly Operacion[]): Escenario => ({
    lineas: 9,
    funcion: 'main',
    operaciones,
  });
  const fraccion = (nombre: string): Operacion => ({
    op: 'objeto',
    linea: 1,
    nombre,
    tipo: 'Fraccion',
    campos: [
      { nombre: 'num', tipo: 'int', valor: { entero: 1 } },
      { nombre: 'den', tipo: 'int', valor: { entero: 2 } },
    ],
  });
  const llamada = (funcion: string, tipoThis = 'const Fraccion*'): Operacion => ({
    op: 'llamar',
    linea: 2,
    funcion,
    parametros: [{ nombre: 'this', tipo: tipoThis, valor: { direccionDe: 'a' } }],
  });

  it('operator+ es un nombre de función; this guarda la dirección del objeto', () => {
    const pasos = generarPasos(esc([fraccion('a'), llamada('operator+')]));
    const marco = ultimo(pasos).pila[1];
    expect(marco?.funcion).toBe('operator+');
    const a = ultimo(pasos).pila[0]?.variables[0] as VariableObjeto;
    const self = marco?.variables[0] as VariableSimple;
    expect(self.valor).toMatchObject({ tipo: 'puntero', dir: a.dir });
    expect(ultimo(pasos).avisos).toEqual([]);
  });

  it('solo los operadores de la lista blanca', () => {
    for (const nombre of ['operator%', 'operator+(', 'Operator+', 'operator++', 'operator<<<']) {
      expect(() => generarPasos(esc([fraccion('a'), llamada(nombre)])), nombre).toThrow(
        ErrorEscenario,
      );
    }
  });

  it('this puede ser const solo en un puntero a clase', () => {
    expect(() =>
      generarPasos(esc([fraccion('a'), llamada('operator+', 'Fraccion*')])),
    ).not.toThrow();
    expect(() => generarPasos(esc([fraccion('a'), llamada('operator+', 'const int*')]))).toThrow(
      ErrorEscenario,
    );
  });

  it('Vector<int> es un tipo de objeto; otra instancia u otra forma, no', () => {
    const vector = (tipo: string): Operacion => ({
      op: 'objeto',
      linea: 1,
      nombre: 'v',
      tipo,
      campos: [{ nombre: 'cantidad', tipo: 'int', valor: { entero: 0 } }],
    });
    expect(() => generarPasos(esc([vector('Vector<int>')]))).not.toThrow();
    for (const tipo of ['Vector<double>', 'Vector<T>', 'Vector<int', 'Vector<int><int>']) {
      expect(() => generarPasos(esc([vector(tipo)])), tipo).toThrow(ErrorEscenario);
    }
    const ref: Operacion = {
      op: 'declarar',
      linea: 2,
      nombre: 'mismo',
      tipo: 'Vector<int>&',
      valor: { variable: 'v' },
    };
    expect(() => generarPasos(esc([vector('Vector<int>'), ref]))).not.toThrow();
  });
});
