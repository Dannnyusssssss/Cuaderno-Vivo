#ifndef RECURRENCIAS_H
#define RECURRENCIAS_H

// Cada t...(n) aplica tal cual la recurrencia de un algoritmo, llamandose a si misma.
// Cada cerrada...(n) calcula lo mismo con su forma cerrada, sin recursion.

// Busqueda binaria, comparaciones en el peor caso: T(1) = 1, T(n) = T(n / 2) + 1.
// Precondicion: n es una potencia de 2.
int tBinaria(int n);
int cerradaBinaria(int n);
// Ordenacion por mezcla: T(1) = 0, T(n) = 2 T(n / 2) + n. Precondicion: n es una potencia de 2.
int tMezcla(int n);
int cerradaMezcla(int n);
// Torres de Hanoi, movimientos: T(1) = 1, T(n) = 2 T(n - 1) + 1. Precondicion: n >= 1.
int tHanoi(int n);
int cerradaHanoi(int n);
// factorial(n), llamadas: T(1) = 1, T(n) = T(n - 1) + 1. Precondicion: n >= 1.
int tFactorial(int n);
int cerradaFactorial(int n);
// fib(n) recursivo, llamadas: T(0) = T(1) = 1, T(n) = T(n - 1) + T(n - 2) + 1. Precondicion: n >= 0.
int tFibonacci(int n);
int cerradaFibonacci(int n);

// Las usan las formas cerradas: log2(n) redondeado hacia abajo (n >= 1) y 2 elevado a k (k >= 0).
int log2Entero(int n);
int potenciaDeDos(int k);

#endif
