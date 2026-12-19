#include "NodoAdy.h"
#include <cstddef>

NodoAdy::NodoAdy(int dest) {
    destino = dest;
    sig = NULL;
}

int NodoAdy::getDestino() const {
    return destino;
}

NodoAdy* NodoAdy::getSig() const {
    return sig;
}

void NodoAdy::setSig(NodoAdy* siguiente) {
    sig = siguiente;
}
