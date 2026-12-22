#include "Potencia.h"

long long potenciaLenta(long long b, int e, int& mult) {
    long long resultado = 1;
    for (int i = 0; i < e; i++) {
        resultado = resultado * b;
        mult++;
    }
    return resultado;
}

long long potenciaRapida(long long b, int e, int& mult) {
    if (e == 0) {
        return 1;
    }
    long long mitad = potenciaRapida(b, e / 2, mult);
    long long resultado = mitad * mitad;
    mult++;
    if (e % 2 == 1) {
        resultado = resultado * b;
        mult++;
    }
    return resultado;
}
