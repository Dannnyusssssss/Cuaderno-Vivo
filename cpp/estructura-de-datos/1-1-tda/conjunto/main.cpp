#include <iostream>
#include <string>
#include "Conjunto.h"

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

int main() {
    // La misma plantilla con tres tipos: el compilador genera una clase para cada uno.
    Conjunto<string> colores;
    colores.agregar("rojo");
    colores.agregar("verde");
    if (!colores.agregar("rojo")) {
        cout << "rojo ya estaba: un conjunto no repite." << endl;
    }
    cout << "Colores: ";
    colores.mostrar();

    Conjunto<double> medidas;
    medidas.agregar(1.5);
    medidas.agregar(2.25);
    cout << "Medidas: ";
    medidas.mostrar();

    Conjunto<int> numeros;
    int opcion = -1;
    int valor = 0;
    do {
        cout << endl << "1. Agregar  2. Quitar  3. Buscar  4. Mostrar  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
        case 1:
            if (numeros.estaLleno()) {
                cout << "Lleno: caben " << CAPACIDAD_CONJUNTO << " numeros." << endl;
                break;
            }
            if (!leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            if (numeros.agregar(valor)) {
                cout << "Agregado." << endl;
            } else {
                cout << valor << " ya estaba." << endl;
            }
            break;
        case 2:
            if (!leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            if (numeros.quitar(valor)) {
                cout << "Quitado." << endl;
            } else {
                cout << valor << " no estaba." << endl;
            }
            break;
        case 3:
            if (!leerEntero("Valor: ", valor)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            if (numeros.contiene(valor)) {
                cout << valor << " esta en el conjunto." << endl;
            } else {
                cout << valor << " no esta en el conjunto." << endl;
            }
            break;
        case 4:
            cout << "Numeros (" << numeros.getCantidad() << "): ";
            numeros.mostrar();
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion fuera de rango: elige de 0 a 4." << endl;
            break;
        }
    } while (opcion != 0);
    return 0;
}
