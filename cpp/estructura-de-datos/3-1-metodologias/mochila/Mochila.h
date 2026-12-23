#ifndef MOCHILA_H
#define MOCHILA_H

// Mochila 0/1: elegir objetos, cada uno una sola vez, con el mayor valor total sin pasar
// de la capacidad. El objeto i (de 1 a n) tiene su peso y su valor en la posicion i - 1.
// Precondicion: pesos >= 1, valores >= 0, n >= 0 y capacidad >= 0.

// Una tabla de filas por columnas en el heap (sin iniciar). Se libera con liberarTabla.
int** crearTabla(int filas, int columnas);

// Deja en t, fila i y columna w, el mayor valor con los primeros i objetos y capacidad w.
// t tiene n + 1 filas y capacidad + 1 columnas.
void llenarTabla(int** t, int* peso, int* valor, int n, int capacidad);

// Lee en la tabla llena que objetos se llevan: deja elegido en true o false. Devuelve lo que pesan.
int elegirObjetos(int** t, int* peso, int n, int capacidad, bool* elegido);

// Libera cada fila y despues el arreglo de filas.
void liberarTabla(int** t, int filas);

#endif
