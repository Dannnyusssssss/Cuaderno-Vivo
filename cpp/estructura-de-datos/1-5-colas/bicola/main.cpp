#include <iostream>
#include "Bicola.h"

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

// Muestra la bicola de ida (siguiendo sig) y de vuelta (siguiendo ant).
void mostrarBicola(const Bicola& bicola) {
    int n = bicola.getCantidad();
    cout << "Bicola (" << n << (n == 1 ? " nodo" : " nodos") << "), del frente al fin: ";
    bicola.mostrar();
    cout << "Del fin al frente: ";
    bicola.mostrarAlReves();
}

int main() {
    Bicola bicola;
    int opcion = -1;
    int valor = 0;
    do {
        cout << endl
             << "1. Insertar al frente  2. Insertar al final  3. Sacar del frente"
             << "  4. Sacar del final" << endl
             << "5. Ver los extremos  6. Mostrar  7. Vaciar  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
        case 1:
        case 2:
            if (!leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            if (opcion == 1) {
                bicola.insertarFrente(valor);
            } else {
                bicola.insertarFin(valor);
            }
            mostrarBicola(bicola);
            break;
        case 3:
            if (bicola.eliminarFrente(valor)) {
                cout << "Sale del frente el " << valor << "." << endl;
                mostrarBicola(bicola);
            } else {
                cout << "La bicola esta vacia: no hay nada que sacar." << endl;
            }
            break;
        case 4:
            if (bicola.eliminarFin(valor)) {
                cout << "Sale del final el " << valor << "." << endl;
                mostrarBicola(bicola);
            } else {
                cout << "La bicola esta vacia: no hay nada que sacar." << endl;
            }
            break;
        case 5:
            if (bicola.verFrente(valor)) {
                cout << "Al frente esta el " << valor;
                bicola.verFin(valor);
                cout << " y al final el " << valor << "." << endl;
            } else {
                cout << "La bicola esta vacia: no tiene extremos." << endl;
            }
            break;
        case 6:
            mostrarBicola(bicola);
            break;
        case 7:
            bicola.vaciar();
            cout << "Se liberaron todos los nodos." << endl;
            mostrarBicola(bicola);
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion invalida: elige de 0 a 7." << endl;
        }
    } while (opcion != 0);
    return 0;
}
