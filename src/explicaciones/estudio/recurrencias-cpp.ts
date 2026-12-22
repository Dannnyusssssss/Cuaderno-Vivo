// Estudio de Recurrencias.cpp (ejercicio recurrencias, Unidad 3.2): para cada
// algoritmo, su recurrencia escrita tal cual (t…) y su forma cerrada sin
// recursión (cerrada…). La teoría de 3.2.6 enlaza cada par. Cada línea guarda
// su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_RECURRENCIAS_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/3-2-analisis/recurrencias',
  archivo: 'Recurrencias.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "Recurrencias.h"' }],
      tipo: 'directiva',
      corta: 'Trae las declaraciones. Las funciones solo calculan y devuelven: no muestran nada.',
    },
    {
      lineas: [
        { n: 3, texto: 'int tBinaria(int n) {' },
        { n: 9, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'La recurrencia de la binaria, escrita tal cual: T(1) = 1 y T(n) = T(n/2) + 1. Devuelve las comparaciones en el peor caso.',
      mas: {
        porque:
          'No busca nada: solo aplica la recurrencia. Así se puede comparar su resultado con la forma cerrada que propone la teoría.',
      },
    },
    {
      lineas: [
        { n: 4, texto: '    if (n == 1) {' },
        { n: 5, texto: '        return 1;' },
        { n: 6, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El caso base, T(1) = 1: con un solo elemento queda una comparación.',
    },
    {
      lineas: [{ n: 8, texto: '    return tBinaria(n / 2) + 1;' }],
      tipo: 'sentencia',
      corta:
        'T(n) = T(n/2) + 1: una comparación con el del medio y, después, lo que cueste la mitad que queda.',
    },
    {
      lineas: [
        { n: 11, texto: 'int cerradaBinaria(int n) {' },
        { n: 12, texto: '    return log2Entero(n) + 1;' },
        { n: 13, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'La forma cerrada: log₂ n + 1, sin recursión. Con `n = 16`, 5, como `tBinaria(16)`.',
    },
    {
      lineas: [
        { n: 15, texto: 'int tMezcla(int n) {' },
        { n: 21, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'La recurrencia de la mezcla: T(1) = 0 y T(n) = 2 T(n/2) + n. Dos mitades y `n` pasos para juntarlas.',
    },
    {
      lineas: [
        { n: 16, texto: '    if (n == 1) {' },
        { n: 17, texto: '        return 0;' },
        { n: 18, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'T(1) = 0: una lista de un elemento ya está ordenada y no se mezcla nada.',
    },
    {
      lineas: [{ n: 20, texto: '    return 2 * tMezcla(n / 2) + n;' }],
      tipo: 'sentencia',
      corta:
        'Las dos mitades cuestan lo mismo, por eso el `2 *`. El `+ n` es el trabajo del nivel: mezclar las dos mitades.',
      mas: {
        error:
          'Con `+ 1` en vez de `+ n` la recurrencia sería la de recorrer un árbol, 2n − 1, y ya no coincide con n log₂ n.',
      },
    },
    {
      lineas: [
        { n: 23, texto: 'int cerradaMezcla(int n) {' },
        { n: 24, texto: '    return n * log2Entero(n);' },
        { n: 25, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'La forma cerrada: n log₂ n. Son log₂ n niveles que cuestan `n` cada uno. Con `n = 8`, 24.',
    },
    {
      lineas: [
        { n: 27, texto: 'int tHanoi(int n) {' },
        { n: 33, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'Los movimientos de Hanói (1.2): T(1) = 1 y T(n) = 2 T(n − 1) + 1.',
    },
    {
      lineas: [
        { n: 28, texto: '    if (n == 1) {' },
        { n: 29, texto: '        return 1;' },
        { n: 30, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Un disco: un movimiento.',
    },
    {
      lineas: [{ n: 32, texto: '    return 2 * tHanoi(n - 1) + 1;' }],
      tipo: 'sentencia',
      corta:
        'Llevar `n - 1` discos al auxiliar, mover el grande y volver a llevar los `n - 1`: dos veces T(n − 1), más uno.',
    },
    {
      lineas: [
        { n: 35, texto: 'int cerradaHanoi(int n) {' },
        { n: 36, texto: '    return potenciaDeDos(n) - 1;' },
        { n: 37, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'La forma cerrada: 2ⁿ − 1. Con 3 discos, 7; con 20, 1 048 575.',
    },
    {
      lineas: [
        { n: 39, texto: 'int tFactorial(int n) {' },
        { n: 45, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Las llamadas de `factorial(n)`: T(1) = 1 y T(n) = T(n − 1) + 1. Cada llamada hace una sola llamada más.',
    },
    {
      lineas: [
        { n: 40, texto: '    if (n == 1) {' },
        { n: 41, texto: '        return 1;' },
        { n: 42, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El caso base: `factorial(1)` es una llamada y no llama a nadie.',
    },
    {
      lineas: [{ n: 44, texto: '    return tFactorial(n - 1) + 1;' }],
      tipo: 'sentencia',
      corta: 'Esta llamada, más las de `factorial(n - 1)`.',
    },
    {
      lineas: [
        { n: 47, texto: 'int cerradaFactorial(int n) {' },
        { n: 48, texto: '    return n;' },
        { n: 49, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'La forma cerrada: `n` llamadas. Es Θ(n).',
    },
    {
      lineas: [
        { n: 51, texto: 'int tFibonacci(int n) {' },
        { n: 57, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Las llamadas de `fib(n)` recursivo (1.2): T(0) = T(1) = 1 y T(n) = T(n − 1) + T(n − 2) + 1.',
      mas: {
        porque:
          'Tarda tanto como el `fib` recursivo, porque hace las mismas llamadas. Por eso `main.cpp` no deja pasar de `n = 30`: ya son 2 692 537.',
      },
    },
    {
      lineas: [
        { n: 52, texto: '    if (n <= 1) {' },
        { n: 53, texto: '        return 1;' },
        { n: 54, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: '`fib(0)` y `fib(1)` son una llamada cada una, sin hijas.',
    },
    {
      lineas: [{ n: 56, texto: '    return tFibonacci(n - 1) + tFibonacci(n - 2) + 1;' }],
      tipo: 'sentencia',
      corta:
        'Esta llamada, más las de sus dos hijas. Las dos ramas no tienen el mismo tamaño: por eso no hay tabla por niveles ni teorema maestro.',
    },
    {
      lineas: [
        { n: 59, texto: 'int cerradaFibonacci(int n) {' },
        { n: 69, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'La forma cerrada: 2 · fib(n + 1) − 1 llamadas, con fib(n + 1) calculado con un ciclo, sin recursión.',
    },
    {
      lineas: [
        { n: 61, texto: '    int anterior = 0;' },
        { n: 62, texto: '    int actual = 1;' },
      ],
      tipo: 'sentencia',
      corta: 'Los dos últimos números de Fibonacci: fib(0) = 0 y fib(1) = 1.',
    },
    {
      lineas: [
        { n: 63, texto: '    for (int k = 1; k <= n; k++) {' },
        { n: 67, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: '`n` vueltas: al terminar, `actual` vale fib(n + 1). Es Θ(n), no exponencial.',
    },
    {
      lineas: [{ n: 64, texto: '        int siguiente = anterior + actual;' }],
      tipo: 'sentencia',
      corta: 'El siguiente número es la suma de los dos últimos.',
    },
    {
      lineas: [
        { n: 65, texto: '        anterior = actual;' },
        { n: 66, texto: '        actual = siguiente;' },
      ],
      tipo: 'sentencia',
      corta: 'Se corren un lugar: el actual pasa a ser el anterior, y el siguiente, el actual.',
      mas: {
        error:
          'En el otro orden, `actual = siguiente;` primero, se pierde el valor que tenía que pasar a `anterior`.',
      },
    },
    {
      lineas: [{ n: 68, texto: '    return 2 * actual - 1;' }],
      tipo: 'sentencia',
      corta: 'Con `n = 5`: fib(6) = 8, y 2 · 8 − 1 = 15 llamadas, como `tFibonacci(5)`.',
    },
    {
      lineas: [
        { n: 71, texto: 'int log2Entero(int n) {' },
        { n: 72, texto: '    int veces = 0;' },
        { n: 77, texto: '    return veces;' },
        { n: 78, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'Cuántas veces se puede dividir `n` entre 2 antes de llegar a 1: ⌊log₂ n⌋. Con 16, 4.',
    },
    {
      lineas: [
        { n: 73, texto: '    while (n > 1) {' },
        { n: 74, texto: '        n = n / 2;' },
        { n: 75, texto: '        veces++;' },
        { n: 76, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'El mismo ciclo que `mitades` en `Conteo.cpp`. Cambia `n`, pero es una copia: el `n` de quien llama no se toca.',
    },
    {
      lineas: [
        { n: 80, texto: 'int potenciaDeDos(int k) {' },
        { n: 81, texto: '    int p = 1;' },
        { n: 85, texto: '    return p;' },
        { n: 86, texto: '}' },
      ],
      tipo: 'funcion',
      corta: '2ᵏ multiplicando por 2, `k` veces. Con `k = 3`, 8.',
    },
    {
      lineas: [
        { n: 82, texto: '    for (int i = 0; i < k; i++) {' },
        { n: 83, texto: '        p = p * 2;' },
        { n: 84, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: '`k` vueltas, cada una duplica `p`.',
    },
  ],
};
