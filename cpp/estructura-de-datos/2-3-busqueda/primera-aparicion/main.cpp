#include <iostream>
#include "BusquedaRepetidos.h"

using namespace std;

// Los mismos topes que el simulador de la pagina, para probar las mismas listas.
const int MAX_ELEMENTOS = 14;
const int MIN_VALOR = -999;
const int MAX_VALOR = 999;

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
// Si numero > 0, lo escribe despues del mensaje: "Elemento 3 (-999 a 999): ".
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

// Escribe el arreglo en una linea, separado por espacios.
void mostrarArreglo(const int* a, int n) {
    for (int i = 0; i < n; i++) {
        if (i > 0) {
            cout << " ";
        }
        cout << *(a + i);                             // a[i]
    }
    cout << endl;
}

// Devuelve true si cada valor es mayor o igual que el de su izquierda.
bool estaOrdenado(const int* a, int n) {
    for (int i = 1; i < n; i++)
        if (*(a + i) < *(a + i - 1))                  // a[i] < a[i - 1]
            return false;
    return true;
}

// Lee la lista (la vuelve a pedir hasta que este ordenada) y el valor, y muestra
// la primera posicion donde esta. Devuelve false si se acaba la entrada.
bool probar() {
    int n = 0;
    if (!leerEnRango("Cantidad de elementos", 0, 1, MAX_ELEMENTOS, n)) {
        return false;
    }
    int* a = new int[n];
    bool ordenada = false;
    while (!ordenada) {
        cout << "Escribe los elementos ya ordenados de menor a mayor." << endl;
        for (int i = 0; i < n; i++) {
            if (!leerEnRango("Elemento", i + 1, MIN_VALOR, MAX_VALOR, *(a + i))) {  // a[i]
                delete[] a;
                return false;
            }
        }
        ordenada = estaOrdenado(a, n);
        if (!ordenada) {
            cout << "La lista no esta ordenada: la binaria podria no encontrar el valor." << endl;
        }
    }
    int x = 0;
    if (!leerEnRango("Valor a buscar", 0, MIN_VALOR, MAX_VALOR, x)) {
        delete[] a;
        return false;
    }
    cout << "Lista:  ";
    mostrarArreglo(a, n);
    cout << "Buscar: " << x << endl;
    BusquedaRepetidos b;
    int pos = b.primera(a, n, x);
    cout << "Primera aparicion: " << pos;
    if (pos == -1) {
        cout << " (no esta)";
    }
    cout << endl;
    delete[] a;
    return true;
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. Buscar la primera aparicion  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
            case 1:
                if (!probar()) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                break;
            case 0:
                cout << "Fin." << endl;
                break;
            default:
                cout << "Opcion invalida: elige 0 o 1." << endl;
                break;
        }
    } while (opcion != 0);
    return 0;
}
