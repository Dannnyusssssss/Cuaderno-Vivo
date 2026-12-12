#include "Busqueda.h"

int Busqueda::secuencial(const int* a, int n, int x) const {
    for (int i = 0; i < n; i++)
        if (*(a + i) == x)                            // a[i] == x
            return i;
    return -1;
}

int Busqueda::binaria(const int* a, int n, int x) const {
    int izq = 0, der = n - 1;
    while (izq <= der) {
        int med = (izq + der) / 2;
        if (*(a + med) == x)                          // a[med] == x
            return med;
        if (*(a + med) < x)                           // a[med] < x
            izq = med + 1;
        else
            der = med - 1;
    }
    return -1;
}

int Busqueda::binariaRec(const int* a, int izq, int der, int x) const {
    if (izq > der)
        return -1;
    int med = (izq + der) / 2;
    if (*(a + med) == x)                              // a[med] == x
        return med;
    if (*(a + med) < x)                               // a[med] < x
        return binariaRec(a, med + 1, der, x);
    return binariaRec(a, izq, med - 1, x);
}
