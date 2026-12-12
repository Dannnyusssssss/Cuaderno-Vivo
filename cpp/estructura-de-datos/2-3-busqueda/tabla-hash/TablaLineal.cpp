#include "TablaLineal.h"
#include <iostream>

using namespace std;

TablaLineal::TablaLineal(int tam) {
    m = tam;
    tabla = new int[m];
    for (int i = 0; i < m; i++)
        *(tabla + i) = -1;                            // tabla[i] = -1;
}

TablaLineal::~TablaLineal() {
    delete[] tabla;
}

int TablaLineal::hash(int x) const {
    return x % m;
}

bool TablaLineal::insertar(int x) {
    int pos = hash(x);
    for (int k = 0; k < m; k++) {
        if (*(tabla + pos) == -1) {                   // tabla[pos] == -1
            *(tabla + pos) = x;                       // tabla[pos] = x;
            return true;
        }
        pos = (pos + 1) % m;
    }
    return false;
}

int TablaLineal::buscar(int x) const {
    int pos = hash(x);
    for (int k = 0; k < m; k++) {
        if (*(tabla + pos) == -1)                     // tabla[pos] == -1
            return -1;
        if (*(tabla + pos) == x)                      // tabla[pos] == x
            return pos;
        pos = (pos + 1) % m;
    }
    return -1;
}

void TablaLineal::mostrar() const {
    for (int i = 0; i < m; i++) {
        cout << i << ": ";
        if (*(tabla + i) == -1)                       // tabla[i] == -1
            cout << "-";
        else
            cout << *(tabla + i);                     // tabla[i]
        cout << endl;
    }
}
