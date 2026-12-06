#include <iostream>
#include "Vector.h"

using namespace std;

// Si cambia, cambiar tambien los mensajes "1 a 10".
const int MAX_CANTIDAD = 10;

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

int main() {
    int n = 0;
    while (true) {
        if (!leerEntero("Cuantos valores (1 a 10): ", n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (n >= 1 && n <= MAX_CANTIDAD) {
            break;
        }
        cout << "Fuera de rango: van de 1 a 10." << endl;
    }

    // El objeto vive en la pila de main; sus elementos, en un bloque del heap.
    Vector<int> v;
    cout << "Al crear: cantidad " << v.getCantidad() << ", capacidad " << v.getCapacidad() << endl;
    for (int i = 0; i < n; i++) {
        int valor = 0;
        if (!leerEntero("Valor: ", valor)) {
            // Al salir de main, el destructor de v libera su bloque.
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        v.agregar(valor);
        cout << "Agregado: cantidad " << v.getCantidad() << ", capacidad " << v.getCapacidad() << endl;
    }
    cout << endl << "Vector: ";
    v.mostrar();

    // Constructor de copia: copia nace con su propio bloque.
    Vector<int> copia = v;
    copia.asignar(0, 0);
    cout << "Copia con el primero en 0: ";
    copia.mostrar();
    cout << "Original igual: ";
    v.mostrar();

    // Asignacion: otro ya existe, asi que se usa operator=.
    Vector<int> otro;
    otro = copia;
    otro.agregar(99);
    cout << "Otro, copia de la copia con 99 al final: ";
    otro.mostrar();

    // Autoasignacion a traves de una referencia: el if de operator= la detecta.
    Vector<int>& mismo = otro;
    otro = mismo;
    cout << "Otro despues de asignarse a si mismo: ";
    otro.mostrar();

    // Al terminar main corren los tres destructores: tres bloques vivos, tres delete[].
    return 0;
}
