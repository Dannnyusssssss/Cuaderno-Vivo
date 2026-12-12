#include "BusquedaRepetidos.h"

int BusquedaRepetidos::primera(const int* a, int n, int x) const {
    int izq = 0, der = n - 1;
    int pos = -1;                                     // la mejor encontrada hasta ahora
    while (izq <= der) {
        int med = (izq + der) / 2;
        if (*(a + med) == x) {                        // a[med] == x
            pos = med;
            der = med - 1;                            // puede haber otra mas a la izquierda
        } else if (*(a + med) < x) {                  // a[med] < x
            izq = med + 1;
        } else {
            der = med - 1;
        }
    }
    return pos;
}
