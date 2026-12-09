#include <iostream>
#include "ColaPrioridad.h"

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

// Pide una prioridad de 0 a PRIORIDAD_MAX. Devuelve false si se acaba la entrada.
bool leerPrioridad(int& prioridad) {
    while (true) {
        if (!leerEntero("Prioridad (0 = la mas urgente, 9 = la menos): ", prioridad)) {
            return false;
        }
        if (prioridad >= 0 && prioridad <= PRIORIDAD_MAX) {
            return true;
        }
        cout << "La prioridad va de 0 (la mas urgente) a " << PRIORIDAD_MAX
             << " (la menos urgente)." << endl;
    }
}

// Muestra la cola en el orden en que saldran, con cuantos nodos tiene.
void mostrarCola(const ColaPrioridad& cola) {
    int n = cola.getCantidad();
    cout << "Cola (" << n << (n == 1 ? " nodo" : " nodos") << ", en el orden en que saldran): ";
    cola.mostrar();
}

int main() {
    ColaPrioridad cola;
    int opcion = -1;
    int valor = 0;
    int prioridad = 0;
    cout << "Sale primero el numero de prioridad menor: 0 es el mas urgente." << endl;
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
            if (!leerEntero("Valor: ", valor) || !leerPrioridad(prioridad)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            // leerPrioridad ya dejo la prioridad entre 0 y 9: encolar no la rechaza.
            cola.encolar(valor, prioridad);
            mostrarCola(cola);
            break;
        case 2:
            if (cola.desencolar(valor, prioridad)) {
                cout << "Sale el " << valor << " (prioridad " << prioridad << ")." << endl;
                mostrarCola(cola);
            } else {
                cout << "La cola esta vacia: no hay nada que desencolar." << endl;
            }
            break;
        case 3:
            if (cola.verFrente(valor, prioridad)) {
                cout << "Al frente esta el " << valor << " (prioridad " << prioridad << ")."
                     << endl;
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
