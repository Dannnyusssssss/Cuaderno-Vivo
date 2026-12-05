#include <cstddef>
#include <iostream>
#include "Memoria.h"

using namespace std;

// Cuantos enteros pide el arreglo del heap.
const int TAM = 4;
// x va de -MAX_ABS a MAX_ABS; si cambia, cambiar tambien los mensajes "-1000 a 1000".
const int MAX_ABS = 1000;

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
    int x = 0;
    while (true) {
        if (!leerEntero("Valor de x (-1000 a 1000): ", x)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (x >= -MAX_ABS && x <= MAX_ABS) {
            break;
        }
        cout << "Fuera de rango: x va de -1000 a 1000." << endl;
    }
    cout << endl;

    // x vive en la pila. p tambien, pero guarda la direccion de un int del heap.
    int* p = new int(x);
    cout << "*p = " << *p << endl;
    // Se escribe a traves de p: cambia el int del heap, x sigue igual.
    *p = *p * 2;
    cout << "x = " << x << ", *p = " << *p << endl;
    // Cada new tiene su delete. Despues, p queda en NULL para no usarlo colgante.
    delete p;
    p = NULL;

    // TAM enteros seguidos en el heap. new[] no los limpia: se llenan antes de leerlos.
    int* v = new int[TAM];
    for (int i = 0; i < TAM; i++) {
        *(v + i) = x + i;                           // v[i] = x + i;
    }
    mostrarArreglo(v, TAM);
    // Se creo con new[], asi que se libera con delete[].
    delete[] v;
    v = NULL;
    return 0;
}
