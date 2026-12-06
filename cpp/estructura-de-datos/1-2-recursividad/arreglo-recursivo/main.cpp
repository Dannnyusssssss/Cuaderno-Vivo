#include <iostream>
#include "ArregloRecursivo.h"

using namespace std;

const int MAX_CANTIDAD = 10;
// Si cambia, cambiar tambien el texto con que se pide cada valor.
const int MAX_VALOR = 9999;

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

int main() {
    int valores[MAX_CANTIDAD];
    int n = 0;
    if (!leerEntero("Cuantos valores (1 a 10): ", 1, MAX_CANTIDAD, n)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    for (int i = 0; i < n; i++) {
        int valor = 0;
        if (!leerEntero("Valor (-9999 a 9999): ", -MAX_VALOR, MAX_VALOR, valor)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        *(valores + i) = valor;                      // valores[i] = valor;
    }
    cout << endl << "Arreglo:";
    for (int i = 0; i < n; i++) {
        cout << " " << *(valores + i);               // cout << " " << valores[i];
    }
    cout << endl;
    cout << "Suma: " << sumar(valores, n) << endl;
    cout << "Maximo: " << maximo(valores, n) << endl;
    return 0;
}
