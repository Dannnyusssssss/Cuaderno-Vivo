#include "Factorial.h"
#include "PilaEstatica.h"

int factorialRecursivo(int n) {
    if (n < 0 || n > MAX_N) {
        return -1;
    }
    // Caso base: 0! y 1! valen 1.
    if (n <= 1) {
        return 1;
    }
    // La llamada espera en la pila de llamadas hasta que vuelve factorialRecursivo(n - 1).
    return n * factorialRecursivo(n - 1);
}

int factorialConPila(int n) {
    if (n < 0 || n > MAX_N) {
        return -1;
    }
    PilaEstatica pila;
    // Bajada: se apila cada n, como cada llamada recursiva apila su marco.
    // Con n <= MAX_N siempre cabe: se apilan a lo sumo MAX_PILA numeros.
    while (n > 1) {
        pila.apilar(n);
        n--;
    }
    // Subida: se desapila y se multiplica, como cada marco al volver.
    int resultado = 1;
    int valor = 0;
    while (pila.desapilar(valor)) {
        resultado = resultado * valor;
    }
    return resultado;
}
