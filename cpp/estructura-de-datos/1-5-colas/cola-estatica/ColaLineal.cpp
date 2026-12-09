#include <iostream>
#include "ColaLineal.h"

using namespace std;

ColaLineal::ColaLineal() {
    frente = 0;
    fin = -1;
}

bool ColaLineal::estaVacia() const {
    return fin < frente;
}

bool ColaLineal::estaLlena() const {
    return fin == MAX_LINEAL - 1;
}

int ColaLineal::getCantidad() const {
    return fin - frente + 1;
}

int ColaLineal::getFrente() const {
    return frente;
}

int ColaLineal::getFin() const {
    return fin;
}

bool ColaLineal::encolar(int valor) {
    if (estaLlena()) {
        return false;
    }
    fin++;
    *(datos + fin) = valor;                 // datos[fin] = valor;
    return true;
}

bool ColaLineal::desencolar(int& valor) {
    if (estaVacia()) {
        return false;
    }
    valor = *(datos + frente);              // valor = datos[frente];
    // frente nunca vuelve atras: la celda que deja ya no se puede usar.
    frente++;
    return true;
}

bool ColaLineal::verFrente(int& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = *(datos + frente);              // valor = datos[frente];
    return true;
}

void ColaLineal::mostrar() const {
    if (estaVacia()) {
        cout << "(vacia)" << endl;
        return;
    }
    for (int i = frente; i <= fin; i++) {
        cout << *(datos + i);               // datos[i]
        if (i < fin) {
            cout << " ";
        }
    }
    cout << endl;
}
