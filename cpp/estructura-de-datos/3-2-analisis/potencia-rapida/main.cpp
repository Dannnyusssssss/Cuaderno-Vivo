#include <iostream>
#include "Potencia.h"

using namespace std;

// Con base de -9 a 9, 9 elevado a 19 todavia cabe en un long long; 9 elevado a 20, no.
const int MAX_BASE = 9;
const int MAX_EXPONENTE = 19;
// Con base 1 el resultado siempre es 1: sirve para contar con exponentes grandes.
const int MAX_EXPONENTE_CONTAR = 1000000;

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

// Escribe cuantas multiplicaciones hizo una de las dos, en singular si fue una.
void escribirCuenta(const char* nombre, long long resultado, int mult) {
    cout << nombre << resultado << ", " << mult;
    if (mult == 1) {
        cout << " multiplicacion" << endl;
    } else {
        cout << " multiplicaciones" << endl;
    }
}

// Calcula con las dos y escribe el resultado y las multiplicaciones de cada una.
void comparar(long long b, int e) {
    int multLenta = 0;
    int multRapida = 0;
    long long lenta = potenciaLenta(b, e, multLenta);
    long long rapida = potenciaRapida(b, e, multRapida);
    // Una base negativa va entre parentesis: -3^4 se leeria como -(3^4).
    if (b < 0) {
        cout << "(" << b << ")^" << e << " = " << rapida << endl;
    } else {
        cout << b << "^" << e << " = " << rapida << endl;
    }
    escribirCuenta("  lenta:  ", lenta, multLenta);
    escribirCuenta("  rapida: ", rapida, multRapida);
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. Calcular b^e  2. Contar con base 1  0. Salir" << endl;
        if (!leerEntero("Opcion (0 a 2): ", 0, 2, opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 1) {
            int b = 0;
            int e = 0;
            if (!leerEntero("Base (-9 a 9): ", -MAX_BASE, MAX_BASE, b) ||
                !leerEntero("Exponente (0 a 19): ", 0, MAX_EXPONENTE, e)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            comparar(b, e);
        } else if (opcion == 2) {
            int e = 0;
            if (!leerEntero("Exponente (0 a 1000000): ", 0, MAX_EXPONENTE_CONTAR, e)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            comparar(1, e);
        } else {
            cout << "Fin." << endl;
        }
    } while (opcion != 0);
    return 0;
}
