#include <iostream>
#include "ColaDinamica.h"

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

// Muestra la cola del frente al fin, con cuantos nodos tiene y sus dos extremos.
void mostrarCola(const ColaDinamica& cola) {
    int primero = 0;
    int ultimo = 0;
    int n = cola.getCantidad();
    cout << "Cola (" << n << (n == 1 ? " nodo" : " nodos");
    if (cola.verFrente(primero) && cola.verFin(ultimo)) {
        cout << "; frente " << primero << ", fin " << ultimo;
    }
    cout << "): ";
    cola.mostrar();
}

int main() {
    ColaDinamica cola;
    int opcion = -1;
    int valor = 0;
    do {
        cout << endl
             << "1. Encolar  2. Desencolar  3. Ver el frente  4. Mostrar  5. Vaciar  0. Salir"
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
            cola.encolar(valor);
            mostrarCola(cola);
            break;
        case 2:
            if (cola.desencolar(valor)) {
                cout << "Sale el " << valor << "." << endl;
                mostrarCola(cola);
            } else {
                cout << "La cola esta vacia: no hay nada que desencolar." << endl;
            }
            break;
        case 3:
            if (cola.verFrente(valor)) {
                cout << "Al frente esta el " << valor << "." << endl;
            } else {
                cout << "La cola esta vacia: no tiene frente." << endl;
            }
            break;
        case 4:
            mostrarCola(cola);
            break;
        case 5:
            cola.vaciar();
            cout << "Se liberaron todos los nodos." << endl;
            mostrarCola(cola);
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
