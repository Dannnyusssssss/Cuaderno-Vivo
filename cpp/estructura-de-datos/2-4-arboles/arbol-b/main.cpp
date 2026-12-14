#include <iostream>
#include "ArbolB.h"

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

// Pide el orden del arbol hasta que sea 3 o 4 (los del simulador).
// Devuelve false si se acaba la entrada.
bool leerOrden(int& m) {
    while (true) {
        if (!leerEntero("Orden del arbol (3 o 4): ", m)) {
            return false;
        }
        if (m == 3 || m == 4) {
            return true;
        }
        cout << "Orden invalido: elige 3 o 4." << endl;
    }
}

// Dibuja el arbol con su titulo.
void mostrarArbol(const ArbolB& arbol, int m) {
    cout << "Arbol B de orden " << m << " (de lado, un nodo por linea):" << endl;
    arbol.mostrar();
}

int main() {
    int m = 0;
    if (!leerOrden(m)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    ArbolB arbol(m);
    int claves = 0;
    int opcion = -1;
    int x = 0;
    do {
        cout << endl << "1. Insertar  2. Buscar  3. Eliminar  4. Mostrar  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
            case 1:
                if (claves == MAX_CLAVES) {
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
                claves++;
                cout << "Insertar " << x << ": listo." << endl;
                mostrarArbol(arbol, m);
                break;
            case 2:
                if (!leerEnRango("Clave", 0, MAX_CLAVE, x)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                cout << "buscar(" << x << ") = " << (arbol.buscar(x) ? "true" : "false") << endl;
                break;
            case 3:
                if (!leerEnRango("Clave", 0, MAX_CLAVE, x)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                if (!arbol.buscar(x)) {
                    cout << "Eliminar " << x << ": no esta en el arbol." << endl;
                    break;
                }
                arbol.eliminar(x);
                claves--;
                cout << "Eliminar " << x << ": listo." << endl;
                mostrarArbol(arbol, m);
                break;
            case 4:
                mostrarArbol(arbol, m);
                break;
            case 0:
                cout << "Fin." << endl;
                break;
            default:
                cout << "Opcion invalida: elige 0, 1, 2, 3 o 4." << endl;
                break;
        }
    } while (opcion != 0);
    return 0;
}
