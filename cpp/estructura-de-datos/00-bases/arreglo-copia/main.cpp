#include <iostream>
#include "Arreglo.h"

using namespace std;

// Si cambia, cambiar tambien los mensajes "1 a 10".
const int MAX_TAM = 10;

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
        if (!leerEntero("Tamano del arreglo (1 a 10): ", n)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (n >= 1 && n <= MAX_TAM) {
            break;
        }
        cout << "Fuera de rango: el tamano va de 1 a 10." << endl;
    }

    // El objeto vive en la pila de main; sus enteros, en el heap.
    Arreglo original(n);
    for (int i = 0; i < n; i++) {
        int valor = 0;
        if (!leerEntero("Valor: ", valor)) {
            // Al salir de main, el destructor de original libera su bloque.
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        original.asignar(i, valor);
    }
    cout << endl << "Original: ";
    original.mostrar();

    // Constructor de copia: copia tiene su propio bloque con los mismos valores.
    Arreglo copia = original;
    int posicion = 0;
    int nuevo = 0;
    while (true) {
        if (!leerEntero("Posicion a cambiar en la copia: ", posicion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (copia.indiceValido(posicion)) {
            break;
        }
        cout << "Fuera de rango: la posicion va de 0 a " << copia.getTam() - 1 << "." << endl;
    }
    cout << "Valor actual en la copia: " << copia.obtener(posicion) << endl;
    if (!leerEntero("Nuevo valor: ", nuevo)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    copia.asignar(posicion, nuevo);
    cout << endl << "Copia cambiada: ";
    copia.mostrar();
    cout << "Original igual: ";
    original.mostrar();

    original.intercambiar(0, n - 1);
    cout << "Original con el primero y el ultimo intercambiados: ";
    original.mostrar();

    // Asignacion: otro ya existe, asi que se usa operator= (no el constructor de copia).
    Arreglo otro(1);
    otro = copia;
    cout << "Otro despues de otro = copia: ";
    otro.mostrar();

    // Autoasignacion a traves de una referencia: el if de operator= la detecta.
    Arreglo& mismo = otro;
    otro = mismo;
    cout << "Otro despues de asignarse a si mismo: ";
    otro.mostrar();

    // Al terminar main se ejecutan los tres destructores: tres bloques, tres delete[].
    return 0;
}
