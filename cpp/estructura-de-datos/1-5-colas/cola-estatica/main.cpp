#include <iostream>
#include "ColaLineal.h"
#include "ColaCircular.h"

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

// Escribe "1 celda libre" o "n celdas libres".
void escribirLibres(int n) {
    cout << n << (n == 1 ? " celda libre" : " celdas libres");
}

// Muestra las dos colas con sus indices, para comparar la misma secuencia.
void mostrarColas(const ColaLineal& lineal, const ColaCircular& circular) {
    cout << "Lineal   (frente " << lineal.getFrente() << ", fin " << lineal.getFin() << ", "
         << lineal.getCantidad() << " de " << MAX_LINEAL << "): ";
    lineal.mostrar();
    cout << "Circular (frente " << circular.getFrente() << ", fin " << circular.getFin() << ", "
         << circular.getCantidad() << " de " << MAX_CIRCULAR << "): ";
    circular.mostrar();
}

int main() {
    ColaLineal lineal;
    ColaCircular circular;
    int opcion = -1;
    int valor = 0;
    cout << "Cada operacion se hace en las dos colas, con los mismos datos." << endl;
    do {
        cout << endl << "1. Encolar  2. Desencolar  3. Ver el frente  4. Mostrar  0. Salir" << endl;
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
            if (lineal.encolar(valor)) {
                cout << "Lineal: entra el " << valor << " en [" << lineal.getFin() << "]." << endl;
            } else if (lineal.getFrente() > 0) {
                cout << "Lineal: no cabe el " << valor << ": fin ya esta en [" << MAX_LINEAL - 1
                     << "] aunque hay ";
                escribirLibres(lineal.getFrente());
                cout << " delante." << endl;
            } else {
                cout << "Lineal: esta llena: no cabe el " << valor << "." << endl;
            }
            if (circular.encolar(valor)) {
                cout << "Circular: entra el " << valor << " en [" << circular.getFin() << "]."
                     << endl;
            } else {
                cout << "Circular: esta llena: no cabe el " << valor << "." << endl;
            }
            mostrarColas(lineal, circular);
            break;
        case 2:
            if (lineal.desencolar(valor)) {
                cout << "Lineal: sale el " << valor << "." << endl;
            } else {
                cout << "Lineal: esta vacia: no hay nada que desencolar." << endl;
            }
            if (circular.desencolar(valor)) {
                cout << "Circular: sale el " << valor << "." << endl;
            } else {
                cout << "Circular: esta vacia: no hay nada que desencolar." << endl;
            }
            mostrarColas(lineal, circular);
            break;
        case 3:
            if (lineal.verFrente(valor)) {
                cout << "Lineal: al frente esta el " << valor << "." << endl;
            } else {
                cout << "Lineal: esta vacia: no tiene frente." << endl;
            }
            if (circular.verFrente(valor)) {
                cout << "Circular: al frente esta el " << valor << "." << endl;
            } else {
                cout << "Circular: esta vacia: no tiene frente." << endl;
            }
            break;
        case 4:
            mostrarColas(lineal, circular);
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion invalida: elige de 0 a 4." << endl;
        }
    } while (opcion != 0);
    return 0;
}
