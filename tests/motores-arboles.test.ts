// Motores de árboles del Hito 7 (ABB, AVL, árbol B y B+). Las cifras de
// referencia (pasos y árbol final de los ejemplos) salen de ejecutar el «MOTOR DE
// ÁRBOLES» del HTML «Ordenamientos a lápiz y papel»; además se comparó paso a
// paso (forma del árbol y estado de cada nodo) en 12 038 casos, sin ninguna
// diferencia. Aquí se fijan esas cifras, cada caso de las operaciones, que los
// mensajes digan el porqué, las invariantes de cada paso con datos al azar (con
// semilla), las entradas que el motor no admite y que los pasos no compartan
// nada.

import { describe, expect, it } from 'vitest';
import { EJEMPLOS_ABB, LINEAS_ABB, pasosAbb, type NodoBinario } from '../src/engines/abb.ts';
import {
  ErrorArbol,
  MAX_OPERACIONES_ARBOL,
  TOPES_ARBOL,
  type OperacionBinaria,
  type OperacionClave,
} from '../src/engines/arbol-comun.ts';
import {
  EJEMPLOS_ARBOL_B,
  EJEMPLOS_ARBOL_B_MAS,
  LINEAS_ARBOL_B,
  ocupacion,
  ORDENES_ARBOL_B,
  pasosArbolB,
  pasosArbolBMas,
  type NodoMulti,
  type OrdenArbolB,
  type PasoArbolM,
} from '../src/engines/arbol-b.ts';
import { EJEMPLOS_AVL, LINEAS_AVL, pasosAvl } from '../src/engines/avl.ts';

const SIN_HTML = /<[a-z/]|&[a-z]+;/i;

/** «(50 (30 . .) .)»: la forma de un árbol binario. */
const forma = (n: NodoBinario | null): string =>
  n ? `(${String(n.clave)} ${forma(n.izq)} ${forma(n.der)})` : '.';

/** «[10]{[5] [20]}»: la forma de un árbol B o B+. */
const formaM = (n: NodoMulti): string =>
  `[${n.claves.join(',')}]` + (n.hijos ? `{${n.hijos.map(formaM).join(' ')}}` : '');

const idsBinarios = (n: NodoBinario | null): number[] =>
  n ? [n.id, ...idsBinarios(n.izq), ...idsBinarios(n.der)] : [];

const idsMulti = (n: NodoMulti): number[] => [n.id, ...(n.hijos ?? []).flatMap(idsMulti)];

const inorden = (n: NodoBinario | null): number[] =>
  n ? [...inorden(n.izq), n.clave, ...inorden(n.der)] : [];

function nodoPorClave(n: NodoBinario | null, clave: number): NodoBinario | null {
  if (!n) return null;
  if (n.clave === clave) return n;
  return nodoPorClave(clave < n.clave ? n.izq : n.der, clave);
}

/** Nombres «función.nombre» de una tabla de líneas. */
const nombres = (t: Readonly<Record<string, readonly string[]>>): Set<string> =>
  new Set(Object.entries(t).flatMap(([f, ns]) => ns.map((n) => `${f}.${n}`)));

/** ¿Es el último paso de su operación? */
const finDeOperacion = (pasos: readonly { operacion: number }[], k: number): boolean =>
  pasos[k + 1]?.operacion !== pasos[k]?.operacion;

// ---------------------------------------------------------------------------
// Cifras del HTML

describe('ABB: mismos pasos y árbol final que el HTML con sus ejemplos', () => {
  it.each([
    ['Equilibrado', 18, '(50 (30 (20 . .) (40 . .)) (70 (60 . .) (80 . .)))'],
    ['Torcido', 16, '(10 . (20 . (30 . (40 . (50 . .)))))'],
    ['Para eliminar', 40, '(60 (30 . (35 . .)) (70 (65 . .) (80 . .)))'],
  ])('%s: %i pasos', (nombre, total, final) => {
    const ej = EJEMPLOS_ABB.find((e) => e.nombre === nombre);
    if (!ej) throw new Error(nombre);
    const pasos = pasosAbb(ej.claves, ej.operaciones);
    expect(pasos).toHaveLength(total);
    expect(forma(pasos.at(-1)?.arbol ?? null)).toBe(final);
  });
});

describe('AVL: mismos pasos y árbol final que el HTML con sus ejemplos', () => {
  it.each([
    ['LL: 30 20 10', 11, '(20 (10 . .) (30 . .))'],
    ['RR: 10 20 30', 11, '(20 (10 . .) (30 . .))'],
    ['LR: 30 10 20', 12, '(20 (10 . .) (30 . .))'],
    ['RL: 10 30 20', 12, '(20 (10 . .) (30 . .))'],
    ['Ejemplo de clase', 35, '(30 (20 (10 (5 . .) .) (25 . .)) (40 . (50 . .)))'],
    ['Eliminar con rotación', 18, '(20 (10 . .) (30 . .))'],
  ])('%s: %i pasos', (nombre, total, final) => {
    const ej = EJEMPLOS_AVL.find((e) => e.nombre === nombre);
    if (!ej) throw new Error(nombre);
    const pasos = pasosAvl(ej.claves, ej.operaciones);
    expect(pasos).toHaveLength(total);
    expect(forma(pasos.at(-1)?.arbol ?? null)).toBe(final);
  });
});

describe('árbol B y B+: mismos pasos y árbol final que el HTML con sus ejemplos', () => {
  it.each([
    ['Ejemplo de clase', 49, '[10]{[6]{[3,5] [7]} [20]{[12,17] [25,30]}}'],
    ['Con eliminaciones', 74, '[12,20]{[5,7] [17] [30]}'],
    ['Crecer: 1…8', 39, '[4]{[2]{[1] [3]} [6]{[5] [7,8]}}'],
  ])('B, %s: %i pasos', (nombre, total, final) => {
    const ej = EJEMPLOS_ARBOL_B.find((e) => e.nombre === nombre);
    if (!ej) throw new Error(nombre);
    const pasos = pasosArbolB(ej.m, ej.claves, ej.operaciones);
    expect(pasos).toHaveLength(total);
    expect(formaM(pasos.at(-1)?.arbol ?? { id: 0, claves: [], hijos: null, siguiente: null })).toBe(
      final,
    );
  });

  it.each([
    ['Ejemplo de clase', 44, '[12]{[6,10]{[3,5] [6,7] [10]} [20,25]{[12,17] [20] [25,30]}}'],
    ['Con eliminaciones', 58, '[12]{[6]{[3,5] [7]} [20,25]{[12,17] [20] [30]}}'],
    ['Crecer: 1…8', 41, '[3,5]{[2]{[1] [2]} [4]{[3] [4]} [6,7]{[5] [6] [7,8]}}'],
    ['Orden 4', 30, '[25,35,45]{[5,15,20] [25,30] [35,40] [45,55]}'],
  ])('B+, %s: %i pasos', (nombre, total, final) => {
    const ej = EJEMPLOS_ARBOL_B_MAS.find((e) => e.nombre === nombre);
    if (!ej) throw new Error(nombre);
    const pasos = pasosArbolBMas(ej.m, ej.claves, ej.operaciones);
    expect(pasos).toHaveLength(total);
    expect(formaM(pasos.at(-1)?.arbol ?? { id: 0, claves: [], hijos: null, siguiente: null })).toBe(
      final,
    );
  });

  it('el preset de orden 5 del HTML queda fuera (T5): solo 3 y 4', () => {
    expect(ORDENES_ARBOL_B).toEqual([3, 4]);
    for (const ej of [...EJEMPLOS_ARBOL_B, ...EJEMPLOS_ARBOL_B_MAS]) {
      expect(ORDENES_ARBOL_B).toContain(ej.m);
      expect(ej.claves.length).toBeLessThanOrEqual(TOPES_ARBOL.maxCantidad);
    }
  });
});

// ---------------------------------------------------------------------------
// ABB

describe('ABB: insertar y buscar', () => {
  it('se inserta siempre como hoja, bajando por el camino de las comparaciones', () => {
    const pasos = pasosAbb([50, 30, 40]);
    const ultimo = pasos.at(-1);
    expect(ultimo?.linea).toBe('insertar.crea');
    expect(ultimo?.mensaje).toContain('hijo derecho de 30');
    // El camino del 40: 50 y 30 (ya recorridos); el nuevo, con su estado.
    expect(ultimo?.camino).toEqual([1, 2]);
    expect(ultimo?.estados).toEqual({ 3: 'nuevo' });
  });

  it('una clave repetida no se inserta y lo dice', () => {
    const pasos = pasosAbb([50, 50]);
    expect(pasos.at(-1)?.linea).toBe('insertar.igual');
    expect(pasos.at(-1)?.mensaje).toContain('no se repiten claves');
    expect(forma(pasos.at(-1)?.arbol ?? null)).toBe('(50 . .)');
  });

  it('buscar: «✓ encontrado» con sus comparaciones, o el hueco NULL donde estaría', () => {
    const si = pasosAbb([50, 30, 70, 40], [{ tipo: 'buscar', clave: 40 }]).at(-1);
    expect(si?.estados).toEqual({ 4: 'encontrado' });
    expect(si?.mensaje).toBe('40 == 40: ✓ encontrado, tras 3 comparaciones.');
    const no = pasosAbb([50, 30, 70], [{ tipo: 'buscar', clave: 35 }]);
    expect(no.at(-1)?.linea).toBe('buscar.nulo');
    expect(no.at(-1)?.mensaje).toContain('tendría que estar justo aquí');
    expect(no.at(-2)?.mensaje).toContain('el otro lado se descarta entero');
  });
});

describe('ABB: eliminar en sus tres casos', () => {
  const base = [50, 30, 70, 20, 40, 60, 80, 35, 65];
  const eliminar = (x: number) => pasosAbb(base, [{ tipo: 'eliminar', clave: x }]);
  const operacion = (pasos: ReturnType<typeof eliminar>) =>
    pasos.filter((p) => p.operacion === base.length);

  it('caso 1, hoja: se quita y nada más se mueve', () => {
    const op = operacion(eliminar(20));
    expect(op.map((p) => p.linea)).toEqual([
      'eliminar.menor',
      'eliminar.menor',
      'eliminar.sinIzq',
      'eliminar.sinIzq',
    ]);
    expect(op[2]?.mensaje).toContain('es una hoja (caso 1');
    expect(inorden(op.at(-1)?.arbol ?? null)).not.toContain(20);
  });

  it('caso 2, un hijo: el hijo sube con su subárbol', () => {
    const pasos = pasosAbb([50, 30, 70, 20, 40, 35], [{ tipo: 'eliminar', clave: 40 }]);
    const fin = pasos.at(-1);
    expect(pasos.at(-2)?.mensaje).toContain('tiene un solo hijo, 35 (caso 2)');
    expect(fin?.linea).toBe('eliminar.sinDer');
    expect(forma(fin?.arbol ?? null)).toBe('(50 (30 (20 . .) (35 . .)) (70 . .))');
    expect(Object.values(fin?.estados ?? {})).toEqual(['resultado']);
  });

  it('caso 3, dos hijos: un paso a la derecha, todo a la izquierda, se copia el sucesor', () => {
    const op = operacion(eliminar(50));
    expect(op.map((p) => p.linea)).toEqual([
      'eliminar.minimo',
      'eliminar.minimo',
      'eliminar.minimo',
      'eliminar.minimo',
      'eliminar.copia',
      'eliminar.quitaSucesor',
    ]);
    expect(op[0]?.mensaje).toContain('sucesor inorden, el menor del subárbol derecho');
    expect(op[0]?.mensaje).toContain('sin romper la regla del ABB');
    expect(op[1]?.mensaje).toContain('el menor de un subárbol está en su extremo izquierdo');
    expect(op[3]?.mensaje).toContain('El sucesor es 60: no tiene hijo izquierdo');
    // El nodo de la raíz conserva su id y pasa a decir 60; el 60 original es el problema.
    const raiz = op[4]?.arbol;
    expect(raiz?.clave).toBe(60);
    expect(op[4]?.estados[raiz?.id ?? -1]).toBe('resultado');
    expect(op.at(-1)?.mensaje).toContain('su hijo 65 subió a su lugar');
    expect(forma(op.at(-1)?.arbol ?? null)).toBe(
      '(60 (30 (20 . .) (40 (35 . .) .)) (70 (65 . .) (80 . .)))',
    );
  });

  it('una clave que no está: llega al hueco y no cambia nada', () => {
    const pasos = eliminar(99);
    expect(pasos.at(-1)?.linea).toBe('eliminar.nulo');
    expect(forma(pasos.at(-1)?.arbol ?? null)).toBe(forma(pasos.at(-3)?.arbol ?? null));
  });
});

describe('recorridos', () => {
  const claves = [50, 30, 70, 20, 40, 60, 80];
  it.each([
    ['preorden', [50, 30, 20, 40, 70, 60, 80]],
    ['inorden', [20, 30, 40, 50, 60, 70, 80]],
    ['postorden', [20, 40, 30, 60, 80, 70, 50]],
    ['niveles', [50, 30, 70, 20, 40, 60, 80]],
  ] as const)('%s', (orden, esperado) => {
    const pasos = pasosAbb(claves, [{ tipo: 'recorrido', orden }]);
    const op = pasos.filter((p) => p.operacion === claves.length);
    expect(op).toHaveLength(esperado.length + 2);
    expect(op.at(-2)?.salida).toEqual(esperado);
    expect(op.at(-1)?.mensaje).toBe(
      `Resultado final: ${esperado.join(', ')}.${orden === 'inorden' ? ' Salió de menor a mayor, como debe en un árbol de búsqueda.' : ''}`,
    );
    // Lo ya escrito queda «visto»; el de este paso, «paso».
    const tercero = op[3];
    expect(Object.values(tercero?.estados ?? {}).sort()).toEqual(['paso', 'visto', 'visto']);
    expect(tercero?.linea).toBe(`${orden}.escribe`);
  });

  it('cada visita dice por qué se escribe ahora', () => {
    const pasos = pasosAbb(
      [50, 30],
      [
        { tipo: 'recorrido', orden: 'inorden' },
        { tipo: 'recorrido', orden: 'postorden' },
        { tipo: 'recorrido', orden: 'niveles' },
      ],
    );
    const textos = pasos.map((p) => p.mensaje).join('\n');
    expect(textos).toContain('Escribo 50 ahora que terminé su subárbol izquierdo');
    expect(textos).toContain('Escribo 30 enseguida: es hoja');
    expect(textos).toContain('Escribo 30 (nivel 2, contando la raíz como 1)');
  });

  it('un árbol vacío no escribe nada (un solo paso)', () => {
    const pasos = pasosAbb(
      [5],
      [
        { tipo: 'eliminar', clave: 5 },
        { tipo: 'recorrido', orden: 'preorden' },
      ],
    );
    expect(pasos.filter((p) => p.operacion === 2)).toHaveLength(1);
    expect(pasos.at(-1)?.arbol).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// AVL

describe('AVL: los cuatro casos, con z, y, x y la rotación en dos momentos', () => {
  it.each([
    ['LL', [30, 20, 10], ['balancear.rotDer'], 'línea recta', 'rotación simple a la derecha'],
    ['RR', [10, 20, 30], ['balancear.rotIzq'], 'línea recta', 'rotación simple a la izquierda'],
    [
      'LR',
      [30, 10, 20],
      ['balancear.rotIzqDer', 'balancear.rotDer'],
      'codo',
      'Primero se endereza',
    ],
    [
      'RL',
      [10, 30, 20],
      ['balancear.rotDerIzq', 'balancear.rotIzq'],
      'codo',
      'Primero se endereza',
    ],
  ] as const)('%s', (caso, claves, rotaciones, forma1, forma2) => {
    const pasos = pasosAvl(claves);
    const k = pasos.findIndex((p) => p.linea === 'balancear.fe');
    const antes = pasos[k];
    // Ids por orden de creación: la primera clave es 1, la segunda 2, la tercera 3.
    const [z, y, x] = [1, 2, 3];
    expect(antes?.roles).toEqual({ z, y, x });
    expect(antes?.estados).toEqual({ [z]: 'problema', [y]: 'mueve' });
    expect(antes?.variables).toMatchObject({ caso });
    expect(antes?.mensaje).toContain(`z = ${String(claves[0])}`);
    expect(antes?.mensaje).toContain(`y = ${String(claves[1])}`);
    expect(antes?.mensaje).toContain(`x = ${String(claves[2])}`);
    expect(antes?.mensaje).toContain(forma1);
    expect(antes?.mensaje).toContain(forma2);
    const despues = pasos.slice(k + 1, k + 1 + rotaciones.length);
    expect(despues.map((p) => p.linea)).toEqual(rotaciones);
    for (const p of despues) {
      expect(p.roles).toEqual({ z, y, x });
      expect(p.enlacesNuevos.length).toBeGreaterThan(0);
    }
    expect(despues.at(-1)?.estados[despues.at(-1)?.arbol?.id ?? -1]).toBe('resultado');
    expect(pasos.at(-1)?.mensaje).toContain('basta una rotación');
    expect(pasos.at(-1)?.roles).toBeNull();
  });

  it('LL: fe con sus alturas y los enlaces que crea la rotación', () => {
    const pasos = pasosAvl([30, 20, 10]);
    const k = pasos.findIndex((p) => p.linea === 'balancear.fe');
    expect(pasos[k]?.mensaje).toContain('fe(30) = 2 − 0 = +2');
    expect(pasos[k]?.mensaje).toContain('fe(20) = 1 − 0 = +1');
    // 20 sube y 30 queda como su hijo derecho: el único enlace nuevo es 20 → 30.
    expect(pasos[k + 1]?.enlacesNuevos).toEqual([[2, 1]]);
    expect(pasos[k + 1]?.mensaje).toContain('y no tenía hijo derecho');
  });

  it('LR: la 1.ª rotación endereza el codo y la 2.ª sube a x', () => {
    const pasos = pasosAvl([30, 10, 20]);
    const k = pasos.findIndex((p) => p.linea === 'balancear.rotIzqDer');
    expect(pasos[k]?.enlacesNuevos).toEqual([
      [1, 3],
      [3, 2],
    ]);
    expect(pasos[k]?.mensaje).toContain('el codo se volvió el caso Izquierda-Izquierda');
    expect(pasos[k + 1]?.enlacesNuevos).toEqual([[3, 1]]);
    expect(pasos[k + 1]?.mensaje).toContain('x = 20 sube a la raíz del subárbol');
  });

  it('sin desequilibrio, lista los fe del camino y no rota', () => {
    const pasos = pasosAvl([50, 30, 70, 20]);
    expect(pasos.at(-1)?.linea).toBe('balancear.equilibrado');
    expect(pasos.at(-1)?.mensaje).toContain('(30: +1, 50: +1)');
    expect(pasos.some((p) => p.roles)).toBe(false);
  });

  it('al eliminar puede hacer falta rotar, y lo explica', () => {
    const pasos = pasosAvl([30, 20, 40, 10], [{ tipo: 'eliminar', clave: 40 }]);
    const op = pasos.filter((p) => p.operacion === 4);
    expect(op.map((p) => p.linea)).toEqual([
      'eliminar.mayor',
      'eliminar.sinIzq',
      'balancear.revisa',
      'balancear.fe',
      'balancear.rotDer',
      null,
    ]);
    expect(op[2]?.mensaje).toContain('puede hacer falta más de una rotación');
  });

  it('un empate (fe de y = 0) solo al eliminar: se trata como línea recta', () => {
    const pasos = pasosAvl([30, 20, 40, 10, 25], [{ tipo: 'eliminar', clave: 40 }]);
    const fe = pasos.find((p) => p.linea === 'balancear.fe');
    expect(fe?.variables).toMatchObject({ caso: 'LL', 'fe(y)': '0' });
    expect(fe?.mensaje).toContain('y tiene fe = 0');
  });
});

// ---------------------------------------------------------------------------
// Árbol B y B+

const vacio: NodoMulti = { id: 0, claves: [], hijos: null, siguiente: null };
const final = <L extends string>(p: readonly PasoArbolM<L>[]) => formaM(p.at(-1)?.arbol ?? vacio);

describe('árbol B: dividir, prestar y fusionar', () => {
  it('m = 3: al desbordar sube la del medio y la raíz nueva hace crecer el árbol', () => {
    const pasos = pasosArbolB(3, [10, 20, 5]);
    const desborde = pasos.find((p) => p.linea === 'insertar.desborde');
    expect(desborde?.mensaje).toContain(
      '¡Desborde! [5, 10, 20] tiene 3 claves y el máximo es m − 1 = 2',
    );
    expect(desborde?.mensaje).toContain('separa a los dos nodos nuevos');
    const division = pasos.find((p) => p.linea === 'insertar.nuevaRaiz');
    expect(division?.destacadas).toEqual([10]);
    expect(division?.mensaje).toContain('el árbol B crece por arriba');
    expect(final(pasos)).toBe('[10]{[5] [20]}');
  });

  it('m = 4: con dos claves centrales sube la de la derecha (medio = m / 2)', () => {
    const pasos = pasosArbolB(4, [1, 2, 3, 4]);
    expect(final(pasos)).toBe('[3]{[1,2] [4]}');
    expect(pasos.find((p) => p.linea === 'insertar.desborde')?.mensaje).toContain(
      'sube la de la derecha (medio = m / 2 = 2)',
    );
  });

  it('préstamo del hermano derecho: gira por el padre', () => {
    const pasos = pasosArbolB(3, [10, 20, 30, 40], [{ tipo: 'eliminar', clave: 10 }]);
    expect(pasos.some((p) => p.linea === 'eliminar.subdesborde')).toBe(true);
    const presta = pasos.find((p) => p.linea === 'eliminar.prestaDer');
    expect(presta?.destacadas).toEqual([30, 20]);
    expect(presta?.mensaje).toContain('Gira por el padre');
    expect(final(pasos)).toBe('[30]{[20] [40]}');
  });

  it('fusión con el separador que baja, y la raíz vacía se va', () => {
    const pasos = pasosArbolB(3, [10, 20, 30], [{ tipo: 'eliminar', clave: 10 }]);
    const lineas = pasos.map((p) => p.linea);
    expect(lineas).toContain('eliminar.fusionDer');
    expect(lineas).toContain('eliminar.raizVacia');
    expect(pasos.find((p) => p.linea === 'eliminar.fusionDer')?.destacadas).toEqual([20]);
    expect(final(pasos)).toBe('[20,30]');
  });

  it('una clave de un nodo interno se cambia por su sucesor', () => {
    const pasos = pasosArbolB(3, [10, 20, 30], [{ tipo: 'eliminar', clave: 20 }]);
    const suc = pasos.find((p) => p.linea === 'eliminar.sucesor');
    expect(suc?.mensaje).toContain('Se reemplaza por su sucesor');
    expect(suc?.destacadas).toEqual([20, 30]);
    expect(final(pasos)).toBe('[10,30]');
  });

  it('buscar: «✓ encontrado» o la hoja donde estaría', () => {
    const si = pasosArbolB(3, [10, 20, 30], [{ tipo: 'buscar', clave: 30 }]).at(-1);
    expect(si?.linea).toBe('buscar.encontrada');
    expect(Object.values(si?.estados ?? {})).toEqual(['encontrado']);
    const no = pasosArbolB(3, [10, 20, 30], [{ tipo: 'buscar', clave: 25 }]).at(-1);
    expect(no?.linea).toBe('buscar.noEsta');
  });
});

describe('árbol B+: la hoja copia, el nodo guía sube, las hojas enlazadas', () => {
  it('al dividir una hoja, la primera de la derecha se COPIA y las hojas se enlazan', () => {
    const pasos = pasosArbolBMas(3, [1, 2, 3]);
    expect(final(pasos)).toBe('[2]{[1] [2,3]}');
    const division = pasos.find((p) => p.mensaje.startsWith('División de hoja'));
    expect(division?.mensaje).toContain('se COPIA al padre');
    expect(division?.mensaje).toContain('también se queda en la hoja');
    expect(division?.destacadas).toEqual([2]);
    const [izq, der] = pasos.at(-1)?.arbol.hijos ?? [];
    expect(izq?.siguiente).toBe(der?.id);
    expect(der?.siguiente).toBeNull();
  });

  it('al dividir un nodo guía, la del medio SUBE y no se repite', () => {
    const pasos = pasosArbolBMas(3, [1, 2, 3, 4, 5]);
    const guia = pasos.find((p) => p.mensaje.startsWith('División de nodo guía'));
    expect(guia?.mensaje).toContain('SUBE al padre y no se repite');
    expect(final(pasos)).toBe('[3]{[2]{[1] [2]} [4]{[3] [4,5]}}');
  });

  it('toda búsqueda termina en una hoja, aunque la clave sea también guía', () => {
    const pasos = pasosArbolBMas(3, [1, 2, 3], [{ tipo: 'buscar', clave: 2 }]);
    const op = pasos.filter((p) => p.operacion === 3);
    expect(op).toHaveLength(2);
    expect(op[1]?.mensaje).toContain('toda búsqueda termina en una hoja');
  });

  it('al eliminar, la clave puede quedarse como guía; la fusión salta el enlace', () => {
    const pasos = pasosArbolBMas(3, [1, 2, 3], [{ tipo: 'eliminar', clave: 1 }]);
    expect(pasos.some((p) => p.mensaje.includes('puede quedarse allí'))).toBe(true);
    expect(final(pasos)).toBe('[3]{[2] [3]}');
  });

  it('el B+ no tiene C++: ninguna línea', () => {
    const ej = EJEMPLOS_ARBOL_B_MAS[1];
    if (!ej) throw new Error('falta el ejemplo');
    for (const p of pasosArbolBMas(ej.m, ej.claves, ej.operaciones)) expect(p.linea).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Mensajes, líneas y paso 0

describe('mensajes y líneas', () => {
  const todos = () => [
    ...EJEMPLOS_ABB.flatMap((e) => pasosAbb(e.claves, e.operaciones)),
    ...EJEMPLOS_AVL.flatMap((e) => pasosAvl(e.claves, e.operaciones)),
    ...EJEMPLOS_ARBOL_B.flatMap((e) => pasosArbolB(e.m, e.claves, e.operaciones)),
    ...EJEMPLOS_ARBOL_B_MAS.flatMap((e) => pasosArbolBMas(e.m, e.claves, e.operaciones)),
  ];

  it('los mensajes son texto, sin HTML', () => {
    for (const p of todos()) expect(p.mensaje).not.toMatch(SIN_HTML);
  });

  it('cada línea es un nombre «función.nombre» de su tabla', () => {
    const abb = nombres(LINEAS_ABB);
    const avl = nombres(LINEAS_AVL);
    const b = nombres(LINEAS_ARBOL_B);
    for (const e of EJEMPLOS_ABB)
      for (const p of pasosAbb(e.claves, [...e.operaciones, { tipo: 'buscar', clave: 1 }]))
        if (p.linea) expect(abb).toContain(p.linea);
    for (const e of EJEMPLOS_AVL)
      for (const p of pasosAvl(e.claves, e.operaciones))
        if (p.linea) expect(avl).toContain(p.linea);
    for (const e of EJEMPLOS_ARBOL_B)
      for (const p of pasosArbolB(e.m, e.claves, e.operaciones))
        if (p.linea) expect(b).toContain(p.linea);
  });

  it('el paso 0: árbol vacío, las claves en orden y, en el B, sus topes', () => {
    expect(pasosAbb([5, 3])[0]?.mensaje).toBe(
      'Árbol vacío. Con «Siguiente →» se insertan las claves una por una, en este orden: 5, 3.',
    );
    expect(pasosArbolB(3, [5])[0]?.mensaje).toContain(
      'como máximo m − 1 = 2 claves y, salvo la raíz, como mínimo ⌈m/2⌉ − 1 = 1',
    );
    expect(pasosArbolBMas(4, [5])[0]?.mensaje).toContain(
      'una hoja tiene como mínimo ⌈(m − 1)/2⌉ = 2',
    );
    expect(pasosAbb([5])[0]?.operacion).toBe(-1);
  });

  it('las operaciones llevan su etiqueta y su índice (las inserciones cuentan)', () => {
    const pasos = pasosAbb(
      [5, 3],
      [
        { tipo: 'eliminar', clave: 5 },
        { tipo: 'recorrido', orden: 'niveles' },
      ],
    );
    const etiquetas = [...new Map(pasos.map((p) => [p.operacion, p.etiqueta])).values()];
    expect(etiquetas).toEqual(['Inicio', 'Insertar 5', 'Insertar 3', 'Eliminar 5', 'Por niveles']);
  });
});

// ---------------------------------------------------------------------------
// Invariantes en cada paso, con datos al azar (semilla fija)

function generador(semilla: number) {
  let a = semilla;
  return (min: number, max: number): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return min + Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min + 1));
  };
}

function casoAlAzar(ent: (a: number, b: number) => number, recorridos: boolean) {
  const rango = [9, 30, 99][ent(0, 2)] ?? 99;
  const claves = Array.from({ length: ent(1, 12) }, () => ent(0, rango));
  const ops: OperacionBinaria[] = [];
  for (let i = ent(0, 4); i > 0; i--) {
    const t = ent(0, recorridos ? 4 : 3);
    if (t === 4) ops.push({ tipo: 'recorrido', orden: 'inorden' });
    else {
      const clave = ent(0, 9) < 7 ? (claves[ent(0, claves.length - 1)] ?? 0) : ent(0, rango);
      ops.push({
        tipo: (['insertar', 'buscar', 'eliminar', 'eliminar'] as const)[t] ?? 'buscar',
        clave,
      });
    }
  }
  return { claves, ops };
}

/** El conjunto de claves tras cada operación (el modelo contra el que se compara). */
function modelo(claves: readonly number[], ops: readonly OperacionBinaria[]): Set<number>[] {
  const s = new Set<number>();
  const tras: Set<number>[] = [];
  for (const x of claves) {
    s.add(x);
    tras.push(new Set(s));
  }
  for (const op of ops) {
    if (op.tipo === 'insertar') s.add(op.clave);
    if (op.tipo === 'eliminar') s.delete(op.clave);
    tras.push(new Set(s));
  }
  return tras;
}

const ordenado = (a: readonly number[]) => [...a].sort((x, y) => x - y);

function comprobarBinario(n: NodoBinario | null, lo: number, hi: number): number {
  if (!n) return 0;
  // Orden no estricto: al copiar el sucesor hay, por un paso, dos nodos con la misma clave.
  expect(n.clave).toBeGreaterThanOrEqual(lo);
  expect(n.clave).toBeLessThanOrEqual(hi);
  const hi_ = comprobarBinario(n.izq, lo, n.clave);
  const hd = comprobarBinario(n.der, n.clave, hi);
  expect(n.altura).toBe(1 + Math.max(hi_, hd));
  expect(n.fe).toBe(hi_ - hd);
  return n.altura;
}

function todosLosFe(n: NodoBinario | null): number[] {
  return n ? [n.fe, ...todosLosFe(n.izq), ...todosLosFe(n.der)] : [];
}

describe('invariantes en cada paso (300 casos al azar por motor)', () => {
  it.each([
    ['ABB', pasosAbb, false],
    ['AVL', pasosAvl, true],
  ] as const)(
    '%s: orden en cada paso; al terminar cada operación, las claves del modelo%s',
    (_n, pasosDe, avl) => {
      const ent = generador(avl ? 7 : 11);
      for (let caso = 0; caso < 300; caso++) {
        const { claves, ops } = casoAlAzar(ent, true);
        const pasos = pasosDe(claves, ops);
        expect(pasos.length).toBeLessThan(250);
        const tras = modelo(claves, ops);
        pasos.forEach((p, k) => {
          comprobarBinario(p.arbol, -Infinity, Infinity);
          // Estados, camino, roles y enlaces nuevos solo nombran nodos que están en el dibujo.
          const ids = new Set(idsBinarios(p.arbol));
          const nombrados = [
            ...Object.keys(p.estados).map(Number),
            ...p.camino,
            ...(p.roles ? [p.roles.z, p.roles.y, p.roles.x] : []),
            ...p.enlacesNuevos.flat(),
          ];
          for (const id of nombrados) expect(ids.has(id)).toBe(true);
          if (p.operacion < 0 || !finDeOperacion(pasos, k)) return;
          const esperado = ordenado([...(tras[p.operacion] ?? [])]);
          expect(inorden(p.arbol)).toEqual(esperado);
          if (avl) for (const f of todosLosFe(p.arbol)) expect(Math.abs(f)).toBeLessThanOrEqual(1);
          const op = ops[p.operacion - claves.length];
          if (op?.tipo === 'buscar') {
            const acierto = Object.values(p.estados).includes('encontrado');
            expect(acierto).toBe(tras[p.operacion]?.has(op.clave));
            if (acierto) expect(nodoPorClave(p.arbol, op.clave)).not.toBeNull();
          }
        });
      }
    },
  );

  function comprobarM(
    n: NodoMulti,
    m: OrdenArbolB,
    bmas: boolean,
    esRaiz: boolean,
    alFinal: boolean,
    lo: number,
    hi: number,
    prof: number,
    hojas: { prof: number; lista: NodoMulti[] },
  ): void {
    const o = ocupacion(m);
    expect(n.claves.length).toBeLessThanOrEqual(alFinal ? o.max : o.max + 1);
    for (let i = 1; i < n.claves.length; i++)
      expect(n.claves[i - 1] ?? 0).toBeLessThan(n.claves[i] ?? 0);
    for (const k of n.claves) {
      if (bmas && !n.hijos) {
        expect(k).toBeGreaterThanOrEqual(lo);
        expect(k).toBeLessThan(hi);
      } else if (alFinal) {
        expect(k).toBeGreaterThan(lo);
        expect(k).toBeLessThan(hi);
      } else {
        // Al copiar el sucesor hay, por un paso, dos nodos con la misma clave.
        expect(k).toBeGreaterThanOrEqual(lo);
        expect(k).toBeLessThanOrEqual(hi);
      }
    }
    if (alFinal && !esRaiz) {
      const minimo = bmas && !n.hijos ? o.minHoja : o.min;
      expect(n.claves.length).toBeGreaterThanOrEqual(minimo);
    }
    if (!n.hijos) {
      // Altura uniforme: todas las hojas a la misma profundidad, en cada paso.
      if (hojas.prof < 0) hojas.prof = prof;
      expect(prof).toBe(hojas.prof);
      hojas.lista.push(n);
      return;
    }
    expect(n.hijos).toHaveLength(n.claves.length + 1);
    if (alFinal && esRaiz) expect(n.claves.length).toBeGreaterThanOrEqual(1);
    n.hijos.forEach((h, j) => {
      comprobarM(
        h,
        m,
        bmas,
        false,
        alFinal,
        j > 0 ? (n.claves[j - 1] ?? lo) : lo,
        j < n.claves.length ? (n.claves[j] ?? hi) : hi,
        prof + 1,
        hojas,
      );
    });
  }

  const claveDeB = (n: NodoMulti): number[] =>
    n.hijos
      ? n.hijos.flatMap((h, j) => [
          ...claveDeB(h),
          ...(j < n.claves.length ? [n.claves[j] ?? -1] : []),
        ])
      : [...n.claves];

  it.each([
    ['B', false],
    ['B+', true],
  ] as const)('%s: ocupación, altura uniforme, orden y (B+) hojas enlazadas', (_n, bmas) => {
    const ent = generador(bmas ? 23 : 19);
    for (let caso = 0; caso < 300; caso++) {
      const m: OrdenArbolB = ent(0, 1) === 0 ? 3 : 4;
      const { claves, ops } = casoAlAzar(ent, false);
      const opsClave = ops as OperacionClave[];
      const pasos = bmas ? pasosArbolBMas(m, claves, opsClave) : pasosArbolB(m, claves, opsClave);
      expect(pasos.length).toBeLessThan(250);
      const tras = modelo(claves, ops);
      pasos.forEach((p, k) => {
        const alFinal = p.operacion >= 0 && finDeOperacion(pasos, k);
        const hojas = { prof: -1, lista: [] as NodoMulti[] };
        comprobarM(p.arbol, m, bmas, true, alFinal, -Infinity, Infinity, 0, hojas);
        const ids = new Set(idsMulti(p.arbol));
        for (const id of [...Object.keys(p.estados).map(Number), ...p.camino])
          expect(ids.has(id)).toBe(true);
        if (bmas) {
          // Siguiendo los enlaces desde la primera hoja se pasa por todas, en orden.
          const porId = new Map(hojas.lista.map((h) => [h.id, h]));
          const cadena: NodoMulti[] = [];
          for (let h: NodoMulti | undefined = hojas.lista[0]; h;) {
            cadena.push(h);
            h = h.siguiente === null ? undefined : porId.get(h.siguiente);
            expect(cadena.length).toBeLessThanOrEqual(hojas.lista.length);
          }
          expect(cadena.map((h) => h.id)).toEqual(hojas.lista.map((h) => h.id));
        }
        if (!alFinal) return;
        const esperado = ordenado([...(tras[p.operacion] ?? [])]);
        const datos = bmas ? hojas.lista.flatMap((h) => h.claves) : claveDeB(p.arbol);
        expect(datos).toEqual(esperado);
        const op = ops[p.operacion - claves.length];
        if (op?.tipo === 'buscar') {
          expect(Object.values(p.estados).includes('encontrado')).toBe(
            tras[p.operacion]?.has(op.clave),
          );
        }
      });
    }
  });
});

// ---------------------------------------------------------------------------
// Entradas que el motor no admite

describe('entradas que el motor no admite', () => {
  it.each([
    ['no es una lista', '5 3'],
    ['lista vacía', []],
    ['13 claves', Array.from({ length: 13 }, (_, i) => i)],
    ['clave 100', [5, 100]],
    ['clave negativa', [-1]],
    ['decimal', [1.5]],
    ['texto', ['5']],
    ['NaN', [Number.NaN]],
    ['infinito', [Number.POSITIVE_INFINITY]],

    ['arreglo disperso', [1, , 2]],
    ['objeto con forma de lista', { length: 1, 0: 5 }],
  ])('claves: %s', (_n, claves) => {
    expect(() => pasosAbb(claves)).toThrow(ErrorArbol);
    expect(() => pasosAvl(claves)).toThrow(ErrorArbol);
    expect(() => pasosArbolB(3, claves)).toThrow(ErrorArbol);
    expect(() => pasosArbolBMas(3, claves)).toThrow(ErrorArbol);
  });

  const heredada: unknown = Object.create({ tipo: 'insertar', clave: 1 });
  class Op {
    tipo = 'insertar';
    clave = 1;
  }
  let leido = false;
  const conGetter = {
    get tipo() {
      leido = true;
      return 'insertar';
    },
    clave: 1,
  };

  it.each([
    ['no es una lista', { tipo: 'insertar', clave: 1 }],
    [
      '5 operaciones',
      Array.from({ length: MAX_OPERACIONES_ARBOL + 1 }, () => ({ tipo: 'buscar', clave: 1 })),
    ],
    ['null', [null]],
    ['una lista dentro', [['insertar', 1]]],
    ['tipo desconocido', [{ tipo: 'borrar', clave: 1 }]],
    ['clave fuera de rango', [{ tipo: 'insertar', clave: 100 }]],
    ['sin clave', [{ tipo: 'insertar' }]],
    ['clave como texto', [{ tipo: 'buscar', clave: '5' }]],
    ['propiedades heredadas', [heredada]],
    ['instancia de una clase', [new Op()]],
    ['recorrido desconocido', [{ tipo: 'recorrido', orden: 'inverso' }]],
    ['__proto__ escrito en JSON', [JSON.parse('{"__proto__": {"tipo": "buscar"}, "clave": 1}')]],
  ])('operaciones: %s', (_n, ops) => {
    expect(() => pasosAbb([5], ops)).toThrow(ErrorArbol);
    expect(() => pasosAvl([5], ops)).toThrow(ErrorArbol);
    expect(() => pasosArbolB(3, [5], ops)).toThrow(ErrorArbol);
  });

  it('un getter no se ejecuta: la operación se rechaza sin leerlo', () => {
    expect(() => pasosAbb([5], [conGetter])).toThrow(ErrorArbol);
    expect(leido).toBe(false);
  });

  it('una lista con un iterador infinito no cuelga: se leen solo sus posiciones', () => {
    const trampa = (base: unknown[]) => {
      const l = [...base];
      Object.defineProperty(l, Symbol.iterator, {
        value: function* () {
          for (;;) yield base[0];
        },
      });
      return l;
    };
    expect(pasosAbb(trampa([5, 3])).at(-1)?.arbol?.clave).toBe(5);
    expect(() => pasosAbb([5], trampa([{ tipo: 'buscar', clave: 5 }]))).not.toThrow();
    expect(pasosAvl([5], trampa([{ tipo: 'buscar', clave: 5 }]))).toHaveLength(3);
  });

  it('los recorridos solo en los árboles binarios', () => {
    const rec = [{ tipo: 'recorrido', orden: 'inorden' }];
    expect(() => pasosAbb([5], rec)).not.toThrow();
    expect(() => pasosArbolB(3, [5], rec)).toThrow('El árbol B y el B+ no tienen recorridos.');
    expect(() => pasosArbolBMas(3, [5], rec)).toThrow(ErrorArbol);
  });

  it.each([[5], [2], ['3'], [3.5], [Number.NaN], [null]])('orden %s', (m) => {
    expect(() => pasosArbolB(m, [5])).toThrow(ErrorArbol);
    expect(() => pasosArbolBMas(m, [5])).toThrow(ErrorArbol);
  });

  it('en el borde: 12 claves de 0 a 99, 4 operaciones, −0 como 0', () => {
    const doce = [99, 0, 50, 25, 75, 12, 37, 62, 87, 6, 18, 31];
    const ops = [
      { tipo: 'eliminar', clave: 99 },
      { tipo: 'insertar', clave: 0 },
      { tipo: 'buscar', clave: 31 },
      { tipo: 'recorrido', orden: 'niveles' },
    ];
    expect(() => pasosAbb(doce, ops)).not.toThrow();
    expect(() => pasosAvl(doce, ops)).not.toThrow();
    expect(() => pasosArbolB(4, doce, ops.slice(0, 3))).not.toThrow();
    expect(() => pasosArbolBMas(3, doce, ops.slice(0, 3))).not.toThrow();
    expect(Object.is(pasosAbb([-0]).at(-1)?.arbol?.clave, 0)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Aliasing: un paso no comparte nada con otro ni con la entrada

describe('aliasing', () => {
  it('cambiar un paso no cambia los demás (binario)', () => {
    const pasos = pasosAvl([30, 10, 20, 40], [{ tipo: 'recorrido', orden: 'inorden' }]);
    const copia = JSON.stringify(pasos);
    for (const p of pasos) {
      const q = p as unknown as {
        arbol: { clave: number } | null;
        estados: Record<number, string>;
        camino: number[];
        salida: number[];
        variables: Record<string, unknown>;
        enlacesNuevos: unknown[];
        roles: { z: number } | null;
      };
      if (q.arbol) q.arbol.clave = -1;
      q.estados[999] = 'x';
      q.camino.push(999);
      q.salida.push(999);
      q.variables['z'] = 'x';
      q.enlacesNuevos.push([0, 0]);
      if (q.roles) q.roles.z = -1;
      // Se deshace solo este paso: si otro compartiera algo, ya se notaría.
      const restaurado = JSON.parse(copia) as unknown[];
      const k = pasos.indexOf(p);
      expect(JSON.stringify(pasos.filter((_, j) => j !== k))).toBe(
        JSON.stringify(restaurado.filter((_, j) => j !== k)),
      );
      pasos[k] = restaurado[k] as (typeof pasos)[number];
    }
  });

  it('cambiar un paso no cambia los demás (B+)', () => {
    const pasos = pasosArbolBMas(3, [1, 2, 3, 4, 5], [{ tipo: 'eliminar', clave: 1 }]);
    const copia = JSON.stringify(pasos);
    for (let k = 0; k < pasos.length; k++) {
      const p = pasos[k];
      if (!p) continue;
      (p.arbol.claves as number[]).push(-1);
      (p.destacadas as number[]).push(-1);
      (p.camino as number[]).push(-1);
      const restaurado = JSON.parse(copia) as unknown[];
      expect(JSON.stringify(pasos.filter((_, j) => j !== k))).toBe(
        JSON.stringify(restaurado.filter((_, j) => j !== k)),
      );
      pasos[k] = restaurado[k] as (typeof pasos)[number];
    }
  });

  it('la entrada no se toca y luego cambiarla no cambia los pasos', () => {
    const claves = [50, 30, 70];
    const ops: OperacionBinaria[] = [{ tipo: 'eliminar', clave: 50 }];
    const pasos = pasosAbb(claves, ops);
    expect(claves).toEqual([50, 30, 70]);
    expect(ops).toEqual([{ tipo: 'eliminar', clave: 50 }]);
    const antes = JSON.stringify(pasos);
    claves.push(1);
    (ops[0] as { clave: number }).clave = 1;
    expect(JSON.stringify(pasos)).toBe(antes);
  });
});

// ---------------------------------------------------------------------------
// Cada rama de préstamo y fusión, con sus claves (lo que el mensaje dice es lo que pasa)

describe('árbol B: cada rama del subdesborde', () => {
  const op = (pasos: readonly PasoArbolM<string>[], linea: string) => {
    const p = pasos.find((q) => q.linea === linea);
    if (!p) throw new Error(`falta ${linea}`);
    return p;
  };

  it('préstamo del hermano izquierdo (m = 3), tras cambiar la clave por su sucesor', () => {
    const pasos = pasosArbolB(3, [73, 64, 63, 18], [{ tipo: 'eliminar', clave: 64 }]);
    const p = op(pasos, 'eliminar.prestaIzq');
    expect(p.destacadas).toEqual([63, 73]);
    expect(Object.values(p.estados).sort()).toEqual(['mueve', 'mueve', 'resultado']);
    expect(p.mensaje).toContain(
      'La mayor del hermano (63) sube al padre y el separador (73) baja a este nodo: [73].',
    );
    expect(final(pasos)).toBe('[63]{[18] [73]}');
  });

  it('préstamo del hermano derecho (m = 4)', () => {
    const pasos = pasosArbolB(
      4,
      [90, 94, 50, 82, 23, 65, 91, 39, 8],
      [{ tipo: 'eliminar', clave: 65 }],
    );
    const p = op(pasos, 'eliminar.prestaDer');
    expect(p.destacadas).toEqual([91, 90]);
    expect(p.mensaje).toContain('la menor del hermano (91) sube al padre y el separador (90) baja');
    expect(final(pasos)).toBe('[39,82,91]{[8,23] [50] [90] [94]}');
  });

  it('fusión con el hermano izquierdo (m = 4): el separador baja y el padre es la raíz', () => {
    const pasos = pasosArbolB(4, [65, 72, 50, 5, 52, 39], [{ tipo: 'eliminar', clave: 72 }]);
    const p = op(pasos, 'eliminar.fusionIzq');
    expect(p.destacadas).toEqual([65]);
    expect(p.mensaje).toContain('el separador 65 que baja del padre');
    expect(p.mensaje).toContain('El padre es la raíz');
    expect(final(pasos)).toBe('[50]{[5,39] [52,65]}');
  });

  it('fusión con el hermano derecho (m = 4), y la raíz vacía se va', () => {
    const pasos = pasosArbolB(
      4,
      [10, 20, 30, 40],
      [
        { tipo: 'eliminar', clave: 20 },
        { tipo: 'eliminar', clave: 10 },
      ],
    );
    expect(pasos.filter((q) => q.operacion === 5).map((q) => q.linea)).toEqual([
      'eliminar.baja',
      'eliminar.quitaHoja',
      'eliminar.subdesborde',
      'eliminar.fusionDer',
      'eliminar.raizVacia',
      null,
    ]);
    expect(final(pasos)).toBe('[30,40]');
  });

  it('el desborde de la raíz dice que la clave sube a una raíz nueva', () => {
    const p = op(pasosArbolB(3, [1, 2, 3]), 'insertar.desborde');
    expect(p.mensaje).toContain('sube a una raíz nueva (este nodo es la raíz)');
    const q = op(pasosArbolB(3, [1, 2, 3, 4, 5]), 'insertar.divide');
    expect(q.mensaje).toContain('El padre recibe la clave: [2, 4].');
  });
});

describe('árbol B+: cada rama del subdesborde', () => {
  const op = (pasos: readonly PasoArbolM<string>[], inicio: string) => {
    const p = pasos.find((q) => q.mensaje.startsWith(inicio));
    if (!p) throw new Error(`falta «${inicio}»`);
    return p;
  };

  it.each([
    [
      'hoja, del izquierdo',
      3,
      [9, 54, 81, 4, 85],
      54,
      'Préstamo del hermano izquierdo: su última clave',
      [9],
      '[9,81]{[4] [9] [81,85]}',
      'se actualiza a 9',
    ],
    [
      'hoja, del derecho',
      3,
      [10, 20, 30],
      10,
      'Préstamo del hermano derecho: su primera clave',
      [20, 30],
      '[30]{[20] [30]}',
      'pasa a ser 30',
    ],
    [
      'hoja, del derecho (m = 4)',
      4,
      [10, 20, 30, 40, 50],
      10,
      'Préstamo del hermano derecho: su primera clave',
      [30, 40],
      '[40]{[20,30] [40,50]}',
      'pasa a ser 40',
    ],
    [
      'guía, del izquierdo',
      3,
      [41, 16, 68, 25, 58, 75, 90, 89, 22],
      58,
      'Préstamo del hermano izquierdo, girando',
      [41, 58],
      '[41,75]{[22]{[16] [22,25]} [58]{[41] [68]} [89]{[75] [89,90]}}',
      'la guía 58 baja a este nodo y la mayor del hermano, 41, sube',
    ],
    [
      'guía, del derecho',
      3,
      [10, 20, 30, 40, 50, 60],
      10,
      'Préstamo del hermano derecho, girando',
      [40, 30],
      '[40]{[30]{[20] [30]} [50]{[40] [50,60]}}',
      'la guía 30 baja a este nodo y la menor del hermano, 40, sube',
    ],
    [
      'fusión de hojas',
      3,
      [10, 20, 30, 40],
      10,
      'Fusión: ningún hermano',
      [20],
      '[30]{[20] [30,40]}',
      'se quita del padre la guía 20',
    ],
    [
      'fusión de hojas (m = 4)',
      4,
      [10, 20, 30, 40],
      10,
      'Fusión: ningún hermano',
      [30],
      '[20,30,40]',
      'se quita del padre la guía 30',
    ],
    [
      'fusión de nodos guía',
      3,
      [10, 20, 30, 40, 50],
      10,
      'Fusión de nodos guía',
      [30],
      '[30,40]{[20] [30] [40,50]}',
      'bajando del padre la guía 30',
    ],
  ] as const)('%s', (_n, m, claves, x, inicio, destacadas, fin, texto) => {
    const pasos = pasosArbolBMas(m, claves, [{ tipo: 'eliminar', clave: x }]);
    const p = op(pasos, inicio);
    expect(p.destacadas).toEqual(destacadas);
    expect(p.mensaje).toContain(texto);
    expect(Object.values(p.estados)).toContain('resultado');
    expect(final(pasos)).toBe(fin);
  });

  it('fusión de nodos guía con m = 4: dos hojas se funden, la guía vacía se funde y la raíz se va', () => {
    // 5…50 en orden parten la raíz: altura 3. Quitar 5 funde dos hojas a la
    // izquierda (la guía izquierda queda con una sola guía, el mínimo); quitar 50
    // funde las dos hojas de la derecha, su guía queda vacía y su hermano no
    // puede prestar: se funden las dos guías bajando el 35 de la raíz.
    const claves = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
    expect(final(pasosArbolBMas(4, claves))).toBe(
      '[35]{[15,25]{[5,10] [15,20] [25,30]} [45]{[35,40] [45,50]}}',
    );
    const pasos = pasosArbolBMas(4, claves, [
      { tipo: 'eliminar', clave: 5 },
      { tipo: 'eliminar', clave: 50 },
    ]);
    const guias = pasos.filter((p) => p.mensaje.startsWith('Fusión de nodos guía'));
    expect(guias).toHaveLength(1);
    const p = op(pasos, 'Fusión de nodos guía');
    expect(p.operacion).toBe(claves.length + 1);
    expect(p.destacadas).toEqual([35]);
    expect(Object.values(p.estados).sort()).toEqual(['mueve', 'resultado']);
    expect(formaM(p.arbol)).toBe('[]{[25,35]{[10,15,20] [25,30] [35,40,45]}}');
    expect(p.mensaje).toContain('bajando del padre la guía 35');
    expect(p.mensaje).toContain('El padre es la raíz');
    const k = pasos.findIndex((q) => q.mensaje.startsWith('Fusión de nodos guía'));
    expect(pasos[k - 1]?.mensaje).toContain('el mínimo de un nodo guía es ⌈m/2⌉ − 1 = 1');
    expect(pasos[k + 1]?.mensaje).toContain('La raíz quedó sin guías');
    expect(final(pasos)).toBe('[25,35]{[10,15,20] [25,30] [35,40,45]}');
    expect(pasos).toHaveLength(52);
  });
});

describe('AVL: rotaciones con padre y con subárbol que pasa de lado', () => {
  const pasos = pasosAvl([10, 20, 30, 40, 50, 25, 5]);
  it('RR en la raíz, RR bajo un padre y RL con subárbol t2', () => {
    const rot = pasos.filter((p) => p.linea?.startsWith('balancear.rot'));
    expect(rot.map((p) => [p.linea, p.roles, p.enlacesNuevos])).toEqual([
      // 10 20 30: 20 sube a la raíz.
      ['balancear.rotIzq', { z: 1, y: 2, x: 3 }, [[2, 1]]],
      // 30 40 50 bajo el 20: el enlace del padre (20 → 40) también es nuevo.
      [
        'balancear.rotIzq',
        { z: 3, y: 4, x: 5 },
        [
          [2, 4],
          [4, 3],
        ],
      ],
      // RL en la raíz 20: primero sobre y = 40, luego sobre z = 20; el 25 pasa a ser hijo de 20.
      [
        'balancear.rotDerIzq',
        { z: 2, y: 4, x: 3 },
        [
          [2, 3],
          [3, 4],
        ],
      ],
      [
        'balancear.rotIzq',
        { z: 2, y: 4, x: 3 },
        [
          [3, 2],
          [2, 6],
        ],
      ],
    ]);
    expect(rot[1]?.mensaje).toContain('y no tenía hijo izquierdo');
  });

  it('cada desequilibrio nombra a z, y, x con sus fe; el camino no pierde nodos', () => {
    const fe = pasos.filter((p) => p.linea === 'balancear.fe');
    expect(fe.map((p) => p.variables)).toEqual([
      { x: 30, z: 10, y: 20, 'fe(z)': '−2', 'fe(y)': '−1', caso: 'RR' },
      { x: 50, z: 30, y: 40, 'fe(z)': '−2', 'fe(y)': '−1', caso: 'RR' },
      { x: 25, z: 20, y: 40, 'fe(z)': '−2', 'fe(y)': '+1', caso: 'RL' },
    ]);
    expect(fe[2]?.mensaje).toContain('x = 30 es el hijo más alto de y');
    expect(fe[2]?.camino).toEqual([3]);
  });

  it('una eliminación que desequilibra dos nodos: rota abajo y luego otra vez en la raíz', () => {
    // Árbol de Fibonacci de 12 claves (insertadas por niveles, sin rotar): el lado
    // derecho es el más bajo posible. Quitar 88 (dos hijos: lo reemplaza 96) acorta
    // ese lado: primero se desequilibra el 96 y, rotado, el 64 de la raíz.
    const claves = [64, 40, 88, 24, 56, 80, 96, 16, 32, 48, 72, 8];
    const pasos = pasosAvl(claves, [{ tipo: 'eliminar', clave: 88 }]);
    const antes = pasos.findLast((p) => p.operacion === claves.length - 1);
    expect(forma(antes?.arbol ?? null)).toBe(
      '(64 (40 (24 (16 (8 . .) .) (32 . .)) (56 (48 . .) .)) (88 (80 (72 . .) .) (96 . .)))',
    );
    expect(pasos.some((p) => p.roles)).toBe(true);
    expect(pasos.filter((p) => p.operacion < claves.length && p.roles)).toEqual([]);
    const op = pasos.filter((p) => p.operacion === claves.length);
    expect(op.map((p) => p.linea)).toEqual([
      'eliminar.mayor',
      'eliminar.minimo',
      'eliminar.copia',
      'balancear.revisa',
      'balancear.fe',
      'balancear.rotDer',
      'balancear.fe',
      'balancear.rotDer',
      null,
    ]);
    const fe = op.filter((p) => p.linea === 'balancear.fe');
    expect(fe.map((p) => p.variables)).toEqual([
      { x: 88, z: 96, y: 80, 'fe(z)': '+2', 'fe(y)': '+1', caso: 'LL' },
      { x: 88, z: 64, y: 40, 'fe(z)': '+2', 'fe(y)': '+1', caso: 'LL' },
    ]);
    expect(fe[0]?.mensaje).toContain('z = 96 es el primero');
    expect(fe[1]?.mensaje).toContain('fe(64) = 4 − 2 = +2');
    expect(fe[1]?.mensaje).toContain('z = 64 es el siguiente');
    expect(op[3]?.mensaje).toContain('puede hacer falta más de una rotación');
    expect(op.at(-1)?.mensaje).toContain('equilibrado otra vez');
    expect(forma(pasos.at(-1)?.arbol ?? null)).toBe(
      '(40 (24 (16 (8 . .) .) (32 . .)) (64 (56 (48 . .) .) (80 (72 . .) (96 . .))))',
    );
    expect(pasos).toHaveLength(59);
  });
});
