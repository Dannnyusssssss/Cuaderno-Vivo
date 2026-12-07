#include <iostream>
#include <cstddef>

using namespace std;

// Nodo minimo para el ejemplo; en la lista, Nodo va en su Nodo.h y su Nodo.cpp.
class Nodo {
private:
    int dato;
    Nodo* sig;

public:
    Nodo(int valor) {
        dato = valor;
        sig = NULL;
    }
    int getDato() const {
        return dato;
    }
    Nodo* getSig() const {
        return sig;
    }
    void setSig(Nodo* siguiente) {
        sig = siguiente;
    }
};

int main() {
    Nodo* primero = new Nodo(8);
    Nodo* nuevo = new Nodo(5);
    nuevo->setSig(primero);
    primero = nuevo;
    cout << primero->getDato() << " " << primero->getSig()->getDato() << endl;
    delete primero->getSig();
    delete primero;
    return 0;
}
