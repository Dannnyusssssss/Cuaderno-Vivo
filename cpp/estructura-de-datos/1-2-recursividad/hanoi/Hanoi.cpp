#include <iostream>
#include "Hanoi.h"

using namespace std;

int hanoi(int n, char origen, char destino, char auxiliar) {
    // Caso base: un solo disco se mueve directo.
    if (n == 1) {
        cout << "Mover disco 1 de " << origen << " a " << destino << endl;
        return 1;
    }
    // Los n - 1 de arriba van al auxiliar; el destino hace de auxiliar.
    int movimientos = hanoi(n - 1, origen, auxiliar, destino);
    // El disco n, que quedo solo, va al destino.
    cout << "Mover disco " << n << " de " << origen << " a " << destino << endl;
    // Los n - 1 van del auxiliar al destino, encima del disco n; el origen hace de auxiliar.
    movimientos = movimientos + 1 + hanoi(n - 1, auxiliar, destino, origen);
    return movimientos;
}
