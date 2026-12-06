#include "Tipos.h"

bool esPar(int n) {
    if (n == 0) {
        return true;
    }
    return esImpar(n - 1);
}

bool esImpar(int n) {
    if (n == 0) {
        return false;
    }
    return esPar(n - 1);
}

int ackermann(int m, int n) {
    if (m == 0) {
        return n + 1;
    }
    if (n == 0) {
        return ackermann(m - 1, 1);
    }
    // Para saber el segundo argumento hay que resolver antes otra llamada.
    return ackermann(m - 1, ackermann(m, n - 1));
}
