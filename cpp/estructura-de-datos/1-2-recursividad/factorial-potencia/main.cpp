#include <iostream>
#include "FactorialPotencia.h"

using namespace std;

// 13! ya no cabe en un int de 32 bits.
const int MAX_FACTORIAL = 12;
// 9 elevado a 9 todavia cabe en un int de 32 bits.
const int MAX_BASE = 9;
const int MAX_EXPONENTE = 9;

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
    int n = 0;
    if (!leerEntero("n para calcular n! (0 a 12): ", 0, MAX_FACTORIAL, n)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    int r = factorial(n);
    cout << n << "! = " << r << endl;

    int base = 0;
    int exponente = 0;
    if (!leerEntero("Base (-9 a 9): ", -MAX_BASE, MAX_BASE, base) ||
        !leerEntero("Exponente (0 a 9): ", 0, MAX_EXPONENTE, exponente)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    int p = potencia(base, exponente);
    cout << base << " elevado a " << exponente << " = " << p << endl;
    return 0;
}
