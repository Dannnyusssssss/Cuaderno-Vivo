#include <iostream>
#include "ABBRango.h"

using namespace std;

// Los mismos topes que el simulador de la pagina, para probar los mismos arboles.
const int MAX_CLAVES = 12;
const int MAX_CLAVE = 99;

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

// Como leerEntero, pero vuelve a pedir el dato hasta que este entre minimo y maximo.
bool leerEnRango(const char* mensaje, int minimo, int maximo, int& valor) {
    while (true) {
        cout << mensaje << " (" << minimo << " a " << maximo << "): ";
        if (cin >> valor) {
            if (valor >= minimo && valor <= maximo) {
                return true;
            }
            cout << "Fuera de rango." << endl;
        } else {
            if (cin.eof()) {
                return false;
            }
            cout << "Entrada invalida: escribe un numero entero." << endl;
            cin.clear();
            cin.ignore(10000, '\n');
        }
    }
}

int main() {
    ABBRango arbol;
    int opcion = -1;
    int x = 0;
    int a = 0;
    int b = 0;
    int mirados = 0;
    do {
        cout << endl << "1. Insertar  2. Consultar un rango  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
            case 1:
                if (arbol.contar() == MAX_CLAVES) {
                    cout << "Ya hay " << MAX_CLAVES << " claves: es el tope." << endl;
                    break;
                }
                if (!leerEnRango("Clave", 0, MAX_CLAVE, x)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                if (arbol.buscar(x)) {
                    cout << "Insertar " << x << ": ya esta en el arbol; no se repiten claves." << endl;
                    break;
                }
                arbol.insertar(x);
                cout << "Insertar " << x << ": listo." << endl;
                cout << "Claves: ";
                arbol.mostrarRango(0, MAX_CLAVE);
                break;
            case 2:
                if (!leerEnRango("Desde", 0, MAX_CLAVE, a)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                if (!leerEnRango("Hasta", a, MAX_CLAVE, b)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                cout << "Entre " << a << " y " << b << ": ";
                arbol.mostrarRango(a, b);
                cout << "Claves en el rango: " << arbol.contarRango(a, b, mirados) << endl;
                cout << "Nodos mirados: " << mirados << " de " << arbol.contar() << endl;
                break;
            case 0:
                cout << "Fin." << endl;
                break;
            default:
                cout << "Opcion invalida: elige 0, 1 o 2." << endl;
                break;
        }
    } while (opcion != 0);
    return 0;
}
