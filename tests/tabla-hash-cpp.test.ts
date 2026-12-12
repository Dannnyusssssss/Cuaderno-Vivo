// El C++ de la tabla hash (2.3) y el motor del simulador (engines/hash.ts) no
// divergen: en cada caso, las dos tablas que el programa muestra —la salida que
// check:cpp le exige— son el estado del motor con las mismas claves insertadas
// hasta ese momento, cada «buscar» devuelve lo que da el motor (true o false
// por encadenamiento; la casilla o -1 con sondeo lineal) y las claves que no
// entraron en el sondeo son las que el motor da por «Tabla llena». El caso 1
// es el «Ejemplo de clase» del motor, y los topes del main son los del
// simulador. Nodo es el mismo de la 1.5.
//
// La prueba diferencial con miles de tablas se hizo aparte al escribir el
// ejercicio; aquí quedan atados los casos que se publican.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EJEMPLO_HASH,
  pasosHash,
  TAMANOS_TABLA,
  TOPES_HASH,
  type MetodoHash,
  type PasoHash,
} from '../src/engines/hash.ts';
import { carpetaEjercicio, leerMeta } from '../src/lib/ejercicios-cpp.ts';

const RUTA = 'estructura-de-datos/2-3-busqueda/tabla-hash';

const leer = (archivo: string) =>
  readFileSync(join(carpetaEjercicio(RUTA), archivo), 'utf8').replace(/\r\n?/g, '\n');

function ultimo(metodo: MetodoHash, m: number, claves: readonly number[], buscada: number) {
  const paso: PasoHash | undefined = pasosHash(metodo, m, claves, buscada).at(-1);
  if (paso === undefined) throw new Error(`${metodo}: el motor no dio pasos`);
  return paso;
}

type Evento =
  | { readonly tipo: 'insertar'; readonly clave: number; readonly enLasDos: boolean }
  | {
      readonly tipo: 'mostrar';
      readonly m: number;
      readonly listas: readonly (readonly number[])[];
      readonly casillas: readonly (number | null)[];
    }
  | {
      readonly tipo: 'buscar';
      readonly clave: number;
      readonly encadenamiento: boolean;
      readonly sondeo: number;
    };

/** Lo que el programa hizo en un caso, en orden: inserciones, tablas y búsquedas. */
function eventos(caso: string): Evento[] {
  const lineas = leer(`casos/${caso}.salida.txt`).split('\n');
  const resultado: Evento[] = [];
  lineas.forEach((linea, n) => {
    const insertar = /Insertar (\d+): (en las dos tablas|solo por encadenamiento)/.exec(linea);
    if (insertar !== null) {
      resultado.push({
        tipo: 'insertar',
        clave: Number(insertar[1]),
        enLasDos: insertar[2] === 'en las dos tablas',
      });
      return;
    }
    const encadenamiento = /Encadenamiento: buscar\((\d+)\) = (true|false)$/.exec(linea);
    if (encadenamiento !== null) {
      const sondeo = /^Sondeo lineal: {2}buscar\((\d+)\) = (-?\d+)$/.exec(lineas[n + 1] ?? '');
      if (sondeo === null || sondeo[1] !== encadenamiento[1]) {
        throw new Error(`caso ${caso}, línea ${String(n + 1)}: búsqueda sin su sondeo`);
      }
      resultado.push({
        tipo: 'buscar',
        clave: Number(encadenamiento[1]),
        encadenamiento: encadenamiento[2] === 'true',
        sondeo: Number(sondeo[2]),
      });
      return;
    }
    const titulo = /Encadenamiento \(m = (\d+)\):$/.exec(linea);
    if (titulo === null) return;
    const m = Number(titulo[1]);
    const casilla = (texto: string | undefined, i: number) => {
      const prefijo = `${String(i)}: `;
      if (texto?.startsWith(prefijo) !== true) {
        throw new Error(`caso ${caso}, línea ${String(n + 1)}: falta la casilla ${String(i)}`);
      }
      return texto.slice(prefijo.length);
    };
    const listas = Array.from({ length: m }, (_, i) => {
      const nodos = casilla(lineas[n + 1 + i], i).split(' -> ');
      expect(nodos.at(-1), `caso ${caso}: la lista termina en NULL`).toBe('NULL');
      return nodos.slice(0, -1).map(Number);
    });
    expect(lineas[n + 1 + m]).toBe(`Sondeo lineal (m = ${String(m)}):`);
    const casillas = Array.from({ length: m }, (_, i) => {
      const texto = casilla(lineas[n + 2 + m + i], i);
      return texto === '-' ? null : Number(texto);
    });
    resultado.push({ tipo: 'mostrar', m, listas, casillas });
  });
  return resultado;
}

/** El tamaño de la tabla del caso: el de sus «Mostrar». */
function tamano(caso: string, lista: readonly Evento[]): number {
  const ms = new Set(lista.flatMap((e) => (e.tipo === 'mostrar' ? [e.m] : [])));
  if (ms.size !== 1) throw new Error(`caso ${caso}: el caso muestra las tablas una vez o más`);
  return [...ms][0] ?? 0;
}

/** El valor de `const int NOMBRE = n;` en main.cpp. */
function constante(nombre: string): number {
  const m = new RegExp(`const int ${nombre} = (\\d+);`).exec(leer('main.cpp'));
  if (m === null) throw new Error(`falta ${nombre} en main.cpp`);
  return Number(m[1]);
}

const CASOS = leerMeta(RUTA).casos.map((c) => c.id);

describe('TablaHash y TablaLineal (C++) frente al motor', () => {
  it('hay al menos 2 casos, uno de borde', () => {
    const casos = leerMeta(RUTA).casos;
    expect(casos.length).toBeGreaterThanOrEqual(2);
    expect(casos.some((c) => c.borde === true)).toBe(true);
  });

  it.each(CASOS)('caso %s: tablas, búsquedas y sondeo lleno coinciden con el motor', (caso) => {
    const lista = eventos(caso);
    const m = tamano(caso, lista);
    const claves: number[] = [];
    for (const evento of lista) {
      const contexto = `caso ${caso}, m = ${String(m)}, claves ${claves.join(' ')}`;
      if (evento.tipo === 'insertar') {
        claves.push(evento.clave);
        const llenas = pasosHash('sondeo', m, claves, 0).filter((p) =>
          p.mensaje.startsWith('Tabla llena'),
        ).length;
        const anteriores = lista
          .slice(0, lista.indexOf(evento) + 1)
          .filter((e) => e.tipo === 'insertar' && !e.enLasDos).length;
        expect(anteriores, `${contexto}: inserciones fuera del sondeo`).toBe(llenas);
      } else if (evento.tipo === 'mostrar') {
        expect(claves.length, contexto).toBeGreaterThan(0);
        expect(evento.listas, contexto).toEqual(ultimo('encadenamiento', m, claves, 0).listas);
        expect(evento.casillas, contexto).toEqual(ultimo('sondeo', m, claves, 0).casillas);
      } else if (claves.length === 0) {
        // Tabla vacía: el motor pide al menos una clave; nada que encontrar.
        expect([evento.encadenamiento, evento.sondeo], contexto).toEqual([false, -1]);
      } else {
        const enc = ultimo('encadenamiento', m, claves, evento.clave).encontrada !== null;
        const son = ultimo('sondeo', m, claves, evento.clave).encontrada ?? -1;
        expect(evento.encadenamiento, `${contexto}: buscar(${String(evento.clave)})`).toBe(enc);
        expect(evento.sondeo, `${contexto}: buscar(${String(evento.clave)})`).toBe(son);
      }
    }
  });

  it('el caso 1 es el «Ejemplo de clase» del motor, con una clave que está y otra que no', () => {
    const lista = eventos('1');
    expect(tamano('1', lista)).toBe(EJEMPLO_HASH.m);
    expect(lista.flatMap((e) => (e.tipo === 'insertar' ? [e.clave] : []))).toEqual([
      ...EJEMPLO_HASH.claves,
    ]);
    const busquedas = lista.flatMap((e) => (e.tipo === 'buscar' ? [e] : []));
    expect(busquedas.some((b) => b.clave === EJEMPLO_HASH.buscada && b.encadenamiento)).toBe(true);
    expect(busquedas.some((b) => !b.encadenamiento && b.sondeo === -1)).toBe(true);
  });

  it('los casos de borde cubren la tabla vacía, el sondeo lleno, el tope y una cadena larga', () => {
    const caso2 = eventos('2');
    expect(caso2[0]?.tipo).toBe('buscar');
    expect(caso2.some((e) => e.tipo === 'insertar' && !e.enLasDos)).toBe(true);
    expect(caso2.filter((e) => e.tipo === 'insertar').length).toBe(TOPES_HASH.maxCantidad);
    expect(leer('casos/2.salida.txt')).toContain(
      `Ya hay ${String(TOPES_HASH.maxCantidad)} claves: es el tope.`,
    );
    const claves2 = caso2.flatMap((e) => (e.tipo === 'insertar' ? [e.clave] : []));
    expect(claves2).toContain(TOPES_HASH.min);
    expect(claves2).toContain(TOPES_HASH.max);
    expect(new Set(claves2).size).toBeLessThan(claves2.length);
    // Caso 4: una sola cadena con todas las claves, en la tabla más grande.
    const caso4 = eventos('4');
    expect(tamano('4', caso4)).toBe(Math.max(...TAMANOS_TABLA));
    const tablas4 = caso4.find((e) => e.tipo === 'mostrar');
    expect(tablas4?.tipo === 'mostrar' && tablas4.listas[0]?.length).toBe(TOPES_HASH.maxCantidad);
    // Caso 3: entradas inválidas y la entrada que se acaba.
    expect(leer('casos/3.salida.txt').trimEnd().endsWith('No hay mas datos.')).toBe(true);
  });

  it('los topes del main son los del simulador', () => {
    expect(constante('MAX_CLAVES')).toBe(TOPES_HASH.maxCantidad);
    expect(constante('MAX_CLAVE')).toBe(TOPES_HASH.max);
    expect(TOPES_HASH.min).toBe(0);
    const main = leer('main.cpp');
    expect(main).toContain('leerEnRango("Clave", 0, MAX_CLAVE, x)');
    expect(main).toContain(TAMANOS_TABLA.map((t) => `m == ${String(t)}`).join(' || '));
  });

  it('insertar engancha el nodo antes de mover la cabeza', () => {
    const codigo = leer('TablaHash.cpp');
    const engancha = codigo.indexOf('nuevo->setSig(*(tabla + pos));');
    const mueve = codigo.indexOf('*(tabla + pos) = nuevo;');
    expect(engancha).toBeGreaterThan(0);
    expect(mueve).toBeGreaterThan(engancha);
  });

  it('Nodo es el mismo de la 1.5', () => {
    const original = 'estructura-de-datos/1-5-colas/cola-dinamica';
    for (const archivo of ['Nodo.h', 'Nodo.cpp']) {
      const de15 = readFileSync(join(carpetaEjercicio(original), archivo), 'utf8');
      expect(leer(archivo), archivo).toBe(de15.replace(/\r\n?/g, '\n'));
    }
  });

  it('ningún archivo usa contenedores de la STL ni nombra vector', () => {
    for (const archivo of leerMeta(RUTA).archivos) {
      const texto = leer(archivo);
      expect(/\bvector\b/i.test(texto), archivo).toBe(false);
      expect(
        /#include\s*<(list|queue|deque|stack|map|set|unordered_map|unordered_set|algorithm)>/.test(
          texto,
        ),
        archivo,
      ).toBe(false);
      expect(/\bstd::hash\b/.test(texto), archivo).toBe(false);
    }
  });
});
