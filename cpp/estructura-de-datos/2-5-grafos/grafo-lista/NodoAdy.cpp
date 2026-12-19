#include "NodoAdy.h"
#include <cstddef>

NodoAdy::NodoAdy(int dest, int costo) {
    destino = dest;
    peso = costo;
    sig = NULL;
}

int NodoAdy::getDestino() const {
    return destino;
}

int NodoAdy::getPeso() const {
    return peso;
}

NodoAdy* NodoAdy::getSig() const {
    return sig;
}

void NodoAdy::setSig(NodoAdy* siguiente) {
    sig = siguiente;
}
