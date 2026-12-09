#include "NodoPrioridad.h"
#include <cstddef>

NodoPrioridad::NodoPrioridad(int valor, int urgencia) {
    dato = valor;
    prioridad = urgencia;
    sig = NULL;
}

int NodoPrioridad::getDato() const {
    return dato;
}

int NodoPrioridad::getPrioridad() const {
    return prioridad;
}

NodoPrioridad* NodoPrioridad::getSig() const {
    return sig;
}

void NodoPrioridad::setSig(NodoPrioridad* siguiente) {
    sig = siguiente;
}
