// Motor de memoria: un método que lee y escribe los campos de su objeto a través
// de `this` (Hito 5 B0). Dentro de ListaSimple::insertarInicio, `primero = nuevo;`
// es `this->primero = nuevo;`: el objeto vive en el marco de main y el método
// solo tiene su dirección. Incluye las entradas hostiles de lo nuevo.

import { describe, expect, it } from 'vitest';
import {
  ErrorEscenario,
  esCampoArreglo,
  generarPasos,
  type Escenario,
  type Operacion,
  type Paso,
  type VariableObjeto,
  type VariableSimple,
} from '../src/engines/memoria.ts';

const esc = (operaciones: readonly Operacion[]): Escenario => ({
  lineas: 30,
  funcion: 'main',
  operaciones,
});
const ultimo = (pasos: readonly Paso[]): Paso => {
  const p = pasos.at(-1);
  if (p === undefined) throw new Error('sin pasos');
  return p;
};
const lista = (
  campos: Extract<Operacion, { op: 'objeto' }>['campos'] = CAMPOS_LISTA,
): Operacion => ({
  op: 'objeto',
  linea: 1,
  nombre: 'lista',
  tipo: 'ListaSimple',
  campos,
});
const CAMPOS_LISTA = [
  { nombre: 'primero', tipo: 'Nodo*', valor: { nulo: true } },
  { nombre: 'cantidad', tipo: 'int', valor: { entero: 0 } },
] as const;
const llamar = (valor: number, self: object = { direccionDe: 'lista' }): Operacion =>
  ({
    op: 'llamar',
    linea: 2,
    funcion: 'insertarInicio',
    parametros: [
      { nombre: 'this', tipo: 'ListaSimple*', valor: self },
      { nombre: 'valor', tipo: 'int', valor: { entero: valor } },
    ],
  }) as Operacion;
/** El cuerpo correcto de insertarInicio: nuevo, nuevo->setSig(primero), primero = nuevo, cantidad++. */
const insertarInicio = (valor: number, cantidad: number): Operacion[] => [
  llamar(valor),
  {
    op: 'nuevo',
    linea: 3,
    nombre: 'nuevo',
    tipo: 'Nodo',
    campos: [
      { nombre: 'dato', valor: { variable: 'valor' } },
      { nombre: 'sig', valor: { nulo: true } },
    ],
  },
  {
    op: 'campo',
    linea: 4,
    puntero: 'nuevo',
    campo: 'sig',
    valor: { campo: 'primero', de: 'this' },
  },
  { op: 'campo', linea: 5, puntero: 'this', campo: 'primero', valor: { variable: 'nuevo' } },
  { op: 'campo', linea: 6, puntero: 'this', campo: 'cantidad', valor: { entero: cantidad } },
  { op: 'volver', linea: 7 },
];
const objetoLista = (p: Paso): VariableObjeto => {
  const v = p.pila[0]?.variables.find((x) => x.nombre === 'lista');
  if (v?.forma !== 'objeto') throw new Error('sin lista');
  return v;
};
const campoDe = (o: VariableObjeto, nombre: string) => {
  const c = o.campos.find((x) => x.nombre === nombre);
  if (c === undefined || esCampoArreglo(c)) throw new Error(`sin campo ${nombre}`);
  return c;
};
const dirDe = (valor: { tipo: string; dir?: number | null }): number | null =>
  valor.tipo === 'puntero' ? (valor.dir ?? null) : null;

describe('campos del objeto a través de this', () => {
  it('primero = nuevo escribe el campo del objeto de main, no una variable del método', () => {
    const pasos = generarPasos(esc([lista(), ...insertarInicio(5, 1)]));
    const enlace = pasos.find((p) => p.linea === 5);
    expect(enlace?.mensaje).toContain('El campo primero de lista (por this) ahora guarda 0x');
    const fin = ultimo(pasos);
    const o = objetoLista(fin);
    const bloque = fin.heap[0];
    expect(dirDe(campoDe(o, 'primero').valor)).toBe(bloque?.dir);
    expect(campoDe(o, 'cantidad').valor).toMatchObject({ tipo: 'entero', n: 1 });
    expect(enlace?.cambios).toContain(campoDe(o, 'primero').id);
    expect(fin.pila).toHaveLength(1);
    expect(fin.avisos).toEqual([]);
  });

  it('nuevo->setSig(primero) lee el campo por this: la segunda inserción enlaza con la primera', () => {
    const pasos = generarPasos(esc([lista(), ...insertarInicio(5, 1), ...insertarInicio(8, 2)]));
    const fin = ultimo(pasos);
    const [cinco, ocho] = fin.heap;
    const primero = dirDe(campoDe(objetoLista(fin), 'primero').valor);
    expect(primero).toBe(ocho?.dir);
    const sigDeOcho = ocho?.campos.find((c) => c.nombre === 'sig')?.valor;
    expect(sigDeOcho && dirDe(sigDeOcho)).toBe(cinco?.dir);
    expect(fin.avisos).toEqual([]);
  });

  it('un local se inicializa con un campo del objeto: Nodo* aux = primero;', () => {
    const pasos = generarPasos(
      esc([
        lista(),
        ...insertarInicio(5, 1),
        llamar(0),
        {
          op: 'declarar',
          linea: 8,
          nombre: 'aux',
          tipo: 'Nodo*',
          valor: { campo: 'primero', de: 'this' },
        },
      ]),
    );
    const fin = ultimo(pasos);
    const aux = fin.pila[1]?.variables.find((v) => v.nombre === 'aux') as VariableSimple;
    expect(dirDe(aux.valor)).toBe(fin.heap[0]?.dir);
  });

  it('re-enlazar en el orden equivocado: el nuevo se apunta a sí mismo y el resto queda en fuga', () => {
    const pasos = generarPasos(
      esc([
        lista(),
        ...insertarInicio(3, 1),
        ...insertarInicio(8, 2),
        llamar(5),
        {
          op: 'declarar',
          linea: 8,
          nombre: 'aux',
          tipo: 'Nodo*',
          valor: { campo: 'primero', de: 'this' },
        },
        {
          op: 'nuevo',
          linea: 9,
          nombre: 'nuevo',
          tipo: 'Nodo',
          campos: [
            { nombre: 'dato', valor: { variable: 'valor' } },
            { nombre: 'sig', valor: { nulo: true } },
          ],
        },
        // Mal: primero aux->setSig(nuevo) y después nuevo->setSig(aux->getSig()).
        { op: 'campo', linea: 10, puntero: 'aux', campo: 'sig', valor: { variable: 'nuevo' } },
        {
          op: 'campo',
          linea: 11,
          puntero: 'nuevo',
          campo: 'sig',
          valor: { campo: 'sig', de: 'aux' },
        },
        { op: 'volver', linea: 12 },
      ]),
    );
    const fin = ultimo(pasos);
    const [tres, , cinco] = fin.heap;
    const sigDeCinco = cinco?.campos.find((c) => c.nombre === 'sig')?.valor;
    expect(sigDeCinco && dirDe(sigDeCinco)).toBe(cinco?.dir);
    const fugas = fin.avisos.filter((a) => a.tipo === 'fuga');
    expect(fugas.map((a) => a.objetivo)).toEqual([tres?.id]);
  });
});

describe('this: entradas hostiles', () => {
  const escribir = (campo: string, valor: object = { entero: 1 }): Operacion =>
    ({ op: 'campo', linea: 3, puntero: 'this', campo, valor }) as Operacion;

  it('this en NULL no se desreferencia', () => {
    expect(() =>
      generarPasos(esc([lista(), llamar(1, { nulo: true }), escribir('cantidad')])),
    ).toThrow(/vale NULL/);
  });

  it('un campo que el objeto no tiene', () => {
    expect(() => generarPasos(esc([lista(), llamar(1), escribir('ultimo')]))).toThrow(
      /no tiene ese campo/,
    );
    expect(() =>
      generarPasos(
        esc([
          lista(),
          llamar(1),
          {
            op: 'declarar',
            linea: 3,
            nombre: 'aux',
            tipo: 'Nodo*',
            valor: { campo: 'sig', de: 'this' },
          },
        ]),
      ),
    ).toThrow(/no tiene ese campo/);
  });

  it('nombres de campo que no son texto o que son de Object no pasan', () => {
    for (const campo of ['__proto__', 'constructor', 'toString', '']) {
      expect(() => generarPasos(esc([lista(), llamar(1), escribir(campo)])), campo).toThrow(
        ErrorEscenario,
      );
    }
    expect(() =>
      generarPasos(
        esc([
          lista(),
          llamar(1),
          {
            op: 'campo',
            linea: 3,
            puntero: 'this',
            campo: 7,
            valor: { entero: 1 },
          } as unknown as Operacion,
        ]),
      ),
    ).toThrow(ErrorEscenario);
  });

  it('tipos distintos: un puntero no va en cantidad ni un entero en primero', () => {
    expect(() =>
      generarPasos(esc([lista(), llamar(1), escribir('cantidad', { nulo: true })])),
    ).toThrow(/tipos distintos/);
    expect(() =>
      generarPasos(esc([lista(), llamar(1), escribir('primero', { entero: 3 })])),
    ).toThrow(/tipos distintos/);
  });

  it('un campo arreglo se nombra por su celda, no entero', () => {
    const conArreglo = lista([
      { nombre: 'datos', tipo: 'int', arreglo: 3 },
      { nombre: 'tope', tipo: 'int', valor: { entero: -1 } },
    ]);
    expect(() => generarPasos(esc([conArreglo, llamar(1), escribir('datos')]))).toThrow(
      /es un arreglo/,
    );
    // También al leerlo: int* aux = datos; no se modela así.
    expect(() =>
      generarPasos(
        esc([
          conArreglo,
          llamar(1),
          {
            op: 'declarar',
            linea: 3,
            nombre: 'aux',
            tipo: 'int*',
            valor: { campo: 'datos', de: 'this' },
          },
        ]),
      ),
    ).toThrow(/es un arreglo/);
  });

  it('un puntero a un int no es un objeto con campos', () => {
    expect(() =>
      generarPasos(
        esc([
          { op: 'declarar', linea: 1, nombre: 'x', tipo: 'int', valor: { entero: 4 } },
          { op: 'declarar', linea: 2, nombre: 'p', tipo: 'int*', valor: { direccionDe: 'x' } },
          { op: 'campo', linea: 3, puntero: 'p', campo: 'dato', valor: { entero: 1 } },
        ]),
      ),
    ).toThrow(/no apunta a un objeto con campos/);
  });

  it('un puntero a un objeto que ya salió de su ámbito es colgante', () => {
    expect(() =>
      generarPasos(
        esc([
          lista(),
          {
            op: 'declarar',
            linea: 2,
            nombre: 'p',
            tipo: 'ListaSimple*',
            valor: { direccionDe: 'lista' },
          },
          { op: 'fuera', linea: 3, nombre: 'lista' },
          { op: 'campo', linea: 4, puntero: 'p', campo: 'cantidad', valor: { entero: 1 } },
        ]),
      ),
    ).toThrow(/ya no existe/);
    // También al leer a través de él.
    expect(() =>
      generarPasos(
        esc([
          lista(),
          {
            op: 'declarar',
            linea: 2,
            nombre: 'p',
            tipo: 'ListaSimple*',
            valor: { direccionDe: 'lista' },
          },
          { op: 'fuera', linea: 3, nombre: 'lista' },
          {
            op: 'declarar',
            linea: 4,
            nombre: 'aux',
            tipo: 'Nodo*',
            valor: { campo: 'primero', de: 'p' },
          },
        ]),
      ),
    ).toThrow(/ya no existe/);
  });

  it('al leer, un puntero a un int tampoco es un objeto con campos', () => {
    expect(() =>
      generarPasos(
        esc([
          { op: 'declarar', linea: 1, nombre: 'x', tipo: 'int', valor: { entero: 4 } },
          { op: 'declarar', linea: 2, nombre: 'p', tipo: 'int*', valor: { direccionDe: 'x' } },
          { op: 'declarar', linea: 3, nombre: 'y', tipo: 'int', valor: { campo: 'dato', de: 'p' } },
        ]),
      ),
    ).toThrow(/no apunta a un objeto con campos/);
  });
});

describe('nombres de campo sin this->, como en C++', () => {
  const conUnNodo = (): Operacion[] => [lista(), ...insertarInicio(5, 1)];
  const llamarConst = (): Operacion => ({
    op: 'llamar',
    linea: 2,
    funcion: 'mostrar',
    parametros: [{ nombre: 'this', tipo: 'const ListaSimple*', valor: { direccionDe: 'lista' } }],
  });

  it('primero = nuevo; y Nodo* aux = primero; usan el campo del objeto de this', () => {
    const pasos = generarPasos(
      esc([
        lista(),
        llamar(5),
        {
          op: 'nuevo',
          linea: 3,
          nombre: 'nuevo',
          tipo: 'Nodo',
          campos: [
            { nombre: 'dato', valor: { variable: 'valor' } },
            { nombre: 'sig', valor: { variable: 'primero' } },
          ],
        },
        { op: 'asignar', linea: 4, nombre: 'primero', valor: { variable: 'nuevo' } },
        { op: 'declarar', linea: 5, nombre: 'aux', tipo: 'Nodo*', valor: { variable: 'primero' } },
      ]),
    );
    const fin = ultimo(pasos);
    const bloque = fin.heap[0]?.dir;
    expect(dirDe(campoDe(objetoLista(fin), 'primero').valor)).toBe(bloque);
    const aux = fin.pila[1]?.variables.find((v) => v.nombre === 'aux') as VariableSimple;
    expect(dirDe(aux.valor)).toBe(bloque);
  });

  it('primero->setSig(...) sigue el puntero que guarda el campo', () => {
    const pasos = generarPasos(
      esc([
        ...conUnNodo(),
        llamar(8),
        { op: 'campo', linea: 8, puntero: 'primero', campo: 'sig', valor: { variable: 'primero' } },
      ]),
    );
    const fin = ultimo(pasos);
    const cinco = fin.heap[0];
    const sig = cinco?.campos.find((c) => c.nombre === 'sig')?.valor;
    expect(sig && dirDe(sig)).toBe(cinco?.dir);
  });

  it('una variable local con el mismo nombre tapa al campo', () => {
    const pasos = generarPasos(
      esc([
        ...conUnNodo(),
        llamar(8),
        { op: 'declarar', linea: 8, nombre: 'primero', tipo: 'Nodo*', valor: { nulo: true } },
        { op: 'asignar', linea: 9, nombre: 'primero', valor: { nulo: true } },
      ]),
    );
    const fin = ultimo(pasos);
    expect(dirDe(campoDe(objetoLista(fin), 'primero').valor)).toBe(fin.heap[0]?.dir);
  });

  it('en un método const se lee el campo, pero no se cambia', () => {
    expect(() =>
      generarPasos(
        esc([
          ...conUnNodo(),
          llamarConst(),
          {
            op: 'declarar',
            linea: 8,
            nombre: 'aux',
            tipo: 'Nodo*',
            valor: { variable: 'primero' },
          },
        ]),
      ),
    ).not.toThrow();
    expect(() =>
      generarPasos(
        esc([
          ...conUnNodo(),
          llamarConst(),
          { op: 'asignar', linea: 8, nombre: 'cantidad', valor: { entero: 0 } },
        ]),
      ),
    ).toThrow(/es const/);
  });

  it('sin this, o con un nombre que el objeto no tiene, el nombre no existe', () => {
    expect(() =>
      generarPasos(
        esc([lista(), { op: 'asignar', linea: 2, nombre: 'primero', valor: { nulo: true } }]),
      ),
    ).toThrow(/no existe/);
    expect(() =>
      generarPasos(
        esc([
          lista(),
          llamar(1),
          { op: 'asignar', linea: 3, nombre: 'ultimo', valor: { nulo: true } },
        ]),
      ),
    ).toThrow(/no existe/);
    expect(() =>
      generarPasos(
        esc([
          lista(),
          llamar(1),
          { op: 'asignar', linea: 3, nombre: '__proto__', valor: { nulo: true } },
        ]),
      ),
    ).toThrow(ErrorEscenario);
  });

  it('un campo arreglo no se nombra entero, tampoco sin this->', () => {
    const conArreglo = lista([
      { nombre: 'datos', tipo: 'int', arreglo: 3 },
      { nombre: 'tope', tipo: 'int', valor: { entero: -1 } },
    ]);
    expect(() =>
      generarPasos(
        esc([
          conArreglo,
          llamar(1),
          { op: 'declarar', linea: 3, nombre: 'p', tipo: 'int*', valor: { variable: 'datos' } },
        ]),
      ),
    ).toThrow(/es un arreglo/);
  });
});

describe('miembros sin this->: escrituras y tipos de this', () => {
  const nodoEn = (nombre: string): Operacion => ({
    op: 'nuevo',
    linea: 3,
    nombre,
    tipo: 'Nodo',
    campos: [
      { nombre: 'dato', valor: { variable: 'valor' } },
      { nombre: 'sig', valor: { nulo: true } },
    ],
  });
  const llamarCon = (tipoThis: string): Operacion => ({
    op: 'llamar',
    linea: 2,
    funcion: 'metodo',
    parametros: [
      { nombre: 'this', tipo: tipoThis, valor: { direccionDe: 'lista' } },
      { nombre: 'valor', tipo: 'int', valor: { entero: 4 } },
    ],
  });

  it('primero = new Nodo(valor); guarda el bloque en el campo, sin crear una local que lo tape', () => {
    const pasos = generarPasos(esc([lista(), llamar(4), nodoEn('primero')]));
    const fin = ultimo(pasos);
    expect(dirDe(campoDe(objetoLista(fin), 'primero').valor)).toBe(fin.heap[0]?.dir);
    expect(fin.pila[1]?.variables.map((v) => v.nombre)).toEqual(['this', 'valor']);
  });

  it('en un método const, ni this->campo = … ni campo = new … cambian el objeto', () => {
    expect(() =>
      generarPasos(
        esc([
          lista(),
          llamarCon('const ListaSimple*'),
          { op: 'campo', linea: 3, puntero: 'this', campo: 'cantidad', valor: { entero: 1 } },
        ]),
      ),
    ).toThrow(/no se cambia el objeto/);
    expect(() =>
      generarPasos(esc([lista(), llamarCon('const ListaSimple*'), nodoEn('primero')])),
    ).toThrow(/es const/);
  });

  it('un this de otro tipo no da acceso a los campos', () => {
    expect(() =>
      generarPasos(
        esc([
          lista(),
          llamarCon('Nodo*'),
          { op: 'asignar', linea: 3, nombre: 'cantidad', valor: { entero: 1 } },
        ]),
      ),
    ).toThrow(/no existe/);
  });

  it('un nombre válido que no es campo ni local sigue sin existir, y no se crea nada', () => {
    expect(() =>
      generarPasos(
        esc([
          lista(),
          llamar(1),
          { op: 'asignar', linea: 3, nombre: 'proto', valor: { nulo: true } },
        ]),
      ),
    ).toThrow(/no existe/);
  });
});
