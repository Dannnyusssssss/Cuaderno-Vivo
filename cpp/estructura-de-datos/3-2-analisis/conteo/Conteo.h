#ifndef CONTEO_H
#define CONTEO_H

// Cada funcion cuenta en ops cuantas veces corre el cuerpo de su ciclo y devuelve
// esa cuenta. Precondicion: n >= 1 (los topes de cada una estan en main.cpp).

// Un ciclo de 0 a n - 1: el cuerpo corre n veces.
int lineal(int n);
// Dos ciclos anidados de 0 a n - 1: n * n veces.
int cuadratica(int n);
// k empieza en n y se parte a la mitad mientras sea mayor que 1: log2(n) veces, hacia abajo.
int mitades(int n);
// Por cada i de 0 a n - 1, el ciclo de mitades: n * log2(n) veces, hacia abajo.
int nLogN(int n);
// Tres ciclos anidados de 0 a n - 1: n * n * n veces.
int cubica(int n);

#endif
