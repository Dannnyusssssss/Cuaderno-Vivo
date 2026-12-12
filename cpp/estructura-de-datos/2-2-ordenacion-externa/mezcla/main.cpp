#include <cstddef>
#include <iostream>
#include "Mezcla.h"

using namespace std;

// Los mismos topes que el simulador de la pagina, para probar las mismas listas.
const int MAX_ELEMENTOS = 8;
const int MAX_VALOR = 99;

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
// Si numero > 0, lo escribe despues del mensaje: "Elemento 3 (0 a 99): ".
bool leerEnRango(const char* mensaje, int numero, int minimo, int maximo, int& valor) {
    while (true) {
        cout << mensaje;
        if (numero > 0) {
            cout << " " << numero;
        }
        cout << " (" << minimo << " a " << maximo << "): ";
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

// Lee la lista, la escribe en F.txt y la ordena con la mezcla de la opcion
// (1 directa, 2 natural). Devuelve false si se acaba la entrada.
bool probar(int opcion) {
    cout << "Mezcla: " << (opcion == 1 ? "directa" : "natural") << endl;
    int n = 0;
    if (!leerEnRango("Cantidad de elementos", 0, 1, MAX_ELEMENTOS, n)) {
        return false;
    }
    int* a = new int[n];
    for (int i = 0; i < n; i++) {
        if (!leerEnRango("Elemento", i + 1, 0, MAX_VALOR, *(a + i))) {  // a[i]
            delete[] a;
            return false;
        }
    }
    Mezcla m;
    bool escrito = m.escribirF(a, n);
    delete[] a;
    a = NULL;
    if (!escrito) {
        cout << "No se pudo escribir F.txt en esta carpeta." << endl;
        return true;
    }
    cout << "F al empezar: ";
    m.mostrarF();
    int pasadas = 0;
    if (opcion == 1) {
        pasadas = m.directa(n);
    } else {
        pasadas = m.natural();
    }
    cout << "Pasadas: " << pasadas << endl;
    cout << "F ordenado: ";
    m.mostrarF();
    return true;
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. Mezcla directa  2. Mezcla natural  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
            case 1:
            case 2:
                if (!probar(opcion)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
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
