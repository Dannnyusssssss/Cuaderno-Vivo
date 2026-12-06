#include "ArregloRecursivo.h"

int sumar(const int* a, int n) {
    // Caso base: cero elementos suman 0.
    if (n == 0) {
        return 0;
    }
    // El ultimo mas la suma de los n - 1 primeros: el mismo problema, un elemento mas corto.
    return *(a + n - 1) + sumar(a, n - 1);           // return a[n - 1] + sumar(a, n - 1);
}

int maximo(const int* a, int n) {
    int ultimo = *(a + n - 1);                       // int ultimo = a[n - 1];
    // Caso base: con un solo elemento, ese es el mayor.
    if (n == 1) {
        return ultimo;
    }
    // El mayor de los n - 1 primeros, comparado con el ultimo.
    int mayorDelResto = maximo(a, n - 1);
    if (ultimo > mayorDelResto) {
        return ultimo;
    }
    return mayorDelResto;
}
