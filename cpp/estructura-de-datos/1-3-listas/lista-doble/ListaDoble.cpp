#include "ListaDoble.h"
#include <cstddef>
#include <iostream>

using namespace std;

ListaDoble::ListaDoble() {
    primero = NULL;
    ultimo = NULL;
}

ListaDoble::~ListaDoble() {
    vaciar();
}

bool ListaDoble::estaVacia() const {
    return primero == NULL;
}

void ListaDoble::insertarInicio(int valor) {
    NodoDoble* nuevo = new NodoDoble(valor);
    if (primero == NULL) {
        primero = nuevo;
        ultimo = nuevo;
    } else {
        // Dos enlaces nuevos: el nuevo sigue hacia el viejo primero, y este vuelve hacia el nuevo.
        nuevo->setSig(primero);
        primero->setAnt(nuevo);
        primero = nuevo;
    }
}

void ListaDoble::insertarFinal(int valor) {
    NodoDoble* nuevo = new NodoDoble(valor);
    if (ultimo == NULL) {
        primero = nuevo;
        ultimo = nuevo;
    } else {
        nuevo->setAnt(ultimo);
        ultimo->setSig(nuevo);
        ultimo = nuevo;
    }
}

bool ListaDoble::eliminar(int valor) {
    NodoDoble* aux = primero;
    while (aux != NULL && aux->getDato() != valor) {
        aux = aux->getSig();
    }
    if (aux == NULL) {
        return false;
    }
    // Los vecinos de aux: con ellos se cierra el hueco que deja.
    NodoDoble* izquierda = aux->getAnt();
    NodoDoble* derecha = aux->getSig();
    // El de la izquierda salta a derecha (o primero, si aux era el primero).
    if (izquierda == NULL) {
        primero = derecha;
    } else {
        izquierda->setSig(derecha);
    }
    // El de la derecha vuelve a izquierda (o ultimo, si aux era el ultimo).
    if (derecha == NULL) {
        ultimo = izquierda;
    } else {
        derecha->setAnt(izquierda);
    }
    delete aux;
    return true;
}

void ListaDoble::mostrar() const {
    NodoDoble* aux = primero;
    while (aux != NULL) {
        cout << aux->getDato() << " -> ";
        aux = aux->getSig();
    }
    cout << "NULL" << endl;
}

void ListaDoble::mostrarAlReves() const {
    NodoDoble* aux = ultimo;
    while (aux != NULL) {
        cout << aux->getDato() << " -> ";
        aux = aux->getAnt();
    }
    cout << "NULL" << endl;
}

void ListaDoble::vaciar() {
    while (primero != NULL) {
        NodoDoble* aux = primero;
        primero = primero->getSig();
        delete aux;
    }
    ultimo = NULL;
}
