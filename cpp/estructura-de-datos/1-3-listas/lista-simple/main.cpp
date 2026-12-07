#include <iostream>
#include "ListaSimple.h"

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

// Muestra la lista con su cantidad de nodos.
void mostrarLista(const ListaSimple& lista) {
    cout << "Lista (" << lista.getCantidad() << "): ";
    lista.mostrar();
}

int main() {
    ListaSimple lista;
    int opcion = -1;
    int valor = 0;
    int posicion = 0;
    do {
        cout << endl << "1. Insertar al inicio  2. Insertar al final  3. Insertar ordenado" << endl;
        cout << "4. Insertar en posicion  5. Eliminar el primero  6. Eliminar el ultimo" << endl;
        cout << "7. Eliminar un valor  8. Buscar  9. Mostrar  10. Vaciar  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
        case 1:
        case 2:
        case 3:
            if (!leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            if (opcion == 1) {
                lista.insertarInicio(valor);
            } else if (opcion == 2) {
                lista.insertarFinal(valor);
            } else {
                lista.insertarOrdenado(valor);
            }
            mostrarLista(lista);
            break;
        case 4:
            if (!leerEntero("Posicion: ", posicion) || !leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            if (lista.insertarEnPosicion(posicion, valor)) {
                mostrarLista(lista);
            } else {
                cout << "Posicion fuera de rango: elige de 0 a " << lista.getCantidad() << "."
                     << endl;
            }
            break;
        case 5:
        case 6:
            if (opcion == 5 ? lista.eliminarInicio() : lista.eliminarFinal()) {
                mostrarLista(lista);
            } else {
                cout << "La lista esta vacia: no hay nada que eliminar." << endl;
            }
            break;
        case 7:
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
        case 8:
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
        case 9:
            mostrarLista(lista);
            break;
        case 10:
            lista.vaciar();
            mostrarLista(lista);
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion fuera de rango: elige de 0 a 10." << endl;
            break;
        }
    } while (opcion != 0);
    // El destructor de lista libera los nodos que queden.
    return 0;
}
