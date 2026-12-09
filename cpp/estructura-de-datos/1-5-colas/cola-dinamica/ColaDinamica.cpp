#include <iostream>
#include <cstddef>
#include "ColaDinamica.h"

using namespace std;

ColaDinamica::ColaDinamica() {
    frente = NULL;
    fin = NULL;
    cantidad = 0;
}

ColaDinamica::~ColaDinamica() {
    vaciar();
}

bool ColaDinamica::estaVacia() const {
    return frente == NULL;
}

int ColaDinamica::getCantidad() const {
    return cantidad;
}

void ColaDinamica::encolar(int valor) {
    Nodo* nuevo = new Nodo(valor);
    if (estaVacia()) {
        // Es el unico nodo: es el primero y tambien el ultimo.
        frente = nuevo;
    } else {
        fin->setSig(nuevo);
    }
    fin = nuevo;
    cantidad++;
}

bool ColaDinamica::desencolar(int& valor) {
    if (estaVacia()) {
        return false;
    }
    Nodo* aux = frente;
    valor = aux->getDato();
    frente = frente->getSig();
    // Si salio el ultimo, fin tambien va a NULL: si no, apuntaria al nodo que se libera.
    if (frente == NULL) {
        fin = NULL;
    }
    delete aux;
    cantidad--;
    return true;
}

bool ColaDinamica::verFrente(int& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = frente->getDato();
    return true;
}

bool ColaDinamica::verFin(int& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = fin->getDato();
    return true;
}

void ColaDinamica::vaciar() {
    while (frente != NULL) {
        Nodo* aux = frente;
        frente = frente->getSig();
        delete aux;
    }
    fin = NULL;
    cantidad = 0;
}

void ColaDinamica::mostrar() const {
    if (estaVacia()) {
        cout << "(vacia)" << endl;
        return;
    }
    Nodo* aux = frente;
    while (aux != NULL) {
        cout << aux->getDato();
        if (aux->getSig() != NULL) {
            cout << " ";
        }
        aux = aux->getSig();
    }
    cout << endl;
}
