#include "OrdenMezcla.h"

int ordenarPorMezcla(int* a, int n) {
    // Un solo auxiliar para todas las mezclas: se crea y se libera aqui.
    int* aux = new int[n];
    int mezclados = 0;
    ordenarTramo(a, aux, 0, n - 1, mezclados);
    delete[] aux;
    return mezclados;
}

void ordenarTramo(int* a, int* aux, int inicio, int fin, int& mezclados) {
    // Un solo elemento ya esta ordenado.
    if (inicio >= fin) {
        return;
    }
    int medio = (inicio + fin) / 2;
    ordenarTramo(a, aux, inicio, medio, mezclados);
    ordenarTramo(a, aux, medio + 1, fin, mezclados);
    mezclar(a, aux, inicio, medio, fin, mezclados);
}

void mezclar(int* a, int* aux, int inicio, int medio, int fin, int& mezclados) {
    int i = inicio;
    int j = medio + 1;
    for (int k = inicio; k <= fin; k++) {
        if (j > fin || (i <= medio && *(a + i) <= *(a + j))) {  // a[i] <= a[j]
            *(aux + k) = *(a + i);                       // aux[k] = a[i];
            i++;
        } else {
            *(aux + k) = *(a + j);                       // aux[k] = a[j];
            j++;
        }
        mezclados++;
    }
    for (int k = inicio; k <= fin; k++) {
        *(a + k) = *(aux + k);                           // a[k] = aux[k];
    }
}
