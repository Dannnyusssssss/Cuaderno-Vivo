#include "NodoArbol.h"
#include <cstddef>

NodoArbol::NodoArbol(int valor) {
    dato = valor;
    izq = NULL;
    der = NULL;
}

int NodoArbol::getDato() const {
    return dato;
}

NodoArbol* NodoArbol::getIzq() const {
    return izq;
}

NodoArbol* NodoArbol::getDer() const {
    return der;
}

void NodoArbol::setDato(int valor) {
    dato = valor;
}

void NodoArbol::setIzq(NodoArbol* hijo) {
    izq = hijo;
}

void NodoArbol::setDer(NodoArbol* hijo) {
    der = hijo;
}
