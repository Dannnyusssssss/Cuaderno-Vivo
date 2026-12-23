// Motor del árbol de llamadas de Fibonacci (DESIGN.md §5): llamadas, repetidas
// (también los casos base), pasos, estados, geometría y topes ante entradas hostiles.

import { describe, expect, it } from 'vitest';
import {
  ErrorArbol,
  MEDIDAS_ARBOL,
  TOPES_ARBOL,
  arbolDeFibonacci,
  dibujoDelArbol,
  estadoDelArbol,
  textoVez,
} from '../src/engines/arbol-llamadas.ts';
import { huellasFibonacci } from './fixtures/huellas-arbol-fibonacci.ts';
import lineaBase from './fixtures/huellas-arbol-fibonacci.json';

const fib = (n: number): number => (n <= 1 ? n : fib(n - 1) + fib(n - 2));
/** Llamadas de fib(n) recursivo: L(n) = 1 + L(n − 1) + L(n − 2), con L(0) = L(1) = 1. */
const llamadas = (n: number): number => (n <= 1 ? 1 : 1 + llamadas(n - 1) + llamadas(n - 2));

describe('arbolDeFibonacci', () => {
  it.each([1, 2, 3, 4, 5, 6])('fib(%i): valor, llamadas y dos pasos por llamada', (n) => {
    const a = arbolDeFibonacci(n);
    expect(a.llamadas[0]?.valor).toBe(fib(n));
    expect(a.llamadas).toHaveLength(llamadas(n));
    expect(a.eventos).toHaveLength(2 * llamadas(n));
    // Cada llamada entra antes que sus hijos y vuelve después de ellos.
    const pos = (tipo: 'llamar' | 'volver', id: number) =>
      a.eventos.findIndex((e) => e.tipo === tipo && e.id === id);
    for (const l of a.llamadas) {
      for (const h of l.hijos) {
        expect(pos('llamar', l.id)).toBeLessThan(pos('llamar', h));
        expect(pos('volver', h)).toBeLessThan(pos('volver', l.id));
      }
    }
  });

  it('fib(6): 25 llamadas, 18 repetidas contando los casos base (decisión del usuario)', () => {
    const a = arbolDeFibonacci(6);
    expect(a.llamadas).toHaveLength(25);
    expect(a.llamadas.filter((l) => l.vecesAntes > 0)).toHaveLength(18);
    expect(a.hojas).toBe(13);
    expect(a.profundidad).toBe(5);
  });

  it('la vez de una repetida se escribe; la primera no', () => {
    const a = arbolDeFibonacci(4);
    const veces = a.llamadas.filter((l) => l.n === 2).map((l) => textoVez(l));
    expect(veces).toEqual([undefined, '2.ª vez']);
  });

  it.each([0, 7, -1, 1.5, Number.NaN, Infinity, '5', null, undefined, {}, [5], 1e9])(
    'rechaza %p (lista blanca de enteros de 1 a 6)',
    (n) => {
      expect(() => arbolDeFibonacci(n)).toThrow(ErrorArbol);
    },
  );

  it('el tope de pasos cubre el árbol más grande', () => {
    expect(arbolDeFibonacci(TOPES_ARBOL.nMax).eventos.length).toBeLessThanOrEqual(
      TOPES_ARBOL.pasos,
    );
  });
});

describe('estadoDelArbol', () => {
  const a = arbolDeFibonacci(3);

  it('al empezar no hay ninguna llamada; al terminar todas volvieron', () => {
    const inicio = estadoDelArbol(a, 0);
    expect(inicio.estados.every((e) => e === 'pendiente')).toBe(true);
    expect(inicio.mensaje).toMatch(/Pulsa «Siguiente»/);
    const fin = estadoDelArbol(a, a.eventos.length);
    expect(fin.enPila).toEqual([]);
    expect(fin.estados[0]).toBe('vuelve');
    expect(fin.estados.slice(1).every((e) => e === 'hecha')).toBe(true);
    expect(fin.mensaje).toMatch(/vuelve con 2: es el resultado/);
  });

  it('a mitad: la del paso activa, las que esperan en la pila', () => {
    // fib(3) → fib(2) → fib(1): tres llamadas hechas.
    const e = estadoDelArbol(a, 3);
    expect(e.enPila.map((id) => a.llamadas[id]?.n)).toEqual([3, 2, 1]);
    expect(e.estados.slice(0, 3)).toEqual(['en-pila', 'en-pila', 'activa']);
    expect(e.mensaje).toMatch(/caso base/);
  });

  it('marca la repetida en el mensaje y la cuenta', () => {
    const paso = a.eventos.findIndex(
      (ev) => ev.tipo === 'llamar' && (a.llamadas[ev.id]?.vecesAntes ?? 0) > 0,
    );
    const e = estadoDelArbol(a, paso + 1);
    expect(e.repetidas).toBe(1);
    expect(e.mensaje).toMatch(/ya se había calculado/);
  });

  it.each([-5, 999, Number.NaN, 2.5])('recorta un paso fuera de rango (%p)', (p) => {
    const e = estadoDelArbol(a, p);
    expect(e.paso).toBeGreaterThanOrEqual(0);
    expect(e.paso).toBeLessThanOrEqual(a.eventos.length);
  });
});

describe('dibujoDelArbol', () => {
  it('fib(6) de arriba abajo mide 780 px y de lado 252 px (cabe a 320)', () => {
    const a = arbolDeFibonacci(6);
    expect(dibujoDelArbol(a, 'vertical').ancho).toBe(780);
    expect(dibujoDelArbol(a, 'lateral').ancho).toBe(252);
  });

  it('una rama por hijo, y ningún nodo se solapa con otro', () => {
    const a = arbolDeFibonacci(6);
    for (const o of ['vertical', 'lateral'] as const) {
      const d = dibujoDelArbol(a, o);
      expect(d.ramas).toHaveLength(a.llamadas.length - 1);
      const m = MEDIDAS_ARBOL[o];
      for (const x of d.nodos) {
        for (const y of d.nodos) {
          if (x.id >= y.id) continue;
          const separados = Math.abs(x.x - y.x) >= m.nodoAncho || Math.abs(x.y - y.y) >= m.nodoAlto;
          expect(separados, `${o}: ${String(x.id)} y ${String(y.id)}`).toBe(true);
        }
        expect(x.x + m.nodoAncho).toBeLessThanOrEqual(d.ancho);
        expect(x.y + m.nodoAlto).toBeLessThanOrEqual(d.alto);
      }
    }
  });
});

describe('regresión de la 1.2 publicada', () => {
  it('fib(1) a fib(6): árbol, pasos, mensajes y dibujos, idénticos a la línea base', () => {
    expect(huellasFibonacci()).toEqual(lineaBase);
  });
});
