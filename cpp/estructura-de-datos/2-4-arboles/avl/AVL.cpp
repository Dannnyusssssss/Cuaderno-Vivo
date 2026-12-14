#include "AVL.h"
#include <cstddef>
#include <iostream>

using namespace std;

AVL::AVL() {
    raiz = NULL;
}

AVL::~AVL() {
    liberar(raiz);
}

int AVL::alt(NodoAVL* n) const {
    return n == NULL ? 0 : n->getAltura();
}

int AVL::fe(NodoAVL* n) const {
    return n == NULL ? 0 : alt(n->getIzq()) - alt(n->getDer());
}

void AVL::actualizar(NodoAVL* n) {
    int a = alt(n->getIzq());
    int b = alt(n->getDer());
    n->setAltura(1 + (a > b ? a : b));
}

NodoAVL* AVL::rotarDerecha(NodoAVL* z) {
    NodoAVL* y = z->getIzq();                         // y sube
    z->setIzq(y->getDer());                           // el subarbol derecho de y pasa a z
    y->setDer(z);                                     // z baja a la derecha de y
    actualizar(z);                                    // primero el que quedo abajo
    actualizar(y);
    return y;
}

NodoAVL* AVL::rotarIzquierda(NodoAVL* z) {
    NodoAVL* y = z->getDer();                         // y sube
    z->setDer(y->getIzq());                           // el subarbol izquierdo de y pasa a z
    y->setIzq(z);                                     // z baja a la izquierda de y
    actualizar(z);
    actualizar(y);
    return y;
}

NodoAVL* AVL::balancear(NodoAVL* n) {
    actualizar(n);
    int f = fe(n);
    if (f > 1) {                                      // pesado a la izquierda
        if (fe(n->getIzq()) < 0)                      // codo: caso Izquierda-Derecha
            n->setIzq(rotarIzquierda(n->getIzq()));
        return rotarDerecha(n);
    }
    if (f < -1) {                                     // pesado a la derecha
        if (fe(n->getDer()) > 0)                      // codo: caso Derecha-Izquierda
            n->setDer(rotarDerecha(n->getDer()));
        return rotarIzquierda(n);
    }
    return n;                                         // fe entre -1 y 1: nada que arreglar
}

NodoAVL* AVL::insertar(NodoAVL* r, int x) {
    if (r == NULL)
        return new NodoAVL(x);
    if (x < r->getDato())
        r->setIzq(insertar(r->getIzq(), x));
    else if (x > r->getDato())
        r->setDer(insertar(r->getDer(), x));
    else
        return r;                                     // ya estaba: no se repite
    return balancear(r);                              // lo unico distinto del ABB
}

bool AVL::buscar(NodoAVL* r, int x) const {
    if (r == NULL)
        return false;
    if (x == r->getDato())
        return true;
    if (x < r->getDato())
        return buscar(r->getIzq(), x);
    return buscar(r->getDer(), x);
}

NodoAVL* AVL::minimo(NodoAVL* r) const {
    while (r->getIzq() != NULL)
        r = r->getIzq();
    return r;
}

NodoAVL* AVL::eliminar(NodoAVL* r, int x) {
    if (r == NULL)
        return NULL;
    if (x < r->getDato()) {
        r->setIzq(eliminar(r->getIzq(), x));
    } else if (x > r->getDato()) {
        r->setDer(eliminar(r->getDer(), x));
    } else {
        if (r->getIzq() == NULL) {
            NodoAVL* hijo = r->getDer();
            delete r;
            return hijo;
        }
        if (r->getDer() == NULL) {
            NodoAVL* hijo = r->getIzq();
            delete r;
            return hijo;
        }
        NodoAVL* suc = minimo(r->getDer());
        r->setDato(suc->getDato());
        r->setDer(eliminar(r->getDer(), suc->getDato()));
    }
    // Se devuelve la raiz de este subarbol: el padre la vuelve a enganchar con
    // setIzq o setDer (y la publica, arriba de todo, la guarda en raiz).
    return balancear(r);
}

void AVL::preorden(NodoAVL* r) const {
    if (r == NULL)
        return;
    cout << r->getDato() << " ";
    preorden(r->getIzq());
    preorden(r->getDer());
}

void AVL::inorden(NodoAVL* r) const {
    if (r == NULL)
        return;
    inorden(r->getIzq());
    cout << r->getDato() << " ";
    inorden(r->getDer());
}

void AVL::postorden(NodoAVL* r) const {
    if (r == NULL)
        return;
    postorden(r->getIzq());
    postorden(r->getDer());
    cout << r->getDato() << " ";
}

void AVL::imprimirNivel(NodoAVL* r, int nivel) const {
    if (r == NULL)
        return;
    if (nivel == 1)
        cout << r->getDato() << " ";
    imprimirNivel(r->getIzq(), nivel - 1);
    imprimirNivel(r->getDer(), nivel - 1);
}

void AVL::mostrar(NodoAVL* r, int nivel) const {
    if (r == NULL)
        return;
    mostrar(r->getDer(), nivel + 1);
    for (int i = 0; i < nivel; i++)
        cout << "    ";
    cout << r->getDato() << " (fe=" << fe(r) << ")" << endl;
    mostrar(r->getIzq(), nivel + 1);
}

void AVL::liberar(NodoAVL* r) {
    if (r == NULL)
        return;
    liberar(r->getIzq());
    liberar(r->getDer());
    delete r;
}

void AVL::insertar(int x) {
    raiz = insertar(raiz, x);                         // una rotacion en la raiz la cambia
}

bool AVL::buscar(int x) const {
    return buscar(raiz, x);
}

void AVL::eliminar(int x) {
    raiz = eliminar(raiz, x);
}

void AVL::preorden() const {
    preorden(raiz);
    cout << endl;
}

void AVL::inorden() const {
    inorden(raiz);
    cout << endl;
}

void AVL::postorden() const {
    postorden(raiz);
    cout << endl;
}

void AVL::porNiveles() const {
    int h = alt(raiz);
    for (int nivel = 1; nivel <= h; nivel++)
        imprimirNivel(raiz, nivel);
    cout << endl;
}

int AVL::altura() const {
    return alt(raiz);
}

void AVL::mostrar() const {
    if (raiz == NULL)
        cout << "(arbol vacio)" << endl;
    else
        mostrar(raiz, 0);
}
