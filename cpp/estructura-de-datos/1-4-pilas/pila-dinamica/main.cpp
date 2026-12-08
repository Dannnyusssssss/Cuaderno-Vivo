#include <iostream>
#include "PilaDinamica.h"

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

// Muestra la pila de la cima al fondo, con cuantos nodos tiene.
void mostrarPila(const PilaDinamica& pila) {
    int n = pila.getCantidad();
    cout << "Pila (" << n << (n == 1 ? " nodo" : " nodos") << ", cima primero): ";
    pila.mostrar();
}

int main() {
    PilaDinamica pila;
    int opcion = -1;
    int valor = 0;
    do {
        cout << endl << "1. Apilar  2. Desapilar  3. Ver la cima  4. Mostrar  5. Vaciar  0. Salir"
             << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
        case 1:
            if (!leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            pila.apilar(valor);
            mostrarPila(pila);
            break;
        case 2:
            if (pila.desapilar(valor)) {
                cout << "Sale el " << valor << "." << endl;
                mostrarPila(pila);
            } else {
                cout << "La pila esta vacia: no hay nada que desapilar." << endl;
            }
            break;
        case 3:
            if (pila.cima(valor)) {
                cout << "En la cima esta el " << valor << "." << endl;
            } else {
                cout << "La pila esta vacia: no tiene cima." << endl;
            }
            break;
        case 4:
            mostrarPila(pila);
            break;
        case 5:
            pila.vaciar();
            mostrarPila(pila);
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion invalida: elige de 0 a 5." << endl;
        }
    } while (opcion != 0);
    return 0;
}
