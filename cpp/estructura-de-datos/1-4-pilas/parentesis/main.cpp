#include <iostream>
#include <string>
#include "Parentesis.h"

using namespace std;

int main() {
    string texto;
    string error;
    cout << "Revisa si los parentesis ( ) [ ] { } estan balanceados." << endl;
    while (true) {
        cout << endl << "Expresion (hasta 60 caracteres; fin para salir):" << endl;
        if (!getline(cin, texto)) {
            cout << "No hay mas datos." << endl;
            return 0;
        }
        // Un archivo escrito en Windows deja un \r al final de cada linea.
        if (texto != "" && texto[texto.length() - 1] == '\r') {
            texto.erase(texto.length() - 1);
        }
        if (texto == "fin") {
            cout << "Fin." << endl;
            return 0;
        }
        cout << "Texto leido: " << texto << endl;
        if (balanceados(texto, error)) {
            cout << "Balanceados." << endl;
        } else {
            cout << "No balanceados: " << error << "." << endl;
        }
    }
}
