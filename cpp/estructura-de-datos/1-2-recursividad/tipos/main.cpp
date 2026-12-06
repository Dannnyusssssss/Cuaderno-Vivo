#include <iostream>
#include "Tipos.h"

using namespace std;

const int MAX_PARIDAD = 1000;
// ackermann(3, 3) ya hace miles de llamadas; con m = 4 y n >= 1, miles de millones.
// Si cambian los topes, cambiar los mensajes.
const int MAX_M = 3;
const int MAX_N = 3;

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
    int numero = 0;
    if (!leerEntero("Numero para par o impar (0 a 1000): ", 0, MAX_PARIDAD, numero)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    if (esPar(numero)) {
        cout << numero << " es par." << endl;
    } else {
        cout << numero << " es impar." << endl;
    }

    int m = 0;
    int n = 0;
    if (!leerEntero("m de Ackermann (0 a 3): ", 0, MAX_M, m) ||
        !leerEntero("n de Ackermann (0 a 3): ", 0, MAX_N, n)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    cout << "ackermann(" << m << ", " << n << ") = " << ackermann(m, n) << endl;
    return 0;
}
