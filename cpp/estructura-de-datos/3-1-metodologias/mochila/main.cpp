#include <cstddef>
#include <iomanip>
#include <iostream>
#include "Mochila.h"

using namespace std;

const int MAX_OBJETOS = 10;
const int MAX_CAPACIDAD = 50;
const int MAX_PESO = 50;
const int MAX_VALOR = 99;
// La tabla se escribe entera solo si cabe en la consola.
const int MAX_COLUMNAS_VISIBLES = 11;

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

void mostrarTabla(int** t, int filas, int columnas) {
    for (int i = 0; i < filas; i++) {
        for (int w = 0; w < columnas; w++) {
            cout << setw(4) << *(*(t + i) + w);          // t[i][w]
        }
        cout << endl;
    }
}

// Pide el peso y el valor de los n objetos. Devuelve false si se acaba la entrada.
bool leerObjetos(int* peso, int* valor, int n) {
    for (int i = 0; i < n; i++) {
        cout << "Objeto " << i + 1 << endl;
        if (!leerEntero("  Peso (1 a 50): ", 1, MAX_PESO, *(peso + i))) {    // peso[i]
            return false;
        }
        if (!leerEntero("  Valor (0 a 99): ", 0, MAX_VALOR, *(valor + i))) {  // valor[i]
            return false;
        }
    }
    return true;
}

// Llena la tabla, muestra el resultado y libera todo lo que crea.
void resolverMochila(int* peso, int* valor, int n, int capacidad) {
    int** t = crearTabla(n + 1, capacidad + 1);
    llenarTabla(t, peso, valor, n, capacidad);
    cout << endl;
    if (capacidad + 1 <= MAX_COLUMNAS_VISIBLES) {
        mostrarTabla(t, n + 1, capacidad + 1);
    }
    bool* elegido = new bool[n];
    int pesan = elegirObjetos(t, peso, n, capacidad, elegido);
    cout << "Valor maximo: " << *(*(t + n) + capacidad) << ", con peso " << pesan << "." << endl;  // t[n][capacidad]
    cout << "Objetos:";
    bool ninguno = true;
    for (int i = 0; i < n; i++) {
        if (*(elegido + i)) {                            // elegido[i]
            cout << " " << i + 1;
            ninguno = false;
        }
    }
    cout << (ninguno ? " ninguno" : "") << "." << endl;
    delete[] elegido;
    liberarTabla(t, n + 1);
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. Llenar la mochila  0. Salir" << endl;
        if (!leerEntero("Opcion (0 a 1): ", 0, 1, opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 0) {
            cout << "Fin." << endl;
            break;
        }
        int n = 0;
        int capacidad = 0;
        if (!leerEntero("Capacidad (0 a 50): ", 0, MAX_CAPACIDAD, capacidad) ||
            !leerEntero("Cuantos objetos (1 a 10): ", 1, MAX_OBJETOS, n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        int* peso = new int[n];
        int* valor = new int[n];
        bool leido = leerObjetos(peso, valor, n);
        if (leido) {
            resolverMochila(peso, valor, n, capacidad);
        }
        delete[] peso;
        delete[] valor;
        peso = NULL;
        valor = NULL;
        if (!leido) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
    } while (opcion != 0);
    return 0;
}
