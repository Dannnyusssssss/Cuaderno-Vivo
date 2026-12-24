#ifndef ACTIVIDADES_H
#define ACTIVIDADES_H

// Elegir la mayor cantidad de actividades que caben en una sala, una a la vez. La actividad i
// ocupa la sala desde inicio[i] hasta fin[i]; otra puede empezar justo cuando esa termina.
// Precondicion: n >= 1 y 0 <= inicio[i] < fin[i].

// Deja en orden las posiciones 0 a n - 1, de la actividad que termina primero a la ultima.
void ordenarPorFin(int* fin, int* orden, int n);

// Deja elegida[i] en true o false y devuelve cuantas eligio: la mayor cantidad posible.
int seleccionar(int* inicio, int* fin, int n, bool* elegida);

#endif
