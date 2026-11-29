#include <iostream>
#include <cstddef>
#include "Nodo.h"

using namespace std;

// Pide un entero hasta que se escriba uno valido. Devuelve false si se acaba la entrada.
bool leerEntero(const char* mensaje, int& valor) {
    while (true) {
        cout << mensaje;
        if (cin >> valor) {
            return true;
        }
        if (cin.eof()) {
            return false;
        }
        cout << "Entrada invalida: escribe un numero entero." << endl;
        cin.clear();
        cin.ignore(10000, '\n');
    }
}

// Recorre la cadena desde el primer nodo y muestra cada dato.
void mostrarCadena(const Nodo* primero) {
    const Nodo* aux = primero;
    while (aux != NULL) {
        cout << aux->getDato() << " -> ";
        aux = aux->getSig();
    }
    cout << "NULL" << endl;
}

int main() {
    int a = 0;
    int b = 0;
    int c = 0;
    if (!leerEntero("Dato del primer nodo: ", a) || !leerEntero("Dato del segundo nodo: ", b) ||
        !leerEntero("Dato del tercer nodo: ", c)) {
        // Se acabo la entrada antes de tener los tres datos: no se creo ningun nodo.
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }

    // Cada nodo se crea en el heap; los punteros viven en la pila de main.
    Nodo* primero = new Nodo(a);
    Nodo* segundo = new Nodo(b);
    Nodo* tercero = new Nodo(c);

    // Enlazar: primero -> segundo -> tercero -> NULL.
    primero->setSig(segundo);
    segundo->setSig(tercero);

    cout << "Cadena: ";
    mostrarCadena(primero);

    // Liberar cada nodo: se guarda el siguiente antes del delete.
    Nodo* aux = primero;
    while (aux != NULL) {
        Nodo* siguiente = aux->getSig();
        delete aux;
        aux = siguiente;
    }
    primero = NULL;
    segundo = NULL;
    tercero = NULL;

    return 0;
}
