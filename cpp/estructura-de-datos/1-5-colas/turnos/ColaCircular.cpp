#include <iostream>
#include "ColaCircular.h"

using namespace std;

ColaCircular::ColaCircular() {
    frente = 0;
    fin = -1;
    cantidad = 0;
}

bool ColaCircular::estaVacia() const {
    return cantidad == 0;
}

bool ColaCircular::estaLlena() const {
    return cantidad == MAX_CIRCULAR;
}

int ColaCircular::getCantidad() const {
    return cantidad;
}

int ColaCircular::getFrente() const {
    return frente;
}

int ColaCircular::getFin() const {
    return fin;
}

bool ColaCircular::encolar(int valor) {
    if (estaLlena()) {
        return false;
    }
    // Despues de la ultima celda sigue la 0: el modulo da la vuelta.
    fin = (fin + 1) % MAX_CIRCULAR;
    *(datos + fin) = valor;                 // datos[fin] = valor;
    cantidad++;
    return true;
}

bool ColaCircular::desencolar(int& valor) {
    if (estaVacia()) {
        return false;
    }
    valor = *(datos + frente);              // valor = datos[frente];
    frente = (frente + 1) % MAX_CIRCULAR;
    cantidad--;
    return true;
}

bool ColaCircular::verFrente(int& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = *(datos + frente);              // valor = datos[frente];
    return true;
}

void ColaCircular::mostrar() const {
    if (estaVacia()) {
        cout << "(vacia)" << endl;
        return;
    }
    int i = frente;
    for (int k = 0; k < cantidad; k++) {
        cout << *(datos + i);               // datos[i]
        if (k < cantidad - 1) {
            cout << " ";
        }
        i = (i + 1) % MAX_CIRCULAR;
    }
    cout << endl;
}
