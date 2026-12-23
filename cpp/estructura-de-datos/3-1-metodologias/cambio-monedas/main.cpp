#include <cstddef>
#include <iostream>
#include "CambioMonedas.h"

using namespace std;

// La exhaustiva crece de forma exponencial: con 30 y las monedas 1, 2 y 5 ya son 13 millones de llamadas.
const int MAX_EXHAUSTIVA = 30;
const int MAX_MONTO = 99;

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

// Crea en el heap uno de los tres conjuntos y deja en k cuantas monedas tiene. Se libera con delete[].
int* crearConjunto(int conjunto, int& k) {
    k = conjunto == 3 ? 4 : 3;
    int* monedas = new int[k];
    *(monedas + 0) = 1;                                  // monedas[0] = 1;
    if (conjunto == 1) {
        *(monedas + 1) = 3;                              // monedas[1] = 3;
        *(monedas + 2) = 4;                              // monedas[2] = 4;
    } else if (conjunto == 2) {
        *(monedas + 1) = 2;                              // monedas[1] = 2;
        *(monedas + 2) = 5;                              // monedas[2] = 5;
    } else {
        *(monedas + 1) = 5;                              // monedas[1] = 5;
        *(monedas + 2) = 10;                             // monedas[2] = 10;
        *(monedas + 3) = 25;                             // monedas[3] = 25;
    }
    return monedas;
}

// Escribe el resultado; llamadas en -1 quiere decir que ese metodo no es recursivo.
void mostrar(const char* metodo, int m, int total, int llamadas) {
    cout << metodo << "(" << m << "): " << total << (total == 1 ? " moneda" : " monedas");
    if (llamadas != -1) {
        cout << ", " << llamadas << (llamadas == 1 ? " llamada" : " llamadas");
    }
    cout << "." << endl;
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. exhaustiva  2. voraz  3. memoizacion  4. dinamica  5. vuelta atras  0. Salir" << endl;
        if (!leerEntero("Opcion (0 a 5): ", 0, 5, opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 0) {
            cout << "Fin." << endl;
            break;
        }
        int conjunto = 0;
        int m = 0;
        int maximo = opcion == 1 ? MAX_EXHAUSTIVA : MAX_MONTO;
        cout << "Monedas: 1) 1 3 4  2) 1 2 5  3) 1 5 10 25" << endl;
        if (!leerEntero("Conjunto (1 a 3): ", 1, 3, conjunto)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        cout << "El monto va de 0 a " << maximo << "." << endl;
        if (!leerEntero("Monto: ", 0, maximo, m)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        int k = 0;
        int* monedas = crearConjunto(conjunto, k);
        int llamadas = 0;
        switch (opcion) {
        case 1: {
            int total = exhaustiva(monedas, k, m, llamadas);
            mostrar("exhaustiva", m, total, llamadas);
            break;
        }
        case 2: {
            int total = voraz(monedas, k, m);
            mostrar("voraz", m, total, -1);
            break;
        }
        case 3: {
            int total = memoizacion(monedas, k, m, llamadas);
            mostrar("memoizacion", m, total, llamadas);
            break;
        }
        case 4: {
            int total = dinamica(monedas, k, m);
            mostrar("dinamica", m, total, -1);
            break;
        }
        default: {
            int total = vueltaAtras(monedas, k, m, llamadas);
            mostrar("vuelta atras", m, total, llamadas);
            break;
        }
        }
        delete[] monedas;
        monedas = NULL;
    } while (opcion != 0);
    return 0;
}
