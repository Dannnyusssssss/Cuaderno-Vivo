#include <iostream>
#include "Hanoi.h"

using namespace std;

// Con 6 discos ya son 63 movimientos. Si cambia, cambiar los mensajes.
const int MAX_DISCOS = 6;

// Pide los discos (1 a MAX_DISCOS) hasta que se escriba un numero valido. Devuelve false si se acaba la entrada.
bool leerDiscos(int& discos) {
    while (true) {
        cout << "Cuantos discos (1 a 6): ";
        if (cin >> discos) {
            if (discos >= 1 && discos <= MAX_DISCOS) {
                return true;
            }
            cout << "Fuera de rango: va de 1 a 6." << endl;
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
    int discos = 0;
    if (!leerDiscos(discos)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    cout << endl;
    // Todos empiezan en A y deben terminar en C; B es el auxiliar.
    int movimientos = hanoi(discos, 'A', 'C', 'B');
    cout << "Movimientos en total: " << movimientos << endl;
    return 0;
}
