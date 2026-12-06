#include <iostream>
#include "Fibonacci.h"

using namespace std;

// Con n = 25 la version recursiva ya hace mas de 240000 llamadas. Si cambia, cambiar los mensajes.
const int MAX_N = 25;

// Pide un entero de 0 a MAX_N hasta que se escriba uno valido. Devuelve false si se acaba la entrada.
bool leerN(int& n) {
    while (true) {
        cout << "n (0 a 25, -1 para salir): ";
        if (cin >> n) {
            if (n >= -1 && n <= MAX_N) {
                return true;
            }
            cout << "Fuera de rango: va de 0 a 25, o -1 para salir." << endl;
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
    do {
        if (!leerN(n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (n != -1) {
            int llamadas = 0;
            int vueltas = 0;
            int recursivo = fib(n, llamadas);
            int iterativo = fibIterativo(n, vueltas);
            cout << "fib(" << n << ") recursivo = " << recursivo << " (llamadas: " << llamadas
                 << ")" << endl;
            cout << "fib(" << n << ") iterativo = " << iterativo << " (vueltas del ciclo: "
                 << vueltas << ")" << endl;
        }
    } while (n != -1);
    cout << "Fin." << endl;
    return 0;
}
