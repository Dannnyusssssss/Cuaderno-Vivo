#include "Recurrencias.h"

int tBinaria(int n) {
    if (n == 1) {
        return 1;
    }
    // Una comparacion y la mitad que queda.
    return tBinaria(n / 2) + 1;
}

int cerradaBinaria(int n) {
    return log2Entero(n) + 1;
}

int tMezcla(int n) {
    if (n == 1) {
        return 0;
    }
    // Ordena las dos mitades y despues las mezcla.
    return 2 * tMezcla(n / 2) + n;
}

int cerradaMezcla(int n) {
    return n * log2Entero(n);
}

int tHanoi(int n) {
    if (n == 1) {
        return 1;
    }
    // Mover n - 1 discos, el grande, y otra vez n - 1 discos.
    return 2 * tHanoi(n - 1) + 1;
}

int cerradaHanoi(int n) {
    return potenciaDeDos(n) - 1;
}

int tFactorial(int n) {
    if (n == 1) {
        return 1;
    }
    // Esta llamada y las de factorial(n - 1).
    return tFactorial(n - 1) + 1;
}

int cerradaFactorial(int n) {
    return n;
}

int tFibonacci(int n) {
    if (n <= 1) {
        return 1;
    }
    // Esta llamada y las de sus dos hijas: tarda tanto como fib recursivo.
    return tFibonacci(n - 1) + tFibonacci(n - 2) + 1;
}

int cerradaFibonacci(int n) {
    // Las llamadas de fib(n), con fib(n + 1) calculado sin recursion.
    int anterior = 0;
    int actual = 1;
    for (int k = 1; k <= n; k++) {
        int siguiente = anterior + actual;
        anterior = actual;
        actual = siguiente;
    }
    return 2 * actual - 1;
}

int log2Entero(int n) {
    int veces = 0;
    while (n > 1) {
        n = n / 2;
        veces++;
    }
    return veces;
}

int potenciaDeDos(int k) {
    int p = 1;
    for (int i = 0; i < k; i++) {
        p = p * 2;
    }
    return p;
}
