#ifndef FIBONACCI_H
#define FIBONACCI_H

// Devuelve el numero de Fibonacci n con recursion multiple; suma 1 a llamadas en cada llamada.
int fib(int n, int& llamadas);
// Devuelve el mismo numero con un ciclo; suma 1 a vueltas en cada vuelta del ciclo.
int fibIterativo(int n, int& vueltas);

#endif
