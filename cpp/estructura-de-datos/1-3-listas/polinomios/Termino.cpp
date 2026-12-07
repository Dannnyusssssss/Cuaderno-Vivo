#include "Termino.h"
#include <cstddef>

Termino::Termino(int coef, int exp) {
    coeficiente = coef;
    exponente = exp;
    sig = NULL;
}

int Termino::getCoeficiente() const {
    return coeficiente;
}

int Termino::getExponente() const {
    return exponente;
}

Termino* Termino::getSig() const {
    return sig;
}

void Termino::setCoeficiente(int coef) {
    coeficiente = coef;
}

void Termino::setSig(Termino* siguiente) {
    sig = siguiente;
}
