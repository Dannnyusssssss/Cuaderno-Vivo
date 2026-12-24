#ifndef ORDENMEZCLA_H
#define ORDENMEZCLA_H

// Ordena los n valores de a de menor a mayor por mezcla (mergesort). Devuelve cuantos
// elementos pasaron por la mezcla en total: n por log2(n) si n es potencia de 2. Precondicion: n >= 1.
int ordenarPorMezcla(int* a, int n);

// Ordena el tramo de a que va de inicio a fin, los dos incluidos: divide, ordena cada mitad y mezcla.
void ordenarTramo(int* a, int* aux, int inicio, int fin, int& mezclados);

// Une en orden dos tramos vecinos ya ordenados de a: el que termina en medio y el que termina en fin.
// Usa aux, un arreglo del mismo largo que a, y copia el resultado de vuelta en a.
void mezclar(int* a, int* aux, int inicio, int medio, int fin, int& mezclados);

#endif
