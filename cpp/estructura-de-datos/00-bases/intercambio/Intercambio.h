#ifndef INTERCAMBIO_H
#define INTERCAMBIO_H

// Recibe copias de los dos enteros: intercambia las copias y afuera no cambia nada.
void intercambiarValor(int a, int b);
// Recibe los dos enteros por referencia (otros nombres para los mismos): afuera cambian de verdad.
void intercambiarReferencia(int& a, int& b);
// Recibe las direcciones de los dos enteros y cambia lo que hay en ellas: afuera cambian de verdad.
void intercambiarPuntero(int* a, int* b);

#endif
