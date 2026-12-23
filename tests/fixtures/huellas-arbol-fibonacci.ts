// Huella del árbol de llamadas de Fibonacci (1.2), n por n: el árbol, cada paso
// con su mensaje y su descripción, el rótulo de las repetidas y los dos dibujos.
// La compara tests/arbol-llamadas.test.ts con huellas-arbol-fibonacci.json,
// generada antes de que el motor compartiera su recorrido con otros árboles.
import { createHash } from 'node:crypto';
import {
  arbolDeFibonacci,
  descripcionDelArbol,
  dibujoDelArbol,
  estadoDelArbol,
  textoVez,
} from '../../src/engines/arbol-llamadas.ts';

export function huellasFibonacci(): Record<string, string> {
  const huellas: Record<string, string> = {};
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const arbol = arbolDeFibonacci(n);
    const pasos = Array.from({ length: arbol.eventos.length + 1 }, (_, paso) => {
      const estado = estadoDelArbol(arbol, paso);
      return { estado, descripcion: descripcionDelArbol(arbol, estado) };
    });
    const todo = {
      arbol,
      pasos,
      veces: arbol.llamadas.map((l) => textoVez(l) ?? null),
      vertical: dibujoDelArbol(arbol, 'vertical'),
      lateral: dibujoDelArbol(arbol, 'lateral'),
    };
    huellas[`fib(${String(n)})`] = createHash('sha256').update(JSON.stringify(todo)).digest('hex');
  }
  return huellas;
}
