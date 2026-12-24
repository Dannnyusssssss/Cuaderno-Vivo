#include "Actividades.h"

void ordenarPorFin(int* fin, int* orden, int n) {
    for (int i = 0; i < n; i++) {
        // Insercion: corre a la derecha las que terminan despues que la i.
        int j = i;
        while (j > 0 && *(fin + *(orden + j - 1)) > *(fin + i)) {  // fin[orden[j - 1]] > fin[i]
            *(orden + j) = *(orden + j - 1);             // orden[j] = orden[j - 1];
            j--;
        }
        *(orden + j) = i;                                // orden[j] = i;
    }
}

int seleccionar(int* inicio, int* fin, int n, bool* elegida) {
    int* orden = new int[n];
    ordenarPorFin(fin, orden, n);
    int cuantas = 0;
    int libre = 0;
    for (int p = 0; p < n; p++) {
        int i = *(orden + p);                            // orden[p]
        // Cabe si empieza cuando la sala ya esta libre.
        *(elegida + i) = *(inicio + i) >= libre;         // elegida[i] = inicio[i] >= libre;
        if (*(elegida + i)) {                            // elegida[i]
            libre = *(fin + i);                          // fin[i]
            cuantas++;
        }
    }
    delete[] orden;
    return cuantas;
}
