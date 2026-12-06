#include "Fibonacci.h"

int fib(int n, int& llamadas) {
    llamadas++;
    // Casos base: fib(0) = 0 y fib(1) = 1.
    if (n <= 1) {
        return n;
    }
    // Dos llamadas por cada una: el mismo fib(k) se vuelve a calcular muchas veces.
    return fib(n - 1, llamadas) + fib(n - 2, llamadas);
}

int fibIterativo(int n, int& vueltas) {
    if (n <= 1) {
        return n;
    }
    // anterior y actual son fib(i - 2) y fib(i - 1): cada vuelta avanza un lugar.
    int anterior = 0;
    int actual = 1;
    for (int i = 2; i <= n; i++) {
        vueltas++;
        int siguiente = anterior + actual;
        anterior = actual;
        actual = siguiente;
    }
    return actual;
}
