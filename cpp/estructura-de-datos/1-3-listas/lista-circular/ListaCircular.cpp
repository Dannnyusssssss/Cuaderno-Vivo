#include "ListaCircular.h"
#include <cstddef>
#include <iostream>

using namespace std;

ListaCircular::ListaCircular() {
    ultimo = NULL;
}

ListaCircular::~ListaCircular() {
    vaciar();
}

bool ListaCircular::estaVacia() const {
    return ultimo == NULL;
}

void ListaCircular::insertarInicio(int valor) {
    Nodo* nuevo = new Nodo(valor);
    if (ultimo == NULL) {
        // Un solo nodo: es el primero y el ultimo, y se apunta a si mismo.
        nuevo->setSig(nuevo);
        ultimo = nuevo;
    } else {
        nuevo->setSig(ultimo->getSig());
        ultimo->setSig(nuevo);
    }
}

void ListaCircular::insertarFinal(int valor) {
    Nodo* nuevo = new Nodo(valor);
    if (ultimo == NULL) {
        nuevo->setSig(nuevo);
    } else {
        // Igual que al inicio: el nuevo queda entre ultimo y el primero...
        nuevo->setSig(ultimo->getSig());
        ultimo->setSig(nuevo);
    }
    // ...pero ahora el nuevo pasa a ser el ultimo.
    ultimo = nuevo;
}

bool ListaCircular::eliminarInicio() {
    if (ultimo == NULL) {
        return false;
    }
    Nodo* primero = ultimo->getSig();
    if (primero == ultimo) {
        // Era el unico nodo: la lista queda vacia.
        ultimo = NULL;
    } else {
        ultimo->setSig(primero->getSig());
    }
    delete primero;
    return true;
}

void ListaCircular::avanzar() {
    if (ultimo != NULL) {
        ultimo = ultimo->getSig();
    }
}

int ListaCircular::buscar(int valor) const {
    if (ultimo == NULL) {
        return -1;
    }
    // Una vuelta: se empieza en el primero y se para al volver a el (nunca hay NULL).
    Nodo* aux = ultimo->getSig();
    int posicion = 0;
    do {
        if (aux->getDato() == valor) {
            return posicion;
        }
        aux = aux->getSig();
        posicion++;
    } while (aux != ultimo->getSig());
    return -1;
}

void ListaCircular::mostrar() const {
    if (ultimo == NULL) {
        cout << "(vacia)" << endl;
        return;
    }
    Nodo* aux = ultimo->getSig();
    do {
        cout << aux->getDato() << " -> ";
        aux = aux->getSig();
    } while (aux != ultimo->getSig());
    cout << "(vuelve a " << aux->getDato() << ")" << endl;
}

void ListaCircular::vaciar() {
    while (ultimo != NULL) {
        eliminarInicio();
    }
}
