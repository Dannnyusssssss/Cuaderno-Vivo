#include <iostream>
#include "PilaEstatica.h"

using namespace std;

PilaEstatica::PilaEstatica() {
    tope = -1;
}

bool PilaEstatica::estaVacia() const {
    return tope == -1;
}

bool PilaEstatica::estaLlena() const {
    return tope == MAX_PILA - 1;
}

int PilaEstatica::getCantidad() const {
    return tope + 1;
}

bool PilaEstatica::apilar(int valor) {
    if (estaLlena()) {
        return false;
    }
    tope++;
    *(datos + tope) = valor;                // datos[tope] = valor;
    return true;
}

bool PilaEstatica::desapilar(int& valor) {
    if (estaVacia()) {
        return false;
    }
    valor = *(datos + tope);                // valor = datos[tope];
    // El dato sigue escrito en su celda, pero ya no cuenta: queda fuera de la pila.
    tope--;
    return true;
}

bool PilaEstatica::cima(int& valor) const {
    if (estaVacia()) {
        return false;
    }
    valor = *(datos + tope);                // valor = datos[tope];
    return true;
}

void PilaEstatica::mostrar() const {
    if (estaVacia()) {
        cout << "(vacia)" << endl;
        return;
    }
    for (int i = tope; i >= 0; i--) {
        cout << *(datos + i);               // datos[i]
        if (i > 0) {
            cout << " ";
        }
    }
    cout << endl;
}
