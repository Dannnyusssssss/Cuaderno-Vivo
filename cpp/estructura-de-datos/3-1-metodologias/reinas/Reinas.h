#ifndef REINAS_H
#define REINAS_H

// Poner n reinas en un tablero de n por n sin que ninguna ataque a otra. Va una reina por
// fila: en la posicion i del arreglo columna esta la columna de la reina de la fila i.

// Cuenta todas las soluciones con vuelta atras. Deja la primera en primera (n posiciones) y
// suma en llamadas las de colocar. Precondicion: n >= 1.
int contarSoluciones(int n, int* primera, int& llamadas);

// Prueba cada columna para la reina de esa fila y sigue con la fila siguiente.
void colocar(int* columna, int n, int fila, int* primera, int& soluciones, int& llamadas);

// Dice si la reina de esa fila puede ir en la columna c sin que la ataquen las de arriba.
bool esSegura(int* columna, int fila, int c);

#endif
