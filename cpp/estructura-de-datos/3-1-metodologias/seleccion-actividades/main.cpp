#include <cstddef>
#include <iostream>
#include "Actividades.h"

using namespace std;

const int MAX_ACTIVIDADES = 10;
const int ULTIMA_HORA = 24;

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

// Pide el inicio y el fin de las n actividades. Devuelve false si se acaba la entrada.
bool leerActividades(int* inicio, int* fin, int n) {
    for (int i = 0; i < n; i++) {
        cout << "Actividad " << i + 1 << endl;
        if (!leerEntero("  Inicio (0 a 23): ", 0, ULTIMA_HORA - 1, *(inicio + i))) {  // inicio[i]
            return false;
        }
        int desde = *(inicio + i) + 1;                   // inicio[i] + 1
        if (!leerEntero("  Fin (despues del inicio, hasta 24): ", desde, ULTIMA_HORA, *(fin + i))) {  // fin[i]
            return false;
        }
    }
    return true;
}

// Elige las actividades y las muestra en el orden en que se escribieron.
void mostrarEleccion(int* inicio, int* fin, int n) {
    bool* elegida = new bool[n];
    int cuantas = seleccionar(inicio, fin, n, elegida);
    cout << endl << "Caben " << cuantas << " de " << n << ":" << endl;
    for (int i = 0; i < n; i++) {
        if (*(elegida + i)) {                            // elegida[i]
            cout << "  Actividad " << i + 1 << ", de " << *(inicio + i);  // inicio[i]
            cout << " a " << *(fin + i) << endl;         // fin[i]
        }
    }
    delete[] elegida;
}

int main() {
    int opcion = -1;
    do {
        cout << endl << "1. Elegir actividades  0. Salir" << endl;
        if (!leerEntero("Opcion (0 a 1): ", 0, 1, opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (opcion == 0) {
            cout << "Fin." << endl;
            break;
        }
        int n = 0;
        if (!leerEntero("Cuantas actividades (1 a 10): ", 1, MAX_ACTIVIDADES, n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        int* inicio = new int[n];
        int* fin = new int[n];
        bool leido = leerActividades(inicio, fin, n);
        if (leido) {
            mostrarEleccion(inicio, fin, n);
        }
        delete[] inicio;
        delete[] fin;
        inicio = NULL;
        fin = NULL;
        if (!leido) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
    } while (opcion != 0);
    return 0;
}
