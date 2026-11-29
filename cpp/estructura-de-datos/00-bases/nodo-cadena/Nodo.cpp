#include "Nodo.h"
#include <cstddef>

Nodo::Nodo(int valor) {
    dato = valor;
    sig = NULL;
}

int Nodo::getDato() const {
    return dato;
}

Nodo* Nodo::getSig() const {
    return sig;
}

void Nodo::setDato(int valor) {
    dato = valor;
}

void Nodo::setSig(Nodo* siguiente) {
    sig = siguiente;
}
