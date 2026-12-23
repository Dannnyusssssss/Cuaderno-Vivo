#include <cstddef>
#include <iostream>
#include "Reinas.h"

using namespace std;

// Con 8 reinas son 2057 llamadas; cada reina mas las multiplica, mas o menos, por 4.
const int MAX_REINAS = 8;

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

// Escribe el tablero: R donde hay reina y un punto donde no.
void mostrarTablero(int* columna, int n) {
    for (int fila = 0; fila < n; fila++) {
        for (int c = 0; c < n; c++) {
            cout << " " << (*(columna + fila) == c ? 'R' : '.');  // columna[fila] == c
        }
        cout << endl;
    }
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. Colocar las reinas  0. Salir" << endl;
        if (!leerEntero("Opcion (0 a 1): ", 0, 1, opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 0) {
            cout << "Fin." << endl;
            break;
        }
        int n = 0;
        if (!leerEntero("Reinas (1 a 8): ", 1, MAX_REINAS, n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        int* primera = new int[n];
        int llamadas = 0;
        int soluciones = contarSoluciones(n, primera, llamadas);
        cout << endl << "Con n = " << n << ": " << soluciones << (soluciones == 1 ? " solucion" : " soluciones");
        cout << ", " << llamadas << " llamadas." << endl;
        if (soluciones > 0) {
            cout << "La primera:" << endl;
            mostrarTablero(primera, n);
        }
        delete[] primera;
        primera = NULL;
    } while (opcion != 0);
    return 0;
}
