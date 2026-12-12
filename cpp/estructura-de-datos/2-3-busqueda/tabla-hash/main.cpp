#include <iostream>
#include "TablaHash.h"
#include "TablaLineal.h"

using namespace std;

// Los mismos topes que el simulador de la pagina, para probar las mismas claves.
const int MAX_CLAVES = 12;
const int MAX_CLAVE = 999;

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

// Pide el tamano de la tabla hasta que sea 5, 7 u 11 (primos, como en el simulador).
// Devuelve false si se acaba la entrada.
bool leerTamano(int& m) {
    while (true) {
        if (!leerEntero("Tamano de la tabla (5, 7 u 11): ", m)) {
            return false;
        }
        if (m == 5 || m == 7 || m == 11) {
            return true;
        }
        cout << "Tamano invalido: elige 5, 7 u 11." << endl;
    }
}

int main() {
    int m = 0;
    if (!leerTamano(m)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    TablaHash h(m);
    TablaLineal t(m);
    int claves = 0;
    int opcion = -1;
    int x = 0;
    do {
        cout << endl << "1. Insertar  2. Buscar  3. Mostrar  0. Salir" << endl;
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
                claves++;
                h.insertar(x);
                if (t.insertar(x)) {
                    cout << "Insertar " << x << ": en las dos tablas." << endl;
                } else {
                    cout << "Insertar " << x << ": solo por encadenamiento; "
                         << "con sondeo lineal la tabla esta llena." << endl;
                }
                break;
            case 2:
                if (!leerEnRango("Clave", 0, MAX_CLAVE, x)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                cout << "Encadenamiento: buscar(" << x << ") = "
                     << (h.buscar(x) ? "true" : "false") << endl;
                cout << "Sondeo lineal:  buscar(" << x << ") = " << t.buscar(x) << endl;
                break;
            case 3:
                cout << "Encadenamiento (m = " << m << "):" << endl;
                h.mostrar();
                cout << "Sondeo lineal (m = " << m << "):" << endl;
                t.mostrar();
                break;
            case 0:
                cout << "Fin." << endl;
                break;
            default:
                cout << "Opcion invalida: elige 0, 1, 2 o 3." << endl;
                break;
        }
    } while (opcion != 0);
    return 0;
}
