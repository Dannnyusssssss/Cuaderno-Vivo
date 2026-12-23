#include "Mochila.h"

int** crearTabla(int filas, int columnas) {
    int** t = new int*[filas];
    for (int i = 0; i < filas; i++) {
        *(t + i) = new int[columnas];                    // t[i]
    }
    return t;
}

void llenarTabla(int** t, int* peso, int* valor, int n, int capacidad) {
    for (int w = 0; w <= capacidad; w++) {
        *(*(t + 0) + w) = 0;                             // t[0][w] = 0;
    }
    for (int i = 1; i <= n; i++) {
        for (int w = 0; w <= capacidad; w++) {
            // Sin el objeto i: lo mejor de la fila de arriba.
            *(*(t + i) + w) = *(*(t + i - 1) + w);       // t[i][w] = t[i - 1][w];
            if (*(peso + i - 1) <= w) {                  // peso[i - 1] <= w
                int resto = w - *(peso + i - 1);         // w - peso[i - 1]
                int conObjeto = *(*(t + i - 1) + resto) + *(valor + i - 1);  // t[i - 1][resto] + valor[i - 1]
                if (conObjeto > *(*(t + i) + w)) {       // conObjeto > t[i][w]
                    *(*(t + i) + w) = conObjeto;         // t[i][w] = conObjeto;
                }
            }
        }
    }
}

int elegirObjetos(int** t, int* peso, int n, int capacidad, bool* elegido) {
    int w = capacidad;
    for (int i = n; i >= 1; i--) {
        // Si el valor cambia respecto a la fila de arriba, el objeto i esta dentro.
        *(elegido + i - 1) = *(*(t + i) + w) != *(*(t + i - 1) + w);  // elegido[i - 1] = t[i][w] != t[i - 1][w];
        if (*(elegido + i - 1)) {                        // elegido[i - 1]
            w = w - *(peso + i - 1);                     // w - peso[i - 1]
        }
    }
    return capacidad - w;
}

void liberarTabla(int** t, int filas) {
    for (int i = 0; i < filas; i++) {
        int* fila = *(t + i);                            // t[i]
        delete[] fila;
    }
    delete[] t;
}
