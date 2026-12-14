#include <iostream>
#include "ABB.h"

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

// Dibuja el arbol con su titulo.
void mostrarArbol(const ABB& arbol) {
    cout << "Arbol (acostado, raiz a la izquierda):" << endl;
    arbol.mostrar();
}

int main() {
    ABB arbol;
    int opcion = -1;
    int x = 0;
    do {
        cout << endl << "1. Insertar  2. Buscar  3. Eliminar  4. Recorridos  5. Mostrar  0. Salir" << endl;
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
                mostrarArbol(arbol);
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
                cout << "Eliminar " << x << ": listo." << endl;
                mostrarArbol(arbol);
                break;
            case 4:
                cout << "Preorden:    ";
                arbol.preorden();
                cout << "Inorden:     ";
                arbol.inorden();
                cout << "Postorden:   ";
                arbol.postorden();
                cout << "Por niveles: ";
                arbol.porNiveles();
                cout << "Altura: " << arbol.altura() << "  Nodos: " << arbol.contar()
                     << "  Hojas: " << arbol.hojas() << endl;
                break;
            case 5:
                mostrarArbol(arbol);
                break;
            case 0:
                cout << "Fin." << endl;
                break;
            default:
                cout << "Opcion invalida: elige 0, 1, 2, 3, 4 o 5." << endl;
                break;
        }
    } while (opcion != 0);
    return 0;
}
