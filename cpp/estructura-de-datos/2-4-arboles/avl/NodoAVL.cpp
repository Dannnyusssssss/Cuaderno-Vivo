#include "NodoAVL.h"
#include <cstddef>

NodoAVL::NodoAVL(int valor) {
    dato = valor;
    altura = 1;
    izq = NULL;
    der = NULL;
}

int NodoAVL::getDato() const {
    return dato;
}

int NodoAVL::getAltura() const {
    return altura;
}

NodoAVL* NodoAVL::getIzq() const {
    return izq;
}

NodoAVL* NodoAVL::getDer() const {
    return der;
}

void NodoAVL::setDato(int valor) {
    dato = valor;
}

void NodoAVL::setAltura(int valor) {
    altura = valor;
}

void NodoAVL::setIzq(NodoAVL* hijo) {
    izq = hijo;
}

void NodoAVL::setDer(NodoAVL* hijo) {
    der = hijo;
}
