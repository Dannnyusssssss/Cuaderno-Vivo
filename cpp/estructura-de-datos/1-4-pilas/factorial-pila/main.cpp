#include <iostream>
#include "Factorial.h"

using namespace std;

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
    int n = 0;
    cout << "Factorial con la pila de llamadas y con una pila explicita." << endl;
    do {
        // El 6 del mensaje es MAX_N: si cambia MAX_PILA, cambiar tambien el mensaje.
        if (!leerEntero("n (de 0 a 6; -1 para salir): ", n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (n == -1) {
            cout << "Fin." << endl;
        } else if (n < 0 || n > MAX_N) {
            cout << "n va de 0 a " << MAX_N << ": la pila explicita tiene " << MAX_PILA
                 << " lugares." << endl;
        } else {
            cout << "factorialRecursivo(" << n << ") = " << factorialRecursivo(n) << endl;
            cout << "factorialConPila(" << n << ") = " << factorialConPila(n) << endl;
        }
    } while (n != -1);
    return 0;
}
