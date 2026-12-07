#include <iostream>
#include "ListaDoble.h"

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

// Muestra la lista de ida y de vuelta: si un enlace ant o sig quedo mal, las dos no coinciden.
void mostrarLista(const ListaDoble& lista) {
    cout << "Ida:    ";
    lista.mostrar();
    cout << "Vuelta: ";
    lista.mostrarAlReves();
}

int main() {
    ListaDoble lista;
    int opcion = -1;
    int valor = 0;
    do {
        cout << endl << "1. Insertar al inicio  2. Insertar al final  3. Eliminar un valor" << endl;
        cout << "4. Mostrar  5. Vaciar  0. Salir" << endl;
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
                lista.insertarInicio(valor);
            } else {
                lista.insertarFinal(valor);
            }
            mostrarLista(lista);
            break;
        case 3:
            if (!leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            if (lista.eliminar(valor)) {
                mostrarLista(lista);
            } else {
                cout << valor << " no esta en la lista." << endl;
            }
            break;
        case 4:
            mostrarLista(lista);
            break;
        case 5:
            lista.vaciar();
            mostrarLista(lista);
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion fuera de rango: elige de 0 a 5." << endl;
            break;
        }
    } while (opcion != 0);
    // El destructor de lista libera los nodos que queden.
    return 0;
}
