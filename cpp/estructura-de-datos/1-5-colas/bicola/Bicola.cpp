#include <iostream>
#include <cstddef>
#include "Bicola.h"

using namespace std;

Bicola::Bicola() {
    frente = NULL;
    fin = NULL;
    cantidad = 0;
}

Bicola::~Bicola() {
    vaciar();
}

bool Bicola::estaVacia() const {
    return frente == NULL;
}

int Bicola::getCantidad() const {
    return cantidad;
}

void Bicola::insertarFrente(int valor) {
    NodoDoble* nuevo = new NodoDoble(valor);
    if (estaVacia()) {
        fin = nuevo;
    } else {
        nuevo->setSig(frente);
        frente->setAnt(nuevo);
    }
    frente = nuevo;
    cantidad++;
}

void Bicola::insertarFin(int valor) {
    NodoDoble* nuevo = new NodoDoble(valor);
    if (estaVacia()) {
        frente = nuevo;
    } else {
        nuevo->setAnt(fin);
        fin->setSig(nuevo);
    }
    fin = nuevo;
    cantidad++;
}

bool Bicola::eliminarFrente(int& valor) {
    if (estaVacia()) {
        return false;
    }
    NodoDoble* aux = frente;
    valor = aux->getDato();
    frente = frente->getSig();
    if (frente == NULL) {
        fin = NULL;
    } else {
        // El nuevo primero ya no tiene anterior.
        frente->setAnt(NULL);
    }
    delete aux;
    cantidad--;
    return true;
}

bool Bicola::eliminarFin(int& valor) {
    if (estaVacia()) {
        return false;
    }
    NodoDoble* aux = fin;
    valor = aux->getDato();
    fin = fin->getAnt();
    if (fin == NULL) {
        frente = NULL;
    } else {
        // El nuevo ultimo ya no tiene siguiente.
        fin->setSig(NULL);
    }
    delete aux;
    cantidad--;
    return true;
}

bool Bicola::verFrente(int& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = frente->getDato();
    return true;
}

bool Bicola::verFin(int& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = fin->getDato();
    return true;
}

void Bicola::vaciar() {
    while (frente != NULL) {
        NodoDoble* aux = frente;
        frente = frente->getSig();
        delete aux;
    }
    fin = NULL;
    cantidad = 0;
}

void Bicola::mostrar() const {
    if (estaVacia()) {
        cout << "(vacia)" << endl;
        return;
    }
    NodoDoble* aux = frente;
    while (aux != NULL) {
        cout << aux->getDato();
        if (aux->getSig() != NULL) {
            cout << " ";
        }
        aux = aux->getSig();
    }
    cout << endl;
}

void Bicola::mostrarAlReves() const {
    if (estaVacia()) {
        cout << "(vacia)" << endl;
        return;
    }
    NodoDoble* aux = fin;
    while (aux != NULL) {
        cout << aux->getDato();
        if (aux->getAnt() != NULL) {
            cout << " ";
        }
        aux = aux->getAnt();
    }
    cout << endl;
}
