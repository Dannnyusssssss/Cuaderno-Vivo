#include "ABB.h"
#include <cstddef>
#include <iostream>

using namespace std;

ABB::ABB() {
    raiz = NULL;
}

ABB::~ABB() {
    liberar(raiz);
}

NodoArbol* ABB::insertar(NodoArbol* r, int x) {
    if (r == NULL)
        return new NodoArbol(x);                      // un hueco: aqui va el nodo nuevo
    if (x < r->getDato())
        r->setIzq(insertar(r->getIzq(), x));
    else if (x > r->getDato())
        r->setDer(insertar(r->getDer(), x));
    return r;                                         // si x ya estaba, no se repite
}

bool ABB::buscar(NodoArbol* r, int x) const {
    if (r == NULL)
        return false;
    if (x == r->getDato())
        return true;
    if (x < r->getDato())
        return buscar(r->getIzq(), x);
    return buscar(r->getDer(), x);
}

NodoArbol* ABB::minimo(NodoArbol* r) const {
    while (r->getIzq() != NULL)
        r = r->getIzq();
    return r;
}

NodoArbol* ABB::eliminar(NodoArbol* r, int x) {
    if (r == NULL)
        return NULL;
    if (x < r->getDato()) {
        r->setIzq(eliminar(r->getIzq(), x));
    } else if (x > r->getDato()) {
        r->setDer(eliminar(r->getDer(), x));
    } else {
        // Casos 1 y 2: sin hijo izquierdo (hoja o solo hijo derecho) o sin derecho.
        // El hijo que queda (o NULL) ocupa su lugar: se guarda antes de borrar.
        if (r->getIzq() == NULL) {
            NodoArbol* hijo = r->getDer();
            delete r;
            return hijo;
        }
        if (r->getDer() == NULL) {
            NodoArbol* hijo = r->getIzq();
            delete r;
            return hijo;
        }
        // Caso 3, dos hijos: se copia el sucesor (el menor de la derecha) y se
        // quita su nodo original, que no tiene hijo izquierdo.
        NodoArbol* suc = minimo(r->getDer());
        r->setDato(suc->getDato());
        r->setDer(eliminar(r->getDer(), suc->getDato()));
    }
    return r;
}

void ABB::preorden(NodoArbol* r) const {
    if (r == NULL)
        return;
    cout << r->getDato() << " ";
    preorden(r->getIzq());
    preorden(r->getDer());
}

void ABB::inorden(NodoArbol* r) const {
    if (r == NULL)
        return;
    inorden(r->getIzq());
    cout << r->getDato() << " ";
    inorden(r->getDer());
}

void ABB::postorden(NodoArbol* r) const {
    if (r == NULL)
        return;
    postorden(r->getIzq());
    postorden(r->getDer());
    cout << r->getDato() << " ";
}

void ABB::imprimirNivel(NodoArbol* r, int nivel) const {
    if (r == NULL)
        return;
    if (nivel == 1)
        cout << r->getDato() << " ";
    imprimirNivel(r->getIzq(), nivel - 1);
    imprimirNivel(r->getDer(), nivel - 1);
}

int ABB::altura(NodoArbol* r) const {
    if (r == NULL)
        return 0;
    int a = altura(r->getIzq());
    int b = altura(r->getDer());
    return 1 + (a > b ? a : b);
}

int ABB::contar(NodoArbol* r) const {
    if (r == NULL)
        return 0;
    return 1 + contar(r->getIzq()) + contar(r->getDer());
}

int ABB::hojas(NodoArbol* r) const {
    if (r == NULL)
        return 0;
    if (r->getIzq() == NULL && r->getDer() == NULL)
        return 1;
    return hojas(r->getIzq()) + hojas(r->getDer());
}

void ABB::mostrar(NodoArbol* r, int nivel) const {
    if (r == NULL)
        return;
    mostrar(r->getDer(), nivel + 1);                  // los mayores quedan arriba
    for (int i = 0; i < nivel; i++)
        cout << "    ";
    cout << r->getDato() << endl;
    mostrar(r->getIzq(), nivel + 1);
}

void ABB::liberar(NodoArbol* r) {
    if (r == NULL)
        return;
    liberar(r->getIzq());
    liberar(r->getDer());
    delete r;                                         // al final: antes se perderian sus hijos
}

void ABB::insertar(int x) {
    raiz = insertar(raiz, x);                         // la raiz cambia si el arbol estaba vacio
}

bool ABB::buscar(int x) const {
    return buscar(raiz, x);
}

void ABB::eliminar(int x) {
    raiz = eliminar(raiz, x);                         // la raiz cambia si se elimina la raiz
}

void ABB::preorden() const {
    preorden(raiz);
    cout << endl;
}

void ABB::inorden() const {
    inorden(raiz);
    cout << endl;
}

void ABB::postorden() const {
    postorden(raiz);
    cout << endl;
}

void ABB::porNiveles() const {
    int h = altura(raiz);
    for (int nivel = 1; nivel <= h; nivel++)
        imprimirNivel(raiz, nivel);
    cout << endl;
}

int ABB::altura() const {
    return altura(raiz);
}

int ABB::contar() const {
    return contar(raiz);
}

int ABB::hojas() const {
    return hojas(raiz);
}

void ABB::mostrar() const {
    if (raiz == NULL)
        cout << "(arbol vacio)" << endl;
    else
        mostrar(raiz, 0);
}
