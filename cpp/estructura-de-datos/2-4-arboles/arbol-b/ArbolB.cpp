#include "ArbolB.h"
#include <cstddef>
#include <iostream>

using namespace std;

ArbolB::ArbolB(int orden) {
    m = orden;
    raiz = new NodoB(m, true);
}

ArbolB::~ArbolB() {
    delete raiz;
}

bool ArbolB::insertar(NodoB* p, int x, int& subida, NodoB*& nuevoDer) {
    int i = 0;
    while (i < p->getN() && p->getClave(i) < x)
        i++;                                          // al salir, i es el hueco de x
    if (i < p->getN() && p->getClave(i) == x)
        return false;                                 // ya esta: no se repite

    if (p->esHoja()) {
        for (int j = p->getN(); j > i; j--)           // hace lugar corriendo las mayores
            p->setClave(j, p->getClave(j - 1));
        p->setClave(i, x);
        p->setN(p->getN() + 1);
    } else {
        int s = 0;
        NodoB* d = NULL;
        if (insertar(p->getHijo(i), x, s, d)) {       // el hijo se dividio: s y d llegan aqui
            for (int j = p->getN(); j > i; j--) {
                p->setClave(j, p->getClave(j - 1));
                p->setHijo(j + 1, p->getHijo(j));
            }
            p->setClave(i, s);
            p->setHijo(i + 1, d);
            p->setN(p->getN() + 1);
        }
    }

    if (p->getN() < m)
        return false;                                 // no se desborda

    // Desborde: m claves. Sube la del medio (con m = 4, la de centro-derecha),
    // que separa a las menores, que se quedan en p, de las mayores, que van a der.
    int medio = m / 2;
    NodoB* der = new NodoB(m, p->esHoja());
    for (int j = medio + 1; j < m; j++) {
        der->setClave(der->getN(), p->getClave(j));
        der->setN(der->getN() + 1);
    }
    if (!p->esHoja())
        for (int j = medio + 1; j <= m; j++) {
            der->setHijo(j - medio - 1, p->getHijo(j));
            p->setHijo(j, NULL);                      // ese hijo ya no es de p
        }
    subida = p->getClave(medio);
    p->setN(medio);
    nuevoDer = der;
    return true;
}

bool ArbolB::buscar(NodoB* p, int x) const {
    int i = 0;
    while (i < p->getN() && p->getClave(i) < x)
        i++;
    if (i < p->getN() && p->getClave(i) == x)
        return true;
    if (p->esHoja())
        return false;
    return buscar(p->getHijo(i), x);
}

void ArbolB::eliminar(NodoB* p, int x) {
    int i = 0;
    while (i < p->getN() && p->getClave(i) < x)
        i++;
    if (i < p->getN() && p->getClave(i) == x) {
        if (p->esHoja()) {                            // en una hoja se quita sin mas
            for (int j = i; j < p->getN() - 1; j++)
                p->setClave(j, p->getClave(j + 1));
            p->setN(p->getN() - 1);
            return;
        }
        // En un nodo interno se reemplaza por su sucesor, la menor clave del
        // subarbol derecho, que vive en una hoja; despues se borra de alli.
        NodoB* suc = p->getHijo(i + 1);
        while (!suc->esHoja())
            suc = suc->getHijo(0);
        int vs = suc->getClave(0);
        p->setClave(i, vs);
        eliminar(p->getHijo(i + 1), vs);
        arreglar(p, i + 1);
        return;
    }
    if (p->esHoja())
        return;                                       // no esta
    eliminar(p->getHijo(i), x);
    arreglar(p, i);
}

void ArbolB::arreglar(NodoB* p, int i) {
    int minimo = (m + 1) / 2 - 1;                     // ceil(m/2) - 1
    if (p->getHijo(i)->getN() >= minimo)
        return;
    // Subdesborde: primero se pide prestado a un hermano con claves de sobra;
    // si ninguno puede, se fusiona con uno.
    if (i > 0 && p->getHijo(i - 1)->getN() > minimo)
        prestarIzq(p, i);
    else if (i < p->getN() && p->getHijo(i + 1)->getN() > minimo)
        prestarDer(p, i);
    else if (i > 0)
        fusionar(p, i - 1);                           // con el hermano izquierdo
    else
        fusionar(p, i);                               // con el hermano derecho
}

void ArbolB::prestarIzq(NodoB* p, int i) {
    NodoB* hijo = p->getHijo(i);
    NodoB* izq = p->getHijo(i - 1);
    for (int j = hijo->getN(); j > 0; j--)            // hace lugar al inicio del hijo
        hijo->setClave(j, hijo->getClave(j - 1));
    hijo->setClave(0, p->getClave(i - 1));            // el separador baja
    if (!hijo->esHoja()) {
        for (int j = hijo->getN() + 1; j > 0; j--)
            hijo->setHijo(j, hijo->getHijo(j - 1));
        hijo->setHijo(0, izq->getHijo(izq->getN()));  // y se lleva el ultimo hijo del hermano
        izq->setHijo(izq->getN(), NULL);
    }
    hijo->setN(hijo->getN() + 1);
    p->setClave(i - 1, izq->getClave(izq->getN() - 1));   // la mayor del hermano sube
    izq->setN(izq->getN() - 1);
}

void ArbolB::prestarDer(NodoB* p, int i) {
    NodoB* hijo = p->getHijo(i);
    NodoB* der = p->getHijo(i + 1);
    hijo->setClave(hijo->getN(), p->getClave(i));     // el separador baja al final
    if (!hijo->esHoja())
        hijo->setHijo(hijo->getN() + 1, der->getHijo(0));   // con el primer hijo del hermano
    hijo->setN(hijo->getN() + 1);
    p->setClave(i, der->getClave(0));                 // la menor del hermano sube
    for (int j = 0; j < der->getN() - 1; j++)
        der->setClave(j, der->getClave(j + 1));
    if (!der->esHoja()) {
        for (int j = 0; j < der->getN(); j++)
            der->setHijo(j, der->getHijo(j + 1));
        der->setHijo(der->getN(), NULL);
    }
    der->setN(der->getN() - 1);
}

void ArbolB::fusionar(NodoB* p, int i) {
    NodoB* izq = p->getHijo(i);
    NodoB* der = p->getHijo(i + 1);
    int base = izq->getN();
    izq->setClave(base, p->getClave(i));              // el separador baja entre los dos
    for (int j = 0; j < der->getN(); j++) {
        izq->setClave(base + 1 + j, der->getClave(j));
        izq->setHijo(base + 1 + j, der->getHijo(j));
        der->setHijo(j, NULL);
    }
    izq->setHijo(base + 1 + der->getN(), der->getHijo(der->getN()));
    der->setHijo(der->getN(), NULL);                  // sus hijos ya son de izq
    izq->setN(base + 1 + der->getN());
    for (int j = i; j < p->getN() - 1; j++) {         // el padre pierde la clave y el hijo
        p->setClave(j, p->getClave(j + 1));
        p->setHijo(j + 1, p->getHijo(j + 2));
    }
    p->setHijo(p->getN(), NULL);
    p->setN(p->getN() - 1);
    delete der;
}

void ArbolB::mostrar(NodoB* p, int nivel) const {
    for (int i = 0; i < nivel; i++)
        cout << "    ";
    cout << "[";
    for (int i = 0; i < p->getN(); i++) {
        if (i > 0)
            cout << " ";
        cout << p->getClave(i);
    }
    cout << "]" << endl;
    if (!p->esHoja())
        for (int i = 0; i <= p->getN(); i++)
            mostrar(p->getHijo(i), nivel + 1);
}

void ArbolB::insertar(int x) {
    int s = 0;
    NodoB* d = NULL;
    if (insertar(raiz, x, s, d)) {                    // la raiz se dividio: el arbol crece
        NodoB* nueva = new NodoB(m, false);
        nueva->setClave(0, s);
        nueva->setHijo(0, raiz);
        nueva->setHijo(1, d);
        nueva->setN(1);
        raiz = nueva;
    }
}

bool ArbolB::buscar(int x) const {
    return buscar(raiz, x);
}

void ArbolB::eliminar(int x) {
    eliminar(raiz, x);
    if (raiz->getN() == 0 && !raiz->esHoja()) {       // la raiz quedo vacia: el arbol baja
        NodoB* vieja = raiz;
        raiz = vieja->getHijo(0);
        vieja->setHijo(0, NULL);
        delete vieja;
    }
}

void ArbolB::mostrar() const {
    mostrar(raiz, 0);
}
