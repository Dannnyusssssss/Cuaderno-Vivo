#include "Cola.h"
#include <cstddef>

Cola::Cola() {
    frente = NULL;
    fin = NULL;
}

Cola::~Cola() {
    while (!estaVacia()) {
        desencolar();
    }
}

bool Cola::estaVacia() const {
    return frente == NULL;
}

void Cola::encolar(int valor) {
    Nodo* nuevo = new Nodo(valor);
    if (estaVacia()) {
        frente = nuevo;
    } else {
        fin->setSig(nuevo);
    }
    fin = nuevo;
}

int Cola::desencolar() {
    Nodo* aux = frente;
    int valor = aux->getDato();
    frente = frente->getSig();
    // Si salio el ultimo, fin no puede seguir apuntando al nodo liberado.
    if (frente == NULL) {
        fin = NULL;
    }
    delete aux;
    return valor;
}
