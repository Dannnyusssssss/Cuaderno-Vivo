#ifndef FACTORIAL_H
#define FACTORIAL_H

#include "PilaEstatica.h"

// Mayor n que se calcula: la pila tiene MAX_PILA (5) lugares y se apilan n, n - 1, ..., 2
// (el 1 no hace falta apilarlo), asi que n llega hasta 6.
const int MAX_N = MAX_PILA + 1;

// Calcula n! llamandose a si misma: cada llamada apila su marco en la pila de llamadas.
// Devuelve -1 si n no va de 0 a MAX_N.
int factorialRecursivo(int n);
// Calcula n! con una PilaEstatica explicita: apila n, n - 1, ..., 2 y, al desapilar,
// multiplica. Devuelve -1 si n no va de 0 a MAX_N.
int factorialConPila(int n);

#endif
