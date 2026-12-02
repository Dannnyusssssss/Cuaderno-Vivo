#include "Reporte.h"
#include <cstddef>
#include <iostream>

using namespace std;

void Reporte::mostrar(const Lista& lista) const {
    cout << "Lista:";
    if (lista.getCantidad() == 0) {
        cout << " (vacia)";
    }
    for (Nodo* p = lista.getCab(); p != NULL; p = p->getSig()) {
        cout << " " << p->getDato();
    }
    cout << endl;
}

int Reporte::suma(const Lista& lista) const {
    int total = 0;
    for (Nodo* p = lista.getCab(); p != NULL; p = p->getSig()) {
        total += p->getDato();
    }
    return total;
}
