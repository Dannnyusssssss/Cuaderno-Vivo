// El C++ de la ordenación interna (2.1) y los motores del simulador
// (engines/ordenacion.ts y engines/cubetas.ts) no divergen: en cada caso, la
// lista que el programa muestra «Despues» —la salida que check:cpp le exige— es
// el arreglo final del motor con la misma lista de «Antes», y está ordenada. El
// caso 1 recorre los seis algoritmos con su «Ejemplo de clase». Los topes del
// main son los del simulador (así se prueban las mismas listas en los dos), y
// Nodo es el mismo de la 1.5 (Cola es nueva a propósito: la del HTML, con
// `int desencolar()`, distinta de ColaDinamica).
//
// Alcance: el programa solo imprime la lista antes y después, así que aquí se
// compara el resultado, no los pasos intermedios (esos los fijan los tests de
// los motores contra el HTML). Que «Antes» salga de la entrada del caso lo
// exige check:cpp al comparar la salida entera.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EJEMPLOS_CUBETAS,
  NUM_CUBETAS,
  pasosCubetas,
  TOPES_CUBETAS,
  type AlgoritmoCubetas,
} from '../src/engines/cubetas.ts';
import {
  EJEMPLOS_BARRAS,
  pasosBarras,
  TOPES_BARRAS,
  type AlgoritmoBarras,
} from '../src/engines/ordenacion.ts';
import { carpetaEjercicio, leerMeta } from '../src/lib/ejercicios-cpp.ts';

const RUTA = 'estructura-de-datos/2-1-ordenacion-interna/ordenamiento';

const leer = (archivo: string) =>
  readFileSync(join(carpetaEjercicio(RUTA), archivo), 'utf8').replace(/\r\n?/g, '\n');

/** Nombre que escribe el main («Algoritmo: Burbuja») → algoritmo del motor. */
const ALGORITMOS = {
  Intercambio: 'intercambio',
  Burbuja: 'burbuja',
  Quicksort: 'quicksort',
  Shellsort: 'shellsort',
  Distribucion: 'distribucion',
  Radix: 'radix',
} as const satisfies Record<string, AlgoritmoBarras | AlgoritmoCubetas>;
type Algoritmo = (typeof ALGORITMOS)[keyof typeof ALGORITMOS];

const esCubetas = (a: Algoritmo): a is AlgoritmoCubetas => a === 'distribucion' || a === 'radix';

/** El arreglo final del motor para esa lista. */
function finalDelMotor(algoritmo: Algoritmo, valores: readonly number[]): readonly number[] {
  const pasos = esCubetas(algoritmo)
    ? pasosCubetas(algoritmo, valores)
    : pasosBarras(algoritmo, valores);
  const ultimo = pasos.at(-1);
  if (ultimo === undefined) throw new Error(`${algoritmo}: el motor no dio pasos`);
  return ultimo.arreglo;
}

interface Corrida {
  readonly algoritmo: Algoritmo;
  readonly antes: readonly number[];
  readonly despues: readonly number[];
}

const numeros = (texto: string): number[] => texto.trim().split(' ').map(Number);

/**
 * Las corridas de la salida esperada de un caso: «Algoritmo: X», luego «Antes:»
 * (al final de la línea de los avisos) y en la línea siguiente «Despues:». Un
 * «Algoritmo» sin su «Antes» solo se admite al final (la entrada se acabó).
 */
function corridas(caso: string): Corrida[] {
  const lineas = leer(`casos/${caso}.salida.txt`).split('\n');
  const resultado: Corrida[] = [];
  let algoritmo: Algoritmo | null = null;
  lineas.forEach((linea, n) => {
    const nombre = /Algoritmo: (\w+)$/.exec(linea)?.[1];
    if (nombre !== undefined) {
      if (algoritmo !== null) throw new Error(`caso ${caso}, línea ${String(n + 1)}: sin «Antes»`);
      if (!(nombre in ALGORITMOS)) throw new Error(`caso ${caso}: algoritmo «${nombre}»`);
      algoritmo = ALGORITMOS[nombre as keyof typeof ALGORITMOS];
      return;
    }
    const antes = /Antes: {3}(-?\d+(?: -?\d+)*)$/.exec(linea)?.[1];
    if (antes === undefined) return;
    const despues = /^Despues: (-?\d+(?: -?\d+)*)$/.exec(lineas[n + 1] ?? '')?.[1];
    if (algoritmo === null || despues === undefined) {
      throw new Error(`caso ${caso}, línea ${String(n + 1)}: «Antes» suelto`);
    }
    resultado.push({ algoritmo, antes: numeros(antes), despues: numeros(despues) });
    algoritmo = null;
  });
  return resultado;
}

/** El valor de `const int NOMBRE = n;` en main.cpp. */
function constante(nombre: string): number {
  const m = new RegExp(`const int ${nombre} = (\\d+);`).exec(leer('main.cpp'));
  if (m === null) throw new Error(`falta ${nombre} en main.cpp`);
  return Number(m[1]);
}

const CASOS = leerMeta(RUTA).casos.map((c) => c.id);

describe('Ordenamiento (C++) frente a los motores', () => {
  it('hay al menos 2 casos, uno de borde', () => {
    const casos = leerMeta(RUTA).casos;
    expect(casos.length).toBeGreaterThanOrEqual(2);
    expect(casos.some((c) => c.borde === true)).toBe(true);
  });

  it.each(CASOS)(
    'caso %s: cada «Despues» es el arreglo final del motor y está ordenado',
    (caso) => {
      const lista = corridas(caso);
      expect(lista.length).toBeGreaterThan(0);
      for (const { algoritmo, antes, despues } of lista) {
        const contexto = `caso ${caso}, ${algoritmo} de ${antes.join(' ')}`;
        expect(despues, contexto).toEqual(finalDelMotor(algoritmo, antes));
        expect(despues, contexto).toEqual([...antes].sort((x, y) => x - y));
      }
    },
  );

  it('el caso 1 recorre los seis algoritmos con su «Ejemplo de clase»', () => {
    const ejemplos: Record<Algoritmo, readonly number[] | undefined> = {
      intercambio: EJEMPLOS_BARRAS.intercambio[0]?.valores,
      burbuja: EJEMPLOS_BARRAS.burbuja[0]?.valores,
      quicksort: EJEMPLOS_BARRAS.quicksort[0]?.valores,
      shellsort: EJEMPLOS_BARRAS.shellsort[0]?.valores,
      distribucion: EJEMPLOS_CUBETAS.distribucion[0]?.valores,
      radix: EJEMPLOS_CUBETAS.radix[0]?.valores,
    };
    const lista = corridas('1');
    expect(lista.map((c) => c.algoritmo)).toEqual(Object.values(ALGORITMOS));
    for (const { algoritmo, antes } of lista) {
      expect(antes, algoritmo).toEqual(ejemplos[algoritmo]);
    }
  });

  it('los casos de borde cubren un elemento, repetidos y radix sin pasadas', () => {
    const borde = corridas('2');
    expect(borde.some((c) => c.antes.length === 1)).toBe(true);
    expect(borde.some((c) => new Set(c.antes).size < c.antes.length)).toBe(true);
    expect(borde.some((c) => c.algoritmo === 'radix' && c.antes.every((v) => v === 0))).toBe(true);
    expect(
      borde.some(
        (c) => c.algoritmo === 'quicksort' && new Set(c.antes).size === 1 && c.antes.length > 1,
      ),
    ).toBe(true);
    expect(
      borde.some(
        (c) =>
          c.algoritmo === 'distribucion' &&
          c.antes.length === TOPES_CUBETAS.distribucion.maxCantidad,
      ),
    ).toBe(true);
    // Caso 3: quicksort y distribución terminan tras los reintentos; radix se
    // corta a mitad de la lista y no ordena nada.
    expect(corridas('3').map((c) => c.algoritmo)).toEqual(['quicksort', 'distribucion']);
    const salida3 = leer('casos/3.salida.txt');
    expect(salida3.trimEnd().endsWith('No hay mas datos.')).toBe(true);
    expect(salida3).toMatch(/Algoritmo: Radix\n(?![\s\S]*Antes:)/);
  });

  it('los topes del main son los del simulador', () => {
    expect(constante('MAX_ELEMENTOS')).toBe(TOPES_BARRAS.maxCantidad);
    expect(constante('MAX_ELEMENTOS')).toBe(TOPES_CUBETAS.radix.maxCantidad);
    expect(constante('MAX_VALOR')).toBe(TOPES_BARRAS.max);
    expect(constante('MAX_ELEMENTOS_DISTRIBUCION')).toBe(TOPES_CUBETAS.distribucion.maxCantidad);
    expect(constante('RANGO_DISTRIBUCION')).toBe(NUM_CUBETAS);
    expect(constante('RANGO_DISTRIBUCION') - 1).toBe(TOPES_CUBETAS.distribucion.max);
    expect(constante('MAX_VALOR_RADIX')).toBe(TOPES_CUBETAS.radix.max);
    // Mínimos: cantidad desde 1 y valores desde 0 en los seis.
    const main = leer('main.cpp');
    expect(main).toContain('leerEnRango("Cantidad de elementos", 0, 1, maxN, n)');
    expect(main).toContain('leerEnRango("Elemento", i + 1, 0, maxValor, *(a + i))');
    for (const topes of [TOPES_BARRAS, TOPES_CUBETAS.distribucion, TOPES_CUBETAS.radix]) {
      expect(topes.minCantidad).toBe(1);
      expect(topes.min).toBe(0);
    }
  });

  it('el main llama a los seis métodos', () => {
    const main = leer('main.cpp');
    for (const llamada of [
      'o.intercambio(a, n)',
      'o.burbuja(a, n)',
      'o.quicksort(a, 0, n - 1)',
      'o.shellsort(a, n)',
      'o.distribucion(a, n, RANGO_DISTRIBUCION)',
      'o.radix(a, n)',
    ]) {
      expect(main).toContain(llamada);
    }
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
      expect(/#include\s*<(list|queue|deque|stack|map|set|algorithm)>/.test(texto), archivo).toBe(
        false,
      );
      expect(/\bstd::sort\b|\bsort\s*\(/.test(texto), archivo).toBe(false);
    }
  });
});
