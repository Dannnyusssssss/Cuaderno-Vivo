#include <iostream>
#include "ListaCircular.h"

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

// Muestra la lista con una vuelta completa.
void mostrarLista(const ListaCircular& lista) {
    cout << "Lista: ";
    lista.mostrar();
}

int main() {
    ListaCircular lista;
    int opcion = -1;
    int valor = 0;
    int posicion = 0;
    do {
        cout << endl << "1. Insertar al inicio  2. Insertar al final  3. Eliminar el primero" << endl;
        cout << "4. Avanzar un turno  5. Buscar  6. Mostrar  7. Vaciar  0. Salir" << endl;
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
            if (lista.eliminarInicio()) {
                mostrarLista(lista);
            } else {
                cout << "La lista esta vacia: no hay nada que eliminar." << endl;
            }
            break;
        case 4:
            lista.avanzar();
            mostrarLista(lista);
            break;
        case 5:
            if (!leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            posicion = lista.buscar(valor);
            if (posicion == -1) {
                cout << valor << " no esta en la lista." << endl;
            } else {
                cout << valor << " esta en la posicion " << posicion << "." << endl;
            }
            break;
        case 6:
            mostrarLista(lista);
            break;
        case 7:
            lista.vaciar();
            mostrarLista(lista);
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion fuera de rango: elige de 0 a 7." << endl;
            break;
        }
    } while (opcion != 0);
    // El destructor de lista libera los nodos que queden.
    return 0;
}
