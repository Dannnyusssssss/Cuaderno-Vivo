#include <cstddef>
#include "Intercambio.h"

void intercambiarValor(int a, int b) {
    // a y b son variables nuevas de esta funcion, con una copia de los valores:
    // el intercambio se pierde al salir.
    int aux = a;
    a = b;
    b = aux;
}

void intercambiarReferencia(int& a, int& b) {
    // a y b son las mismas variables del que llama: se cambian las originales.
    int aux = a;
    a = b;
    b = aux;
}

void intercambiarPuntero(int* a, int* b) {
    // Sin direccion no hay nada que cambiar.
    if (a == NULL || b == NULL) {
        return;
    }
    // a y b son copias de las direcciones, pero apuntan a los mismos enteros del
    // que llama. *a es el entero que vive en la direccion a.
    int aux = *a;
    *a = *b;
    *b = aux;
}
