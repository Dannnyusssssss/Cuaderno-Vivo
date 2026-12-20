#include <iostream>
#include "Recurrencias.h"

using namespace std;

// Binaria y mezcla piden n = 2 elevado a k: 2 elevado a 20 = 1048576.
const int MAX_K = 20;
// 2 elevado a 20, menos 1, movimientos: todavia cabe en un int.
const int MAX_HANOI = 20;
const int MAX_FACTORIAL = 1000;
// tFibonacci hace tantas llamadas como cuenta: con 30, unos 2,7 millones. Con mas, tarda.
const int MAX_FIBONACCI = 30;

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

// Escribe lo que da la recurrencia y lo que da su forma cerrada, y si coinciden.
void comparar(const char* algoritmo, int n, int recurrencia, int cerrada) {
    cout << algoritmo << "(" << n << "): recurrencia " << recurrencia << ", forma cerrada " << cerrada;
    if (recurrencia == cerrada) {
        cout << ". Coinciden." << endl;
    } else {
        cout << ". No coinciden." << endl;
    }
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. binaria  2. mezcla  3. hanoi  4. factorial  5. fibonacci  0. Salir" << endl;
        if (!leerEntero("Opcion (0 a 5): ", 0, 5, opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 0) {
            cout << "Fin." << endl;
            break;
        }
        int n = 0;
        bool leido = false;
        if (opcion <= 2) {
            int k = 0;
            leido = leerEntero("k, para n = 2 elevado a k (0 a 20): ", 0, MAX_K, k);
            n = potenciaDeDos(k);
        } else if (opcion == 3) {
            leido = leerEntero("Discos (1 a 20): ", 1, MAX_HANOI, n);
        } else if (opcion == 4) {
            leido = leerEntero("n (1 a 1000): ", 1, MAX_FACTORIAL, n);
        } else {
            leido = leerEntero("n (0 a 30): ", 0, MAX_FIBONACCI, n);
        }
        if (!leido) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
        case 1:
            comparar("binaria", n, tBinaria(n), cerradaBinaria(n));
            break;
        case 2:
            comparar("mezcla", n, tMezcla(n), cerradaMezcla(n));
            break;
        case 3:
            comparar("hanoi", n, tHanoi(n), cerradaHanoi(n));
            break;
        case 4:
            comparar("factorial", n, tFactorial(n), cerradaFactorial(n));
            break;
        case 5:
            comparar("fibonacci", n, tFibonacci(n), cerradaFibonacci(n));
            break;
        }
    } while (opcion != 0);
    return 0;
}
