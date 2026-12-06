#include <iostream>
#include "Fraccion.h"

using namespace std;

// Si cambia, cambiar tambien el mensaje de fuera de rango.
const int MAX_VALOR = 999;

// Pide una fraccion hasta que se escriba una valida. Devuelve false si se acaba la entrada.
bool leerFraccion(const char* mensaje, Fraccion& f) {
    while (true) {
        cout << mensaje;
        if (cin >> f) {
            if (f.getNum() >= -MAX_VALOR && f.getNum() <= MAX_VALOR && f.getDen() <= MAX_VALOR) {
                return true;
            }
            cout << "Fuera de rango: numerador de -999 a 999 y denominador hasta 999." << endl;
            continue;
        }
        if (cin.eof()) {
            return false;
        }
        cout << "Entrada invalida: escribe numerador/denominador, con denominador distinto de 0."
             << endl;
        cin.clear();
        cin.ignore(10000, '\n');
    }
}

int main() {
    Fraccion a;
    Fraccion b;
    if (!leerFraccion("Primera fraccion (ej. 1/2): ", a)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    if (!leerFraccion("Segunda fraccion (ej. 3/4): ", b)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    cout << endl;

    // a + b es lo mismo que a.operator+(b): this apunta a a y otra es b.
    Fraccion suma = a + b;
    cout << a << " + " << b << " = " << suma << endl;
    Fraccion resta = a - b;
    cout << a << " - " << b << " = " << resta << endl;
    Fraccion producto = a * b;
    cout << a << " * " << b << " = " << producto << endl;

    // Dividir entre 0/1 dejaria el denominador en 0: se comprueba antes.
    if (b == Fraccion()) {
        cout << a << " / " << b << ": no se puede dividir entre 0." << endl;
    } else {
        Fraccion cociente = a / b;
        cout << a << " / " << b << " = " << cociente << endl;
    }

    if (a == b) {
        cout << a << " y " << b << " son iguales." << endl;
    } else {
        cout << a << " y " << b << " son distintas." << endl;
    }
    return 0;
}
