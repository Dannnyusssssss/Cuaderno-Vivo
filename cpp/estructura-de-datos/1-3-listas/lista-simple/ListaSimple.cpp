#include "ListaSimple.h"
#include <cstddef>
#include <iostream>

using namespace std;

ListaSimple::ListaSimple() {
    primero = NULL;
    cantidad = 0;
}

ListaSimple::~ListaSimple() {
    vaciar();
}

bool ListaSimple::estaVacia() const {
    return primero == NULL;
}

int ListaSimple::getCantidad() const {
    return cantidad;
}

void ListaSimple::insertarInicio(int valor) {
    Nodo* nuevo = new Nodo(valor);
    // Primero el nuevo se engancha al que era el primero; despues primero pasa al nuevo.
    nuevo->setSig(primero);
    primero = nuevo;
    cantidad++;
}

void ListaSimple::insertarFinal(int valor) {
    Nodo* nuevo = new Nodo(valor);
    if (primero == NULL) {
        primero = nuevo;
    } else {
        // aux avanza hasta el ultimo nodo: el unico cuyo sig es NULL.
        Nodo* aux = primero;
        while (aux->getSig() != NULL) {
            aux = aux->getSig();
        }
        aux->setSig(nuevo);
    }
    cantidad++;
}

void ListaSimple::insertarOrdenado(int valor) {
    if (primero == NULL || valor < primero->getDato()) {
        insertarInicio(valor);
        return;
    }
    // aux se detiene en el ultimo nodo menor o igual que valor.
    Nodo* aux = primero;
    while (aux->getSig() != NULL && aux->getSig()->getDato() <= valor) {
        aux = aux->getSig();
    }
    Nodo* nuevo = new Nodo(valor);
    nuevo->setSig(aux->getSig());
    aux->setSig(nuevo);
    cantidad++;
}

bool ListaSimple::insertarEnPosicion(int posicion, int valor) {
    if (posicion < 0 || posicion > cantidad) {
        return false;
    }
    if (posicion == 0) {
        insertarInicio(valor);
        return true;
    }
    // aux avanza hasta el nodo anterior a la posicion.
    Nodo* aux = primero;
    for (int i = 0; i < posicion - 1; i++) {
        aux = aux->getSig();
    }
    Nodo* nuevo = new Nodo(valor);
    // Orden correcto: el nuevo toma primero al siguiente de aux; despues aux apunta al nuevo.
    nuevo->setSig(aux->getSig());
    aux->setSig(nuevo);
    cantidad++;
    return true;
}

bool ListaSimple::eliminarInicio() {
    if (primero == NULL) {
        return false;
    }
    Nodo* aux = primero;
    primero = primero->getSig();
    delete aux;
    cantidad--;
    return true;
}

bool ListaSimple::eliminarFinal() {
    if (primero == NULL) {
        return false;
    }
    if (primero->getSig() == NULL) {
        delete primero;
        primero = NULL;
    } else {
        // aux se detiene en el penultimo nodo.
        Nodo* aux = primero;
        while (aux->getSig()->getSig() != NULL) {
            aux = aux->getSig();
        }
        delete aux->getSig();
        aux->setSig(NULL);
    }
    cantidad--;
    return true;
}

bool ListaSimple::eliminar(int valor) {
    Nodo* anterior = NULL;
    Nodo* aux = primero;
    while (aux != NULL && aux->getDato() != valor) {
        anterior = aux;
        aux = aux->getSig();
    }
    if (aux == NULL) {
        return false;
    }
    // Se puentea aux: quien lo apuntaba pasa a apuntar a su siguiente.
    if (anterior == NULL) {
        primero = aux->getSig();
    } else {
        anterior->setSig(aux->getSig());
    }
    delete aux;
    cantidad--;
    return true;
}

int ListaSimple::buscar(int valor) const {
    Nodo* aux = primero;
    int posicion = 0;
    while (aux != NULL) {
        if (aux->getDato() == valor) {
            return posicion;
        }
        aux = aux->getSig();
        posicion++;
    }
    return -1;
}

void ListaSimple::mostrar() const {
    Nodo* aux = primero;
    while (aux != NULL) {
        cout << aux->getDato() << " -> ";
        aux = aux->getSig();
    }
    cout << "NULL" << endl;
}

void ListaSimple::vaciar() {
    while (primero != NULL) {
        Nodo* aux = primero;
        primero = primero->getSig();
        delete aux;
    }
    cantidad = 0;
}
