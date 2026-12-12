#include "TablaHash.h"
#include <cstddef>
#include <iostream>

using namespace std;

TablaHash::TablaHash(int tam) {
    m = tam;
    tabla = new Nodo*[m];
    for (int i = 0; i < m; i++)
        *(tabla + i) = NULL;                          // tabla[i] = NULL;
}

TablaHash::~TablaHash() {
    for (int i = 0; i < m; i++) {
        Nodo* aux = *(tabla + i);                     // Nodo* aux = tabla[i];
        while (aux != NULL) {
            Nodo* borrar = aux;
            aux = aux->getSig();
            delete borrar;
        }
    }
    delete[] tabla;
}

int TablaHash::hash(int x) const {
    return x % m;
}

void TablaHash::insertar(int x) {
    int pos = hash(x);
    Nodo* nuevo = new Nodo(x);
    nuevo->setSig(*(tabla + pos));                    // nuevo->setSig(tabla[pos]);
    *(tabla + pos) = nuevo;                           // tabla[pos] = nuevo;
}

bool TablaHash::buscar(int x) const {
    Nodo* aux = *(tabla + hash(x));                   // Nodo* aux = tabla[hash(x)];
    while (aux != NULL) {
        if (aux->getDato() == x)
            return true;
        aux = aux->getSig();
    }
    return false;
}

void TablaHash::mostrar() const {
    for (int i = 0; i < m; i++) {
        cout << i << ": ";
        Nodo* aux = *(tabla + i);                     // Nodo* aux = tabla[i];
        while (aux != NULL) {
            cout << aux->getDato() << " -> ";
            aux = aux->getSig();
        }
        cout << "NULL" << endl;
    }
}
