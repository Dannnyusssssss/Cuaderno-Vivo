#include "ABBRango.h"
#include <cstddef>
#include <iostream>

using namespace std;

ABBRango::ABBRango() {
    raiz = NULL;
}

ABBRango::~ABBRango() {
    liberar(raiz);
}

NodoArbol* ABBRango::insertar(NodoArbol* r, int x) {
    if (r == NULL)
        return new NodoArbol(x);
    if (x < r->getDato())
        r->setIzq(insertar(r->getIzq(), x));
    else if (x > r->getDato())
        r->setDer(insertar(r->getDer(), x));
    return r;
}

bool ABBRango::buscar(NodoArbol* r, int x) const {
    if (r == NULL)
        return false;
    if (x == r->getDato())
        return true;
    if (x < r->getDato())
        return buscar(r->getIzq(), x);
    return buscar(r->getDer(), x);
}

int ABBRango::contarRango(NodoArbol* r, int a, int b, int& mirados) const {
    if (r == NULL)
        return 0;
    mirados++;
    if (r->getDato() < a)                             // r y todo su izquierdo son menores que a
        return contarRango(r->getDer(), a, b, mirados);
    if (r->getDato() > b)                             // r y todo su derecho son mayores que b
        return contarRango(r->getIzq(), a, b, mirados);
    return 1 + contarRango(r->getIzq(), a, b, mirados) + contarRango(r->getDer(), a, b, mirados);
}

void ABBRango::mostrarRango(NodoArbol* r, int a, int b) const {
    if (r == NULL)
        return;
    if (r->getDato() > a)                             // a la izquierda puede haber claves >= a
        mostrarRango(r->getIzq(), a, b);
    if (r->getDato() >= a && r->getDato() <= b)
        cout << r->getDato() << " ";
    if (r->getDato() < b)                             // a la derecha puede haber claves <= b
        mostrarRango(r->getDer(), a, b);
}

int ABBRango::contar(NodoArbol* r) const {
    if (r == NULL)
        return 0;
    return 1 + contar(r->getIzq()) + contar(r->getDer());
}

void ABBRango::liberar(NodoArbol* r) {
    if (r == NULL)
        return;
    liberar(r->getIzq());
    liberar(r->getDer());
    delete r;
}

void ABBRango::insertar(int x) {
    raiz = insertar(raiz, x);
}

bool ABBRango::buscar(int x) const {
    return buscar(raiz, x);
}

int ABBRango::contarRango(int a, int b, int& mirados) const {
    mirados = 0;
    return contarRango(raiz, a, b, mirados);
}

void ABBRango::mostrarRango(int a, int b) const {
    mostrarRango(raiz, a, b);
    cout << endl;
}

int ABBRango::contar() const {
    return contar(raiz);
}
