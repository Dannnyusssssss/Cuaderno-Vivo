#include <cstddef>
#include <iostream>
#include "OrdenMezcla.h"

using namespace std;

const int MAX_ELEMENTOS = 20;
const int MAX_VALOR = 999;

// Pide un entero de minimo a maximo hasta que se escriba uno valido. Devuelve false si se acaba la entrada.
bool leerEntero(const char* mensaje, int minimo, int maximo, int& valor) {
    while (true) {
        cout << mensaje;
        if (cin >> valor) {
            if (valor >= minimo && valor <= maximo) {
                return true;
            }
            cout << "Fuera de rango: va de " << minimo << " a " << maximo << "." << endl;
            continue;
        }
        if (cin.eof()) {
            return false;
        }
        cout << "Entrada invalida: escribe un numero entero." << endl;
        cin.clear();
        cin.ignore(10000, '\n');
    }
}

void mostrar(const char* titulo, int* a, int n) {
    cout << titulo;
    for (int i = 0; i < n; i++) {
        cout << " " << *(a + i);                         // a[i]
    }
    cout << endl;
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. Ordenar por mezcla  0. Salir" << endl;
        if (!leerEntero("Opcion (0 a 1): ", 0, 1, opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 0) {
            cout << "Fin." << endl;
            break;
        }
        int n = 0;
        if (!leerEntero("Cuantos numeros (1 a 20): ", 1, MAX_ELEMENTOS, n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        int* a = new int[n];
        bool leido = true;
        for (int i = 0; i < n && leido; i++) {
            leido = leerEntero("Numero (-999 a 999): ", -MAX_VALOR, MAX_VALOR, *(a + i));  // a[i]
        }
        if (leido) {
            cout << endl;
            mostrar("Antes:  ", a, n);
            int mezclados = ordenarPorMezcla(a, n);
            mostrar("Despues:", a, n);
            cout << "Elementos que pasaron por la mezcla: " << mezclados << "." << endl;
        }
        delete[] a;
        a = NULL;
        if (!leido) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
    } while (opcion != 0);
    return 0;
}
