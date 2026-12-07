#include <iostream>
#include "Polinomio.h"

using namespace std;

// Pide un entero entre minimo y maximo hasta que se escriba uno valido.
// Devuelve false si se acaba la entrada.
bool leerEnRango(const char* mensaje, int minimo, int maximo, int& valor) {
    while (true) {
        cout << mensaje;
        if (cin >> valor) {
            if (valor >= minimo && valor <= maximo) {
                return true;
            }
            cout << "Fuera de rango: escribe un numero de " << minimo << " a " << maximo << "."
                 << endl;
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

// Lee la cantidad de terminos y cada termino, y los agrega al polinomio.
// Devuelve false si se acaba la entrada.
bool leerPolinomio(const char* nombre, Polinomio& p) {
    int cantidad = 0;
    cout << "Polinomio " << nombre << endl;
    if (!leerEnRango("Cuantos terminos (0 a 8): ", 0, 8, cantidad)) {
        return false;
    }
    for (int i = 0; i < cantidad; i++) {
        int coef = 0;
        int exp = 0;
        if (!leerEnRango("Coeficiente (-99 a 99): ", -99, 99, coef) ||
            !leerEnRango("Exponente (0 a 6): ", 0, 6, exp)) {
            return false;
        }
        p.agregarTermino(coef, exp);
    }
    return true;
}

int main() {
    Polinomio p;
    Polinomio q;
    if (!leerPolinomio("P", p) || !leerPolinomio("Q", q)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    cout << "P = ";
    p.mostrar();
    cout << "Q = ";
    q.mostrar();

    // sumar devuelve un Polinomio por valor (constructor de copia) y operator= lo copia en suma.
    Polinomio suma;
    suma = p.sumar(q);
    cout << "P + Q = ";
    suma.mostrar();

    int x = 0;
    if (!leerEnRango("Valor de x (-5 a 5): ", -5, 5, x)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    cout << "P(" << x << ") = " << p.evaluar(x) << endl;
    cout << "Q(" << x << ") = " << q.evaluar(x) << endl;
    cout << "(P + Q)(" << x << ") = " << suma.evaluar(x) << endl;
    // Los destructores de p, q y suma liberan sus terminos.
    return 0;
}
