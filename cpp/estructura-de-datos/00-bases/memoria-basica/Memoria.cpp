#include <iostream>
#include "Memoria.h"

using namespace std;

void mostrarArreglo(int* v, int n) {
    for (int i = 0; i < n; i++) {
        // v + i avanza i enteros (i * sizeof(int) bytes); el * lee el int que hay ahi.
        cout << "v + " << i << ": " << *(v + i);    // v[i]
        cout << "  (" << i * sizeof(int) << " bytes despues de v)" << endl;
    }
}
