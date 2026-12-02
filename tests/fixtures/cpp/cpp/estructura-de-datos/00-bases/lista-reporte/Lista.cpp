#include "Lista.h"
#include <cstddef>

Lista::Lista() {
    cab = NULL;
    cantidad = 0;
}

Lista::~Lista() {
    while (cab != NULL) {
        Nodo* aux = cab;
        cab = cab->getSig();
        delete aux;
    }
}

void Lista::insertarAlFrente(int valor) {
    Nodo* nuevo = new Nodo(valor);
    nuevo->setSig(cab);
    cab = nuevo;
    cantidad++;
}

Nodo* Lista::getCab() const {
    return cab;
}

int Lista::getCantidad() const {
    return cantidad;
}
