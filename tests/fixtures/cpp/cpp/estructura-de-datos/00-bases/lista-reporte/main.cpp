#include <iostream>
#include "Lista.h"
#include "Reporte.h"

using namespace std;

int main() {
    int n = 0;
    cout << "Cantidad (0 a 5): ";
    if (!(cin >> n) || n < 0 || n > 5) {
        cout << endl << "Cantidad invalida." << endl;
        return 0;
    }
    Lista lista;
    int valor = 0;
    for (int i = 0; i < n && cin >> valor; i++) {
        lista.insertarAlFrente(valor);
    }
    Reporte reporte;
    cout << endl;
    reporte.mostrar(lista);
    cout << "Suma: " << reporte.suma(lista) << endl;
    return 0;
}
