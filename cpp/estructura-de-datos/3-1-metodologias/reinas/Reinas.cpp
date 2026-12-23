#include <cstdlib>
#include "Reinas.h"

using namespace std;

int contarSoluciones(int n, int* primera, int& llamadas) {
    int* columna = new int[n];
    int soluciones = 0;
    colocar(columna, n, 0, primera, soluciones, llamadas);
    delete[] columna;
    return soluciones;
}

void colocar(int* columna, int n, int fila, int* primera, int& soluciones, int& llamadas) {
    llamadas++;
    if (fila == n) {
        soluciones++;
        if (soluciones == 1) {
            for (int i = 0; i < n; i++) {
                *(primera + i) = *(columna + i);         // primera[i] = columna[i];
            }
        }
        return;
    }
    for (int c = 0; c < n; c++) {
        if (esSegura(columna, fila, c)) {
            *(columna + fila) = c;                       // columna[fila] = c;
            colocar(columna, n, fila + 1, primera, soluciones, llamadas);
            // Al volver, la siguiente c ocupa el mismo lugar: asi se quita la reina.
        }
    }
}

bool esSegura(int* columna, int fila, int c) {
    for (int i = 0; i < fila; i++) {
        if (*(columna + i) == c) {                       // columna[i] == c
            return false;
        }
        if (abs(c - *(columna + i)) == fila - i) {       // abs(c - columna[i]) == fila - i
            return false;
        }
    }
    return true;
}
