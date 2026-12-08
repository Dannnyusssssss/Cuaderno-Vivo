#include <iostream>
#include <string>
#include "Expresion.h"

using namespace std;

// Calcula una infija con numeros en tres pasos, cada uno con su pila: revisa los
// parentesis, la pasa a postfija y evalua la postfija. Se detiene en el primer error.
void calcular(const string& texto) {
    string error;
    if (!balanceados(texto, error)) {
        cout << "Parentesis: " << error << "." << endl;
        return;
    }
    cout << "Parentesis: balanceados." << endl;
    if (!infijaValida(texto, error)) {
        cout << "Error: " << error << "." << endl;
        return;
    }
    string postfija = infijaAPostfija(texto);
    cout << "Postfija: " << postfija << endl;
    int resultado = 0;
    if (evaluarPostfija(postfija, resultado, error)) {
        cout << "Resultado: " << resultado << endl;
    } else {
        cout << "Error: " << error << "." << endl;
    }
}

int main() {
    string texto;
    cout << "Calculadora: parentesis, postfija y resultado con pilas." << endl;
    while (true) {
        cout << endl << "Expresion con numeros de 0 a 999 (hasta 60 caracteres; fin para salir):"
             << endl;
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
        cout << "Expresion leida: " << texto << endl;
        calcular(texto);
    }
}
