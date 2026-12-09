#include <iostream>
#include <cstddef>
#include "ColaPrioridad.h"

using namespace std;

ColaPrioridad::ColaPrioridad() {
    frente = NULL;
    cantidad = 0;
}

ColaPrioridad::~ColaPrioridad() {
    vaciar();
}

bool ColaPrioridad::estaVacia() const {
    return frente == NULL;
}

int ColaPrioridad::getCantidad() const {
    return cantidad;
}

bool ColaPrioridad::encolar(int valor, int prioridad) {
    if (prioridad < 0 || prioridad > PRIORIDAD_MAX) {
        return false;
    }
    NodoPrioridad* nuevo = new NodoPrioridad(valor, prioridad);
    if (estaVacia() || prioridad < frente->getPrioridad()) {
        // Es mas urgente que el primero (o no hay nadie): pasa a ser el frente.
        nuevo->setSig(frente);
        frente = nuevo;
    } else {
        // Avanza mientras el siguiente sea igual o mas urgente: asi, entre
        // iguales, el nuevo queda detras de los que llegaron antes.
        NodoPrioridad* aux = frente;
        while (aux->getSig() != NULL && aux->getSig()->getPrioridad() <= prioridad) {
            aux = aux->getSig();
        }
        nuevo->setSig(aux->getSig());
        aux->setSig(nuevo);
    }
    cantidad++;
    return true;
}

bool ColaPrioridad::desencolar(int& valor, int& prioridad) {
    if (estaVacia()) {
        return false;
    }
    NodoPrioridad* aux = frente;
    valor = aux->getDato();
    prioridad = aux->getPrioridad();
    frente = frente->getSig();
    delete aux;
    cantidad--;
    return true;
}

bool ColaPrioridad::verFrente(int& valor, int& prioridad) const {
    if (estaVacia()) {
        return false;
    }
    valor = frente->getDato();
    prioridad = frente->getPrioridad();
    return true;
}

void ColaPrioridad::vaciar() {
    while (frente != NULL) {
        NodoPrioridad* aux = frente;
        frente = frente->getSig();
        delete aux;
    }
    cantidad = 0;
}

void ColaPrioridad::mostrar() const {
    if (estaVacia()) {
        cout << "(vacia)" << endl;
        return;
    }
    NodoPrioridad* aux = frente;
    while (aux != NULL) {
        cout << aux->getDato() << "(p" << aux->getPrioridad() << ")";
        if (aux->getSig() != NULL) {
            cout << " ";
        }
        aux = aux->getSig();
    }
    cout << endl;
}
