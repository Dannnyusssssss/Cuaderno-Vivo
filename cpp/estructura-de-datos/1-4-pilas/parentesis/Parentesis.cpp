#include <string>
#include "Parentesis.h"
#include "Pila.h"

using namespace std;

// static: estas ayudas solo se usan dentro de este archivo.
static bool esAbre(char c) {
    return c == '(' || c == '[' || c == '{';
}

static bool esCierra(char c) {
    return c == ')' || c == ']' || c == '}';
}

// El parentesis que abre al que cierra c: ( para ), [ para ] y { para }.
static char aperturaDe(char c) {
    if (c == ')') {
        return '(';
    }
    if (c == ']') {
        return '[';
    }
    return '{';
}

// Letras, numeros, operadores y espacios se admiten y se saltan.
static bool seSalta(char c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') ||
           c == '+' || c == '-' || c == '*' || c == '/' || c == '^' || c == ' ';
}

bool balanceados(const string& texto, string& error) {
    int n = static_cast<int>(texto.length());
    if (n > MAX_CARACTERES) {
        error = "tiene mas de " + to_string(MAX_CARACTERES) + " caracteres";
        return false;
    }
    Pila<char> pila;
    char cima = ' ';
    int parentesis = 0;
    bool hayAlgo = false;
    for (int i = 0; i < n; i++) {
        char c = texto[i];
        if (c != ' ') {
            hayAlgo = true;
        }
        if (!esAbre(c) && !esCierra(c)) {
            if (!seSalta(c)) {
                error = "el caracter de la posicion " + to_string(i + 1) + " no se admite";
                return false;
            }
            continue;
        }
        parentesis++;
        if (parentesis > MAX_PARENTESIS) {
            error = "tiene mas de " + to_string(MAX_PARENTESIS) + " parentesis";
            return false;
        }
        if (esAbre(c)) {
            // El que abre se apila y espera a su pareja.
            pila.apilar(c);
            if (pila.getCantidad() > MAX_ABIERTOS) {
                error = "tiene mas de " + to_string(MAX_ABIERTOS) + " parentesis abiertos a la vez";
                return false;
            }
        } else if (!pila.desapilar(cima)) {
            // El que cierra necesita algo abierto en la cima...
            error = "'" + string(1, c) + "' (posicion " + to_string(i + 1) +
                    ") cierra y no hay nada abierto";
            return false;
        } else if (cima != aperturaDe(c)) {
            // ... y tiene que ser su pareja: si no, estan cruzados.
            error = "'" + string(1, c) + "' no cierra a '" + string(1, cima) + "': estan cruzados";
            return false;
        }
    }
    if (!hayAlgo) {
        error = "escribe una expresion";
        return false;
    }
    // Al final la pila tiene que quedar vacia: lo que queda, no se cerro.
    if (pila.cima(cima)) {
        error = "falta cerrar '" + string(1, cima) + "'";
        return false;
    }
    return true;
}
