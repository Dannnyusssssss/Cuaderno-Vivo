#include <iostream>
#include "Ordenamiento.h"

using namespace std;

// Los mismos topes que el simulador de la pagina, para probar las mismas listas.
const int MAX_ELEMENTOS = 10;
const int MAX_ELEMENTOS_DISTRIBUCION = 12;
const int MAX_VALOR = 99;
const int RANGO_DISTRIBUCION = 10;
const int MAX_VALOR_RADIX = 999;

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

// Como leerEntero, pero vuelve a pedir el dato hasta que este entre minimo y maximo.
// Si numero > 0, lo escribe despues del mensaje: "Elemento 3 (0 a 99): ".
bool leerEnRango(const char* mensaje, int numero, int minimo, int maximo, int& valor) {
    while (true) {
        cout << mensaje;
        if (numero > 0) {
            cout << " " << numero;
        }
        cout << " (" << minimo << " a " << maximo << "): ";
        if (cin >> valor) {
            if (valor >= minimo && valor <= maximo) {
                return true;
            }
            cout << "Fuera de rango." << endl;
        } else {
            if (cin.eof()) {
                return false;
            }
            cout << "Entrada invalida: escribe un numero entero." << endl;
            cin.clear();
            cin.ignore(10000, '\n');
        }
    }
}

// Escribe el arreglo en una linea, separado por espacios.
void imprimir(int* a, int n) {
    for (int i = 0; i < n; i++) {
        if (i > 0) {
            cout << " ";
        }
        cout << *(a + i);                         // a[i]
    }
    cout << endl;
}

// Nombre del algoritmo de cada opcion del menu (1 a 6).
const char* nombreDe(int opcion) {
    switch (opcion) {
    case 1:
        return "Intercambio";
    case 2:
        return "Burbuja";
    case 3:
        return "Quicksort";
    case 4:
        return "Shellsort";
    case 5:
        return "Distribucion";
    default:
        return "Radix";
    }
}

// Ordena el arreglo con el algoritmo de la opcion (1 a 6).
void ordenar(int opcion, int* a, int n) {
    Ordenamiento o;
    switch (opcion) {
    case 1:
        o.intercambio(a, n);
        break;
    case 2:
        o.burbuja(a, n);
        break;
    case 3:
        o.quicksort(a, 0, n - 1);
        break;
    case 4:
        o.shellsort(a, n);
        break;
    case 5:
        o.distribucion(a, n, RANGO_DISTRIBUCION);
        break;
    default:
        o.radix(a, n);
    }
}

// Lee la lista y la muestra antes y despues de ordenarla con el algoritmo de la opcion.
// Devuelve false si se acaba la entrada.
bool probar(int opcion) {
    int maxN = MAX_ELEMENTOS;
    int maxValor = MAX_VALOR;
    // distribucion usa cada valor como numero de cubeta; radix no admite negativos.
    if (opcion == 5) {
        maxN = MAX_ELEMENTOS_DISTRIBUCION;
        maxValor = RANGO_DISTRIBUCION - 1;
    } else if (opcion == 6) {
        maxValor = MAX_VALOR_RADIX;
    }
    cout << "Algoritmo: " << nombreDe(opcion) << endl;
    int n = 0;
    if (!leerEnRango("Cantidad de elementos", 0, 1, maxN, n)) {
        return false;
    }
    int* a = new int[n];
    for (int i = 0; i < n; i++) {
        if (!leerEnRango("Elemento", i + 1, 0, maxValor, *(a + i))) {  // a[i]
            delete[] a;
            return false;
        }
    }
    cout << "Antes:   ";
    imprimir(a, n);
    ordenar(opcion, a, n);
    cout << "Despues: ";
    imprimir(a, n);
    delete[] a;
    return true;
}

int main() {
    int opcion = -1;
    do {
        cout << endl
             << "1. Intercambio  2. Burbuja  3. Quicksort  4. Shellsort  5. Distribucion  "
             << "6. Radix  0. Salir" << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
        case 6:
            if (!probar(opcion)) {
                cout << endl << "No hay mas datos." << endl;
                return 0;
            }
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion invalida: elige de 0 a 6." << endl;
            break;
        }
    } while (opcion != 0);
    return 0;
}
