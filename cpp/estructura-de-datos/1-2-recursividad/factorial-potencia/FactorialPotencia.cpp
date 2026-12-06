#include "FactorialPotencia.h"

int factorial(int n) {
    // Caso base: aqui la recursion deja de bajar.
    if (n <= 1) {
        return 1;
    }
    // Caso recursivo: n! = n * (n - 1)!, el mismo problema con un numero menor.
    return n * factorial(n - 1);
}

int potencia(int base, int exponente) {
    // Caso base: con exponente 0 la recursion deja de bajar.
    if (exponente == 0) {
        return 1;
    }
    // Caso recursivo: base elevada a exponente = base * base elevada a (exponente - 1).
    return base * potencia(base, exponente - 1);
}
