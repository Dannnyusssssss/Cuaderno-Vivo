#include <iostream>
#include <string>
#include "Expresion.h"

using namespace std;

// Pide un entero hasta que se escriba uno valido y descarta el resto de la linea.
// Devuelve false si se acaba la entrada.
bool leerEntero(const char* mensaje, int& valor) {
    while (true) {
        cout << mensaje;
        if (cin >> valor) {
            cin.ignore(10000, '\n');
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

// Lee una linea entera (con sus espacios). Devuelve false si se acaba la entrada.
bool leerLinea(const char* mensaje, string& linea) {
    cout << mensaje << endl;
    if (!getline(cin, linea)) {
        return false;
    }
    // Un archivo escrito en Windows deja un \r al final de cada linea.
    if (linea != "" && linea[linea.length() - 1] == '\r') {
        linea.erase(linea.length() - 1);
    }
    return true;
}

int main() {
    int opcion = -1;
    string texto;
    string error;
    int resultado = 0;
    do {
        cout << endl << "1. Convertir una infija a postfija y prefija  2. Evaluar una postfija  0. Salir"
             << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
        case 1:
            if (!leerLinea("Infija con letras o numeros (hasta 60 caracteres):", texto)) {
                cout << "No hay mas datos." << endl;
                return 0;
            }
            cout << "Infija leida: " << texto << endl;
            if (infijaValida(texto, error)) {
                cout << "Postfija: " << infijaAPostfija(texto) << endl;
                cout << "Prefija: " << infijaAPrefija(texto) << endl;
            } else {
                cout << "Error: " << error << "." << endl;
            }
            break;
        case 2:
            if (!leerLinea("Postfija con numeros separados por espacios (hasta 60 caracteres):", texto)) {
                cout << "No hay mas datos." << endl;
                return 0;
            }
            cout << "Postfija leida: " << texto << endl;
            if (evaluarPostfija(texto, resultado, error)) {
                cout << "Resultado: " << resultado << endl;
            } else {
                cout << "Error: " << error << "." << endl;
            }
            break;
        case 0:
            cout << "Fin." << endl;
            break;
        default:
            cout << "Opcion invalida: elige de 0 a 2." << endl;
        }
    } while (opcion != 0);
    return 0;
}
