#include "NodoDoble.h"
#include <cstddef>

NodoDoble::NodoDoble(int valor) {
    dato = valor;
    ant = NULL;
    sig = NULL;
}

int NodoDoble::getDato() const {
    return dato;
}

NodoDoble* NodoDoble::getAnt() const {
    return ant;
}

NodoDoble* NodoDoble::getSig() const {
    return sig;
}

void NodoDoble::setAnt(NodoDoble* anterior) {
    ant = anterior;
}

void NodoDoble::setSig(NodoDoble* siguiente) {
    sig = siguiente;
}
