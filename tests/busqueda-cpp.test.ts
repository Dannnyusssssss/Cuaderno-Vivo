// El C++ de la búsqueda (2.3) y el motor del simulador (engines/busqueda.ts)
// no divergen: en cada caso, la posición que el programa muestra para la lista
// y el valor de «Lista:» y «Buscar:» —la salida que check:cpp le exige— es la
// celda que el motor marca como encontrada (o -1), y la iterativa y la
// recursiva devuelven lo mismo. El caso 1 usa los «Ejemplo de clase» del
// motor, y los topes del main son los del simulador (así se prueban las mismas
// listas en los dos).
//
// Alcance: el programa solo imprime el resultado, así que aquí se compara la
// posición, no los pasos (esos los fijan los tests del motor contra el HTML).
// La prueba diferencial con miles de listas se hizo aparte al escribir el
// ejercicio; aquí quedan atados los casos que se publican.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  EJEMPLOS_BUSQUEDA,
  pasosBusqueda,
  TOPES_BUSQUEDA,
  type AlgoritmoBusqueda,
} from '../src/engines/busqueda.ts';
import { carpetaEjercicio, leerMeta } from '../src/lib/ejercicios-cpp.ts';

const RUTA = 'estructura-de-datos/2-3-busqueda/busqueda';

const leer = (archivo: string) =>
  readFileSync(join(carpetaEjercicio(RUTA), archivo), 'utf8').replace(/\r\n?/g, '\n');

/** La posición donde el motor encuentra x, o -1. */
function posicionDelMotor(algoritmo: AlgoritmoBusqueda, valores: readonly number[], x: number) {
  const ultimo = pasosBusqueda(algoritmo, valores, x).at(-1);
  if (ultimo === undefined) throw new Error(`${algoritmo}: el motor no dio pasos`);
  return ultimo.estados.indexOf('encontrado');
}

interface Corrida {
  readonly algoritmo: AlgoritmoBusqueda;
  readonly valores: readonly number[];
  readonly x: number;
  /** Lo que devolvió cada método: secuencial, o iterativa y recursiva. */
  readonly resultados: readonly number[];
}

const numeros = (texto: string): number[] => texto.trim().split(' ').map(Number);

/**
 * Las corridas de la salida esperada de un caso: «Busqueda: x», y si llegó a
 * buscar, «Lista:», «Buscar:» y una línea por método. Una «Busqueda» sin
 * «Lista» solo se admite al final (la entrada se acabó).
 */
function corridas(caso: string): Corrida[] {
  const bloques = leer(`casos/${caso}.salida.txt`).split('Busqueda: ').slice(1);
  const resultado: Corrida[] = [];
  bloques.forEach((bloque, n) => {
    const algoritmo = /^(secuencial|binaria)\n/.exec(bloque)?.[1] as AlgoritmoBusqueda | undefined;
    if (algoritmo === undefined) throw new Error(`caso ${caso}, bloque ${String(n + 1)}`);
    const lista = /Lista: {2}(-?\d+(?: -?\d+)*)\n/.exec(bloque)?.[1];
    const x = /\nBuscar: (-?\d+)\n/.exec(bloque)?.[1];
    if (lista === undefined || x === undefined) {
      if (n !== bloques.length - 1) throw new Error(`caso ${caso}: búsqueda sin lista`);
      return;
    }
    const nombres = algoritmo === 'secuencial' ? ['Secuencial'] : ['Iterativa', 'Recursiva'];
    const resultados = nombres.map((nombre) => {
      const r = new RegExp(`\\n${nombre}: +(-?\\d+)( \\(no esta\\))?\\n`).exec(bloque);
      if (r === null) throw new Error(`caso ${caso}: falta «${nombre}»`);
      // «-1 (no esta)» y solo él lleva la aclaración.
      expect(r[2] !== undefined, `caso ${caso}, ${nombre}`).toBe(r[1] === '-1');
      return Number(r[1]);
    });
    resultado.push({ algoritmo, valores: numeros(lista), x: Number(x), resultados });
  });
  return resultado;
}

/** El valor de `const int NOMBRE = n;` en main.cpp. */
function constante(nombre: string): number {
  const m = new RegExp(`const int ${nombre} = (-?\\d+);`).exec(leer('main.cpp'));
  if (m === null) throw new Error(`falta ${nombre} en main.cpp`);
  return Number(m[1]);
}

const CASOS = leerMeta(RUTA).casos.map((c) => c.id);

describe('Busqueda (C++) frente al motor', () => {
  it('hay al menos 2 casos, uno de borde', () => {
    const casos = leerMeta(RUTA).casos;
    expect(casos.length).toBeGreaterThanOrEqual(2);
    expect(casos.some((c) => c.borde === true)).toBe(true);
  });

  it.each(CASOS)('caso %s: cada resultado es la posición que da el motor', (caso) => {
    const lista = corridas(caso);
    expect(lista.length).toBeGreaterThan(0);
    for (const { algoritmo, valores, x, resultados } of lista) {
      const contexto = `caso ${caso}, ${algoritmo} de ${String(x)} en ${valores.join(' ')}`;
      const esperado = posicionDelMotor(algoritmo, valores, x);
      for (const r of resultados) expect(r, contexto).toBe(esperado);
      if (algoritmo === 'secuencial') {
        expect(resultados[0], contexto).toBe(valores.indexOf(x));
      } else {
        // La binaria solo corre con la lista ordenada (el main la vuelve a pedir).
        expect(valores, contexto).toEqual([...valores].sort((p, q) => p - q));
      }
    }
  });

  it('el caso 1 recorre las dos búsquedas con su «Ejemplo de clase» y con un valor que no está', () => {
    const lista = corridas('1');
    for (const algoritmo of ['secuencial', 'binaria'] as const) {
      const { valores, buscado } = EJEMPLOS_BUSQUEDA[algoritmo];
      const suyas = lista.filter((c) => c.algoritmo === algoritmo);
      expect(suyas.some((c) => c.x === buscado && c.valores.join() === valores.join())).toBe(true);
      expect(suyas.some((c) => c.resultados.every((r) => r === -1))).toBe(true);
    }
  });

  it('los casos de borde cubren un elemento, el tope, los extremos y repetidos', () => {
    const borde = corridas('2');
    for (const algoritmo of ['secuencial', 'binaria'] as const) {
      expect(borde.some((c) => c.algoritmo === algoritmo && c.valores.length === 1)).toBe(true);
    }
    expect(borde.some((c) => c.valores.length === TOPES_BUSQUEDA.maxCantidad)).toBe(true);
    expect(borde.some((c) => c.x === TOPES_BUSQUEDA.min && c.resultados[0] === 0)).toBe(true);
    expect(
      borde.some((c) => c.x === TOPES_BUSQUEDA.max && c.resultados[0] === c.valores.length - 1),
    ).toBe(true);
    // Con repetidos, la secuencial da la primera y la binaria la de med.
    const repetidos = borde.filter((c) => c.valores.filter((v) => v === c.x).length > 1);
    expect(repetidos.map((c) => c.algoritmo).sort()).toEqual(['binaria', 'secuencial']);
    const binaria = repetidos.find((c) => c.algoritmo === 'binaria');
    expect(binaria?.resultados[0]).not.toBe(binaria?.valores.indexOf(binaria.x));
    // Caso 3: la lista sin ordenar se vuelve a pedir y la entrada se acaba.
    const salida3 = leer('casos/3.salida.txt');
    expect(salida3).toContain('La lista no esta ordenada');
    expect(corridas('3').map((c) => c.algoritmo)).toEqual(['binaria']);
    expect(salida3.trimEnd().endsWith('No hay mas datos.')).toBe(true);
  });

  it('los topes del main son los del simulador', () => {
    expect(constante('MAX_ELEMENTOS')).toBe(TOPES_BUSQUEDA.maxCantidad);
    expect(constante('MIN_VALOR')).toBe(TOPES_BUSQUEDA.min);
    expect(constante('MAX_VALOR')).toBe(TOPES_BUSQUEDA.max);
    expect(TOPES_BUSQUEDA.minCantidad).toBe(1);
    const main = leer('main.cpp');
    expect(main).toContain('leerEnRango("Cantidad de elementos", 0, 1, MAX_ELEMENTOS, n)');
    expect(main).toContain('leerEnRango("Elemento", i + 1, MIN_VALOR, MAX_VALOR, *(a + i))');
    expect(main).toContain('leerEnRango("Valor a buscar", 0, MIN_VALOR, MAX_VALOR, x)');
  });

  it('el main llama a los tres métodos y la binaria pide la lista ordenada', () => {
    const main = leer('main.cpp');
    for (const llamada of [
      'b.secuencial(a, n, x)',
      'b.binaria(a, n, x)',
      'b.binariaRec(a, 0, n - 1, x)',
      'estaOrdenado(a, n)',
    ]) {
      expect(main).toContain(llamada);
    }
  });

  it('ningún archivo usa contenedores de la STL, búsquedas de la biblioteca ni nombra vector', () => {
    for (const archivo of leerMeta(RUTA).archivos) {
      const texto = leer(archivo);
      expect(/\bvector\b/i.test(texto), archivo).toBe(false);
      expect(/#include\s*<(list|queue|deque|stack|map|set|algorithm)>/.test(texto), archivo).toBe(
        false,
      );
      expect(/\b(binary_search|lower_bound|std::find)\b/.test(texto), archivo).toBe(false);
    }
  });
});
