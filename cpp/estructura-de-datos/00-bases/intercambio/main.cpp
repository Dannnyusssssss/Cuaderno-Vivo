#include <iostream>
#include "Intercambio.h"

using namespace std;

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

// Muestra los dos valores despues de un paso.
void mostrar(const char* paso, int x, int y) {
    cout << paso << ": x = " << x << ", y = " << y << endl;
}

int main() {
    int x = 0;
    int y = 0;
    if (!leerEntero("Valor de x: ", x) || !leerEntero("Valor de y: ", y)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    cout << endl;
    mostrar("Al inicio", x, y);
    cout << "Cada funcion empieza con los valores leidos." << endl;

    // Por valor: la funcion recibe copias; xv e yv siguen igual.
    int xv = x;
    int yv = y;
    intercambiarValor(xv, yv);
    mostrar("Despues de intercambiarValor", xv, yv);

    // Por referencia: la funcion trabaja sobre xr e yr mismas.
    int xr = x;
    int yr = y;
    intercambiarReferencia(xr, yr);
    mostrar("Despues de intercambiarReferencia", xr, yr);

    // Por puntero: se pasan las direcciones de xp e yp.
    int xp = x;
    int yp = y;
    intercambiarPuntero(&xp, &yp);
    mostrar("Despues de intercambiarPuntero", xp, yp);

    return 0;
}
