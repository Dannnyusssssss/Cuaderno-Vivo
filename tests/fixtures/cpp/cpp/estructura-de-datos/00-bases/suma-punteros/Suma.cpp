#include "Suma.h"

int Suma::total(const int* a, int n) const {
    int acumulado = 0;
    for (int i = 0; i < n; i++) {
        acumulado += *(a + i);                  // acumulado += a[i];
    }
    return acumulado;
}
