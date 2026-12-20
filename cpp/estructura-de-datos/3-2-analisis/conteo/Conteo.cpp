#include "Conteo.h"

int lineal(int n) {
    int ops = 0;
    for (int i = 0; i < n; i++) {
        ops++;
    }
    return ops;
}

int cuadratica(int n) {
    int ops = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            ops++;
        }
    }
    return ops;
}

int mitades(int n) {
    int ops = 0;
    for (int k = n; k > 1; k = k / 2) {
        ops++;
    }
    return ops;
}

int nLogN(int n) {
    int ops = 0;
    for (int i = 0; i < n; i++) {
        // El de adentro no depende de i: siempre las mismas mitades de n.
        for (int k = n; k > 1; k = k / 2) {
            ops++;
        }
    }
    return ops;
}

int cubica(int n) {
    int ops = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            for (int k = 0; k < n; k++) {
                ops++;
            }
        }
    }
    return ops;
}
