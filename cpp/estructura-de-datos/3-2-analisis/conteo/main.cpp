#include <iostream>
#include "Conteo.h"

using namespace std;

// Topes de n: la cuenta debe caber en un int y cada opcion terminar en menos de un segundo.
const int MAX_LINEAL = 1000000;
// 2000 * 2000 = 4 000 000 vueltas.
const int MAX_CUADRATICA = 2000;
// 200 * 200 * 200 = 8 000 000 vueltas.
const int MAX_CUBICA = 200;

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

// Escribe cuantas veces corrio el cuerpo: "1 vez" o "8 veces".
void mostrar(const char* funcion, int n, int vueltas) {
    cout << funcion << "(" << n << "): el cuerpo corrio " << vueltas;
    if (vueltas == 1) {
        cout << " vez." << endl;
    } else {
        cout << " veces." << endl;
    }
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. lineal  2. cuadratica  3. mitades  4. nLogN  5. cubica  0. Salir" << endl;
        if (!leerEntero("Opcion (0 a 5): ", 0, 5, opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 0) {
            cout << "Fin." << endl;
            break;
        }
        int maximo = MAX_LINEAL;
        if (opcion == 2) {
            maximo = MAX_CUADRATICA;
        } else if (opcion == 5) {
            maximo = MAX_CUBICA;
        }
        int n = 0;
        cout << "n va de 1 a " << maximo << "." << endl;
        if (!leerEntero("n: ", 1, maximo, n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 1) {
            int vueltas = lineal(n);
            mostrar("lineal", n, vueltas);
        } else if (opcion == 2) {
            int vueltas = cuadratica(n);
            mostrar("cuadratica", n, vueltas);
        } else if (opcion == 3) {
            int vueltas = mitades(n);
            mostrar("mitades", n, vueltas);
        } else if (opcion == 4) {
            int vueltas = nLogN(n);
            mostrar("nLogN", n, vueltas);
        } else {
            int vueltas = cubica(n);
            mostrar("cubica", n, vueltas);
        }
    } while (opcion != 0);
    return 0;
}
