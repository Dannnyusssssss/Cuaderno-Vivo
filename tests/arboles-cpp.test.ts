// El C++ de la 2.4 (ABB, AVL y ArbolB) y los motores del simulador
// (engines/abb.ts, avl.ts y arbol-b.ts) no divergen: en cada caso publicado,
// cada árbol que el programa dibuja —la salida que check:cpp le exige— es el
// árbol del motor con la misma historia de inserciones y eliminaciones; en el
// AVL, también el fe de cada nodo. Cada «buscar», cada «ya está» y cada «no
// está» coinciden con las claves del árbol del motor, y los recorridos, la
// altura, los nodos y las hojas, con los de su foto. El caso 1 de cada
// ejercicio es un ejemplo del motor, y los topes del main son los del
// simulador.
//
// Aquí solo se leen las salidas: que cada *.entrada.txt produzca exactamente su
// *.salida.txt (en las dos vistas de punteros) lo exige check:cpp al compilar y
// correr cada caso.
//
// La prueba diferencial con miles de casos al azar (claves, operaciones y
// órdenes en el dominio del motor; cada operación comparada) se hizo aparte al
// escribir los ejercicios; aquí quedan atados los casos que se publican.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EJEMPLOS_ABB, LINEAS_ABB, pasosAbb, type NodoBinario } from '../src/engines/abb.ts';
import { TOPES_ARBOL, type OperacionClave } from '../src/engines/arbol-comun.ts';
import {
  EJEMPLOS_ARBOL_B,
  LINEAS_ARBOL_B,
  ORDENES_ARBOL_B,
  pasosArbolB,
  type NodoMulti,
  type OrdenArbolB,
} from '../src/engines/arbol-b.ts';
import { EJEMPLOS_AVL, LINEAS_AVL, pasosAvl } from '../src/engines/avl.ts';
import { carpetaEjercicio, leerMeta } from '../src/lib/ejercicios-cpp.ts';

type Motor = 'abb' | 'avl' | 'arbol-b';
const RUTA = (e: Motor) => `estructura-de-datos/2-4-arboles/${e}`;

const leer = (e: Motor, archivo: string) =>
  readFileSync(join(carpetaEjercicio(RUTA(e)), archivo), 'utf8').replace(/\r\n?/g, '\n');

const casos = (e: Motor) => leerMeta(RUTA(e)).casos.map((c) => c.id);

// ---------------------------------------------------------------------------
// Formas y recorridos de las fotos del motor

/** «(50 (30 . .) .)»: la forma de un árbol binario. */
const forma = (n: NodoBinario | null): string =>
  n ? `(${String(n.clave)} ${forma(n.izq)} ${forma(n.der)})` : '.';

/** «30:+1 50:0»: el fe de cada nodo, en inorden. */
const fes = (n: NodoBinario | null): string[] =>
  n ? [...fes(n.izq), `${String(n.clave)}:${String(n.fe)}`, ...fes(n.der)] : [];

/** «[10]{[5] [20]}»: la forma de un árbol B. */
const formaM = (n: NodoMulti): string =>
  `[${n.claves.join(',')}]` + (n.hijos ? `{${n.hijos.map(formaM).join(' ')}}` : '');

const pre = (n: NodoBinario | null): number[] => (n ? [n.clave, ...pre(n.izq), ...pre(n.der)] : []);
const ino = (n: NodoBinario | null): number[] => (n ? [...ino(n.izq), n.clave, ...ino(n.der)] : []);
const post = (n: NodoBinario | null): number[] =>
  n ? [...post(n.izq), ...post(n.der), n.clave] : [];
function niveles(n: NodoBinario | null): number[] {
  const salida: number[] = [];
  const cola = n ? [n] : [];
  for (const x of cola) {
    salida.push(x.clave);
    if (x.izq) cola.push(x.izq);
    if (x.der) cola.push(x.der);
  }
  return salida;
}
const hojas = (n: NodoBinario | null): number =>
  !n ? 0 : !n.izq && !n.der ? 1 : hojas(n.izq) + hojas(n.der);
const clavesM = (n: NodoMulti): number[] => [...n.claves, ...(n.hijos ?? []).flatMap(clavesM)];

// ---------------------------------------------------------------------------
// Lectura de la salida del programa

/** Árbol binario desde el dibujo acostado (der, nodo, izq; 4 espacios por nivel). */
function binarioDe(lineas: readonly string[], conFe: boolean): { forma: string; fes: string[] } {
  if (lineas.length === 0) throw new Error('dibujo sin líneas (el vacío dice «(arbol vacio)»)');
  if (lineas.length === 1 && lineas[0] === '(arbol vacio)') return { forma: '.', fes: [] };
  if (lineas.some((l) => l.includes('(fe=') !== conFe)) {
    throw new Error(conFe ? 'un nodo del AVL sin su fe' : 'el ABB no dibuja el fe');
  }
  const nodos = lineas
    .map((l) => {
      const m = /^((?: {4})*)(\d+)(?: \(fe=(-?\d+)\))?$/.exec(l);
      if (m === null) throw new Error(`línea de dibujo inesperada: «${l}»`);
      return {
        prof: (m[1] ?? '').length / 4,
        clave: Number(m[2]),
        fe: m[3] === undefined ? null : Number(m[3]),
      };
    })
    .reverse(); // el dibujo va de mayor a menor: al revés queda en inorden
  // En un tramo en inorden, la raíz es el único nodo menos profundo.
  interface Armado {
    texto: string;
    fes: string[];
  }
  const armar = (a: number, b: number, prof: number): Armado => {
    if (a > b) return { texto: '.', fes: [] };
    const tramo = nodos.slice(a, b + 1);
    const raices = tramo.filter((n) => n.prof === prof);
    if (raices.length !== 1 || tramo.some((n) => n.prof < prof)) {
      throw new Error('el dibujo no es un árbol');
    }
    const i = a + tramo.findIndex((n) => n.prof === prof);
    const n = nodos[i];
    if (n === undefined) throw new Error('el dibujo no es un árbol');
    const izq = armar(a, i - 1, prof + 1);
    const der = armar(i + 1, b, prof + 1);
    const propio = n.fe === null ? [] : [`${String(n.clave)}:${String(n.fe)}`];
    return {
      texto: `(${String(n.clave)} ${izq.texto} ${der.texto})`,
      fes: [...izq.fes, ...propio, ...der.fes],
    };
  };
  const t = armar(0, nodos.length - 1, 0);
  return { forma: t.texto, fes: t.fes };
}

/** Árbol B desde el dibujo de lado (preorden, 4 espacios por nivel). */
function multiDe(lineas: readonly string[]): string {
  interface M {
    claves: number[];
    hijos: M[] | null;
  }
  const pila: { prof: number; nodo: M }[] = [];
  let raiz: M | null = null;
  for (const l of lineas) {
    const m = /^((?: {4})*)\[([\d ]*)\]$/.exec(l);
    if (m === null) throw new Error(`línea de dibujo inesperada: «${l}»`);
    const prof = (m[1] ?? '').length / 4;
    const texto = m[2] ?? '';
    const nodo: M = { claves: texto === '' ? [] : texto.split(' ').map(Number), hijos: null };
    while ((pila.at(-1)?.prof ?? -1) >= prof) pila.pop();
    const padre = pila.at(-1);
    if (padre === undefined) {
      if (raiz !== null) throw new Error('el dibujo tiene dos raíces');
      raiz = nodo;
    } else {
      if (prof !== padre.prof + 1) throw new Error('el dibujo salta un nivel');
      (padre.nodo.hijos ??= []).push(nodo);
    }
    pila.push({ prof, nodo });
  }
  if (raiz === null) throw new Error('dibujo vacío');
  const texto = (n: M): string =>
    `[${n.claves.join(',')}]` + (n.hijos ? `{${n.hijos.map(texto).join(' ')}}` : '');
  return texto(raiz);
}

type Evento =
  | { readonly tipo: 'cambio'; readonly op: 'insertar' | 'eliminar'; readonly clave: number }
  | { readonly tipo: 'nada'; readonly op: 'insertar' | 'eliminar'; readonly clave: number }
  | { readonly tipo: 'dibujo'; readonly lineas: readonly string[] }
  | { readonly tipo: 'buscar'; readonly clave: number; readonly esta: boolean }
  | {
      readonly tipo: 'recorridos';
      readonly listas: Readonly<Record<'pre' | 'ino' | 'post' | 'niv', readonly number[]>>;
      readonly cifras: readonly number[];
    }
  | { readonly tipo: 'tope' };

/** Lo que el programa hizo en un caso, en orden. */
function eventos(e: Motor, caso: string): Evento[] {
  const lineas = leer(e, `casos/${caso}.salida.txt`).split('\n');
  const numeros = (texto: string) =>
    texto
      .trim()
      .split(/\s+/)
      .filter((t) => t !== '')
      .map(Number);
  const resultado: Evento[] = [];
  lineas.forEach((linea, n) => {
    const op = /(Insertar|Eliminar) (\d+): (listo\.|ya esta en el arbol|no esta en el arbol)/.exec(
      linea,
    );
    if (op !== null) {
      resultado.push({
        tipo: op[3] === 'listo.' ? 'cambio' : 'nada',
        op: op[1] === 'Insertar' ? 'insertar' : 'eliminar',
        clave: Number(op[2]),
      });
      return;
    }
    if (/Arbol \(acostado, raiz a la izquierda\):$|Arbol B de orden \d \(de lado/.test(linea)) {
      const dibujo: string[] = [];
      for (let k = n + 1; (lineas[k] ?? '') !== ''; k++) dibujo.push(lineas[k] ?? '');
      resultado.push({ tipo: 'dibujo', lineas: dibujo });
      return;
    }
    const buscar = /buscar\((\d+)\) = (true|false)$/.exec(linea);
    if (buscar !== null) {
      resultado.push({ tipo: 'buscar', clave: Number(buscar[1]), esta: buscar[2] === 'true' });
      return;
    }
    if (/Ya hay \d+ claves: es el tope\./.test(linea)) {
      resultado.push({ tipo: 'tope' });
      return;
    }
    const preorden = /Preorden: {4}(.*)$/.exec(linea);
    if (preorden !== null) {
      const resto = (k: number, rotulo: string) => {
        const texto = lineas[n + k] ?? '';
        if (!texto.startsWith(rotulo)) throw new Error(`caso ${caso}: falta «${rotulo}»`);
        return numeros(texto.slice(rotulo.length));
      };
      const cifras = /^Altura: (\d+)(?: {2}Nodos: (\d+) {2}Hojas: (\d+))?$/.exec(
        lineas[n + 4] ?? '',
      );
      if (cifras === null) throw new Error(`caso ${caso}: recorridos sin la altura`);
      resultado.push({
        tipo: 'recorridos',
        listas: {
          pre: numeros(preorden[1] ?? ''),
          ino: resto(1, 'Inorden:'),
          post: resto(2, 'Postorden:'),
          niv: resto(3, 'Por niveles:'),
        },
        // Sin «Nodos» ni «Hojas» (el AVL), esos dos grupos quedan sin valor.
        cifras: [cifras[1], cifras[2], cifras[3]].flatMap((c) =>
          c === undefined ? [] : [Number(c)],
        ),
      });
    }
  });
  return resultado;
}

/** El orden del árbol B del caso (el de sus dibujos). */
function ordenDe(caso: string): OrdenArbolB {
  const ms = new Set(
    [...leer('arbol-b', `casos/${caso}.salida.txt`).matchAll(/Arbol B de orden (\d)/g)].map((m) =>
      Number(m[1]),
    ),
  );
  const [m] = [...ms];
  if (ms.size !== 1 || (m !== 3 && m !== 4)) throw new Error(`caso ${caso}: orden ambiguo`);
  return m;
}

// ---------------------------------------------------------------------------
// La historia en el motor

/** Claves (las inserciones del principio) y operaciones de una historia, como las pide el motor. */
function enMotor(historia: readonly OperacionClave[]) {
  const i = historia.findIndex((o) => o.tipo !== 'insertar');
  const corte = i < 0 ? historia.length : i;
  return {
    claves: historia.slice(0, corte).map((o) => o.clave),
    ops: historia.slice(corte),
  };
}

/** La foto final del motor y las líneas que corrió, para una historia. */
function correr(e: Motor, m: OrdenArbolB, historia: readonly OperacionClave[]) {
  const { claves, ops } = enMotor(historia);
  expect(claves.length, 'las inserciones del principio caben en el motor').toBeLessThanOrEqual(
    TOPES_ARBOL.maxCantidad,
  );
  expect(ops.length, 'las operaciones caben en el motor').toBeLessThanOrEqual(4);
  if (e === 'arbol-b') {
    const pasos = pasosArbolB(m, claves, ops);
    const arbol = pasos.at(-1)?.arbol;
    if (arbol === undefined) throw new Error('el motor no dio pasos');
    return { binario: null, multi: arbol, pasos };
  }
  const pasos = e === 'abb' ? pasosAbb(claves, ops) : pasosAvl(claves, ops);
  return { binario: pasos.at(-1)?.arbol ?? null, multi: null, pasos };
}

const VACIO: NodoMulti = { id: 0, claves: [], hijos: null, siguiente: null };

/**
 * Recorre los eventos de un caso con su historia en el motor y comprueba cada
 * uno. Devuelve las líneas del motor que corrieron (para la cobertura) y la
 * historia final.
 */
function comprobarCaso(e: Motor, caso: string) {
  const m: OrdenArbolB = e === 'arbol-b' ? ordenDe(caso) : 3;
  const historia: OperacionClave[] = [];
  const lineas = new Set<string>();
  const variables: Record<string, unknown>[] = [];
  const contadas = new Set<number>();
  const estado = () => {
    if (historia.length === 0) return { binario: null, multi: VACIO };
    const r = correr(e, m, historia);
    // Cada historia se cuenta una vez y solo por su última operación (las
    // anteriores ya se contaron con su propia historia).
    if (!contadas.has(historia.length)) {
      contadas.add(historia.length);
      const ultima = historia.length - 1;
      for (const p of r.pasos.filter((q) => q.operacion === ultima)) {
        if (p.linea !== null) lineas.add(p.linea);
        if (p.linea === 'balancear.fe') variables.push({ ...p.variables, op: ultima });
      }
    }
    return r;
  };
  const lista = eventos(e, caso);
  // Ningún «listo» se le escapa al lector de eventos, y cada uno va con su dibujo.
  const listos = leer(e, `casos/${caso}.salida.txt`).match(/: listo\.$/gm) ?? [];
  expect(lista.filter((ev) => ev.tipo === 'cambio')).toHaveLength(listos.length);
  lista.forEach((ev, k) => {
    if (ev.tipo === 'cambio')
      expect(lista[k + 1]?.tipo, `caso ${caso}, evento ${String(k)}`).toBe('dibujo');
  });
  for (const evento of lista) {
    const contexto = `${e} caso ${caso}, historia ${JSON.stringify(historia)}`;
    const ahora = estado();
    const claves = ahora.multi ? clavesM(ahora.multi) : ino(ahora.binario);
    switch (evento.tipo) {
      case 'cambio':
        expect(claves.includes(evento.clave), contexto).toBe(evento.op === 'eliminar');
        historia.push({ tipo: evento.op, clave: evento.clave });
        break;
      case 'nada':
        expect(claves.includes(evento.clave), contexto).toBe(evento.op === 'insertar');
        break;
      case 'buscar':
        expect(evento.esta, `${contexto}: buscar(${String(evento.clave)})`).toBe(
          claves.includes(evento.clave),
        );
        break;
      case 'tope':
        expect(claves.length, contexto).toBe(TOPES_ARBOL.maxCantidad);
        break;
      case 'dibujo':
        if (e === 'arbol-b') {
          expect(multiDe(evento.lineas), contexto).toBe(formaM(ahora.multi ?? VACIO));
        } else {
          const dibujo = binarioDe(evento.lineas, e === 'avl');
          expect(dibujo.forma, contexto).toBe(forma(ahora.binario));
          if (e === 'avl') expect(dibujo.fes, contexto).toEqual(fes(ahora.binario));
        }
        break;
      case 'recorridos': {
        const b = ahora.binario;
        expect(evento.listas, contexto).toEqual({
          pre: pre(b),
          ino: ino(b),
          post: post(b),
          niv: niveles(b),
        });
        const altura = b?.altura ?? 0;
        expect(evento.cifras, contexto).toEqual(
          e === 'abb' ? [altura, ino(b).length, hojas(b)] : [altura],
        );
        break;
      }
    }
  }
  return { lineas, variables, historia };
}

// ---------------------------------------------------------------------------

describe.each(['abb', 'avl', 'arbol-b'] as const)('%s (C++) frente al motor', (e) => {
  it('hay al menos 2 casos, uno de borde', () => {
    const lista = leerMeta(RUTA(e)).casos;
    expect(lista.length).toBeGreaterThanOrEqual(2);
    expect(lista.some((c) => c.borde === true)).toBe(true);
  });

  it.each(casos(e))('caso %s: cada dibujo, búsqueda y recorrido coincide con el motor', (caso) => {
    const { historia } = comprobarCaso(e, caso);
    expect(historia.length).toBeGreaterThan(0);
  });

  it('los casos dibujan el árbol vacío y, en los binarios, muestran los recorridos', () => {
    const todos = casos(e).flatMap((c) => eventos(e, c));
    const dibujos = todos.flatMap((ev) => (ev.tipo === 'dibujo' ? [ev.lineas.join('\n')] : []));
    expect(dibujos).toContain(e === 'arbol-b' ? '[]' : '(arbol vacio)');
    if (e !== 'arbol-b') {
      const recorridos = todos.filter((ev) => ev.tipo === 'recorridos');
      expect(recorridos.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('los topes del main son los del simulador', () => {
    const main = leer(e, 'main.cpp');
    expect(main).toContain(`const int MAX_CLAVES = ${String(TOPES_ARBOL.maxCantidad)};`);
    expect(main).toContain(`const int MAX_CLAVE = ${String(TOPES_ARBOL.max)};`);
    expect(main).toContain('leerEnRango("Clave", 0, MAX_CLAVE, x)');
    expect(TOPES_ARBOL.min).toBe(0);
    if (e === 'arbol-b') {
      expect(main).toContain(ORDENES_ARBOL_B.map((o) => `m == ${String(o)}`).join(' || '));
    }
  });

  it('una entrada inválida y la entrada que se acaba se manejan sin romper', () => {
    const textos = casos(e).map((c) => leer(e, `casos/${c}.salida.txt`));
    expect(textos.some((t) => t.includes('Entrada invalida: escribe un numero entero.'))).toBe(
      true,
    );
    expect(textos.some((t) => t.includes('Fuera de rango.'))).toBe(true);
    expect(textos.some((t) => t.trimEnd().endsWith('No hay mas datos.'))).toBe(true);
    expect(textos.some((t) => t.includes('Ya hay 12 claves: es el tope.'))).toBe(true);
    expect(textos.some((t) => t.includes('ya esta en el arbol; no se repiten claves.'))).toBe(true);
  });

  it('ningún archivo usa contenedores de la STL ni nombra vector', () => {
    for (const archivo of leerMeta(RUTA(e)).archivos) {
      const texto = leer(e, archivo);
      expect(/\bvector\b/i.test(texto), archivo).toBe(false);
      expect(/#include\s*<(list|queue|deque|stack|map|set|algorithm)>/.test(texto), archivo).toBe(
        false,
      );
    }
  });
});

describe('cada función con líneas en el motor existe en el .cpp (para atar las líneas en B1)', () => {
  const metodo: Readonly<Record<string, string>> = { niveles: 'porNiveles' };
  it.each([
    ['abb', 'ABB', LINEAS_ABB],
    ['avl', 'AVL', LINEAS_AVL],
    ['arbol-b', 'ArbolB', LINEAS_ARBOL_B],
  ] as const)('%s', (e, clase, tabla) => {
    const cpp = leer(e, `${clase}.cpp`);
    for (const funcion of Object.keys(tabla)) {
      expect(cpp, funcion).toContain(`${clase}::${metodo[funcion] ?? funcion}(`);
    }
  });
});

describe('los casos 1 son ejemplos del motor y los casos cubren cada rama', () => {
  const historiaDe = (e: Motor) => comprobarCaso(e, '1').historia;

  it('ABB: el ejemplo «Para eliminar», con los tres casos de eliminar', () => {
    const ejemplo = EJEMPLOS_ABB.find((x) => x.nombre === 'Para eliminar');
    expect(enMotor(historiaDe('abb'))).toEqual({
      claves: ejemplo?.claves,
      ops: ejemplo?.operaciones,
    });
  });

  it('AVL: el «Ejemplo de clase» y después dos eliminaciones', () => {
    const ejemplo = EJEMPLOS_AVL.find((x) => x.nombre === 'Ejemplo de clase');
    const { claves, ops } = enMotor(historiaDe('avl'));
    expect(claves).toEqual(ejemplo?.claves);
    expect(ops.map((o) => o.tipo)).toEqual(['eliminar', 'eliminar']);
  });

  it('árbol B: el ejemplo «Con eliminaciones», con m = 3', () => {
    const ejemplo = EJEMPLOS_ARBOL_B.find((x) => x.nombre === 'Con eliminaciones');
    expect(ordenDe('1')).toBe(ejemplo?.m);
    expect(enMotor(historiaDe('arbol-b'))).toEqual({
      claves: ejemplo?.claves,
      ops: ejemplo?.operaciones,
    });
  });

  const lineasDe = (e: Motor) => {
    const todas = new Set<string>();
    const variables: Record<string, unknown>[] = [];
    for (const caso of casos(e)) {
      const r = comprobarCaso(e, caso);
      for (const l of r.lineas) todas.add(l);
      variables.push(...r.variables.map((v) => ({ ...v, caso })));
    }
    return { todas, variables };
  };

  it('ABB: hoja, un hijo de cada lado y dos hijos (sucesor)', () => {
    const { todas } = lineasDe('abb');
    for (const l of [
      'eliminar.sinIzq',
      'eliminar.sinDer',
      'eliminar.copia',
      'eliminar.quitaSucesor',
    ]) {
      expect(todas.has(l), l).toBe(true);
    }
  });

  it('AVL: las cuatro rotaciones, el empate fe(y) = 0 y dos desequilibrios en una eliminación', () => {
    const { todas, variables } = lineasDe('avl');
    for (const l of [
      'balancear.rotDer',
      'balancear.rotIzq',
      'balancear.rotIzqDer',
      'balancear.rotDerIzq',
    ]) {
      expect(todas.has(l), l).toBe(true);
    }
    expect(variables.some((v) => v['fe(y)'] === '0')).toBe(true);
    const porOperacion = new Map<string, number>();
    for (const v of variables) {
      const clave = `${String(v['caso'])}/${String(v['op'])}`;
      porOperacion.set(clave, (porOperacion.get(clave) ?? 0) + 1);
    }
    expect(Math.max(...porOperacion.values())).toBeGreaterThanOrEqual(2);
  });

  it('árbol B: división, raíz nueva, sucesor, los dos préstamos, las dos fusiones y la raíz vacía', () => {
    const { todas } = lineasDe('arbol-b');
    for (const l of [
      'insertar.divide',
      'insertar.nuevaRaiz',
      'eliminar.sucesor',
      'eliminar.prestaIzq',
      'eliminar.prestaDer',
      'eliminar.fusionIzq',
      'eliminar.fusionDer',
      'eliminar.raizVacia',
    ]) {
      expect(todas.has(l), l).toBe(true);
    }
    expect(new Set(casos('arbol-b').map(ordenDe))).toEqual(new Set([3, 4]));
  });
});

describe('decisiones del motor que el C++ comparte', () => {
  it('ArbolB: sube la clave de la posición m / 2 (con m = 4, la de centro-derecha)', () => {
    expect(leer('arbol-b', 'ArbolB.cpp')).toContain('int medio = m / 2;');
  });

  it('ArbolB: el mínimo es ceil(m/2) - 1 y se prueba primero el hermano izquierdo', () => {
    const cpp = leer('arbol-b', 'ArbolB.cpp');
    expect(cpp).toContain('int minimo = (m + 1) / 2 - 1;');
    expect(cpp.indexOf('prestarIzq(p, i);')).toBeLessThan(cpp.indexOf('prestarDer(p, i);'));
  });

  it('AVL: un hijo con fe = 0 cuenta como línea recta (rotación simple)', () => {
    const cpp = leer('avl', 'AVL.cpp');
    expect(cpp).toContain('if (fe(n->getIzq()) < 0)');
    expect(cpp).toContain('if (fe(n->getDer()) > 0)');
  });
});
