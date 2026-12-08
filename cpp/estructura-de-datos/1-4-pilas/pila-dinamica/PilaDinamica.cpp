#include <iostream>
#include <cstddef>
#include "PilaDinamica.h"

using namespace std;

PilaDinamica::PilaDinamica() {
    tope = NULL;
    cantidad = 0;
}

PilaDinamica::~PilaDinamica() {
    vaciar();
}

bool PilaDinamica::estaVacia() const {
    return tope == NULL;
}

int PilaDinamica::getCantidad() const {
    return cantidad;
}

void PilaDinamica::apilar(int valor) {
    Nodo* nuevo = new Nodo(valor);
    // Primero el nuevo se engancha sobre la cima; despues pasa a ser la cima.
    nuevo->setSig(tope);
    tope = nuevo;
    cantidad++;
}

bool PilaDinamica::desapilar(int& valor) {
    if (estaVacia()) {
        return false;
    }
    // aux guarda la cima antes de mover tope: si no, no habria como liberarla.
    Nodo* aux = tope;
    valor = aux->getDato();
    tope = tope->getSig();
    delete aux;
    cantidad--;
    return true;
}

bool PilaDinamica::cima(int& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = tope->getDato();
    return true;
}

void PilaDinamica::vaciar() {
    while (tope != NULL) {
        Nodo* aux = tope;
        tope = tope->getSig();
        delete aux;
    }
    cantidad = 0;
}

void PilaDinamica::mostrar() const {
    if (estaVacia()) {
        cout << "(vacia)" << endl;
        return;
    }
    Nodo* aux = tope;
    while (aux != NULL) {
        cout << aux->getDato();
        if (aux->getSig() != NULL) {
            cout << " ";
        }
        aux = aux->getSig();
    }
    cout << endl;
}
