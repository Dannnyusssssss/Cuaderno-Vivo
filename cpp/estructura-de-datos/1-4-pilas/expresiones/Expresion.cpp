#include <string>
#include "Expresion.h"
#include "Pila.h"

using namespace std;

// static: estas ayudas solo se usan dentro de este archivo.
static bool esDigito(char c) {
    return c >= '0' && c <= '9';
}

static bool esLetra(char c) {
    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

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

// El simbolo entre comillas y donde esta, para los mensajes: '+' (posicion 4).
static string enPosicion(char c, int i) {
    return "'" + string(1, c) + "' (posicion " + to_string(i + 1) + ")";
}

// Agrega un simbolo a la salida, separado del anterior por un espacio.
static void agregar(string& salida, const string& simbolo) {
    if (salida != "") {
        salida += " ";
    }
    salida += simbolo;
}

// Las cifras de texto desde la posicion desde, como numero: "007" se escribe 7.
static string numero(const string& texto, int desde, int cifras) {
    int valor = 0;
    for (int k = desde; k < desde + cifras; k++) {
        valor = valor * 10 + (texto[k] - '0');
    }
    return to_string(valor);
}

bool esOperador(char c) {
    return c == '+' || c == '-' || c == '*' || c == '/' || c == '^';
}

int prioridad(char operador) {
    if (operador == '^') {
        return 3;
    }
    if (operador == '*' || operador == '/') {
        return 2;
    }
    return 1;
}

bool infijaValida(const string& infija, string& error) {
    int n = static_cast<int>(infija.length());
    if (n > MAX_CARACTERES) {
        error = "tiene mas de " + to_string(MAX_CARACTERES) + " caracteres";
        return false;
    }
    Pila<char> abiertos;
    char abierto = ' ';
    int simbolos = 0;
    // Lo ultimo que se leyo: 'o' operando, '+' operador, '(' abre, ')' cierra, ' ' nada.
    char anterior = ' ';
    int i = 0;
    while (i < n) {
        char c = infija[i];
        if (c == ' ') {
            i++;
            continue;
        }
        simbolos++;
        if (simbolos > MAX_SIMBOLOS) {
            error = "tiene mas de " + to_string(MAX_SIMBOLOS) + " simbolos";
            return false;
        }
        bool esperaOperando = anterior == ' ' || anterior == '+' || anterior == '(';
        if (esDigito(c) || esLetra(c)) {
            if (!esperaOperando) {
                error = "falta un operador antes de " + enPosicion(c, i);
                return false;
            }
            if (esDigito(c)) {
                int desde = i;
                while (i < n && esDigito(infija[i])) {
                    i++;
                }
                if (i - desde > 3) {
                    error = "el numero de la posicion " + to_string(desde + 1) +
                            " tiene mas de 3 cifras (van de 0 a 999)";
                    return false;
                }
                anterior = 'o';
                continue;
            }
            anterior = 'o';
        } else if (esOperador(c)) {
            if (esperaOperando) {
                error = "falta un operando antes de " + enPosicion(c, i);
                if (c == '-') {
                    error += ": sin menos delante de un numero, escribe (0 - 5)";
                }
                return false;
            }
            anterior = '+';
        } else if (esAbre(c)) {
            if (!esperaOperando) {
                error = "falta un operador antes de " + enPosicion(c, i);
                return false;
            }
            abiertos.apilar(c);
            if (abiertos.getCantidad() > MAX_ABIERTOS) {
                error = "tiene mas de " + to_string(MAX_ABIERTOS) + " parentesis abiertos a la vez";
                return false;
            }
            anterior = '(';
        } else if (esCierra(c)) {
            if (esperaOperando) {
                error = "falta un operando antes de " + enPosicion(c, i);
                return false;
            }
            if (!abiertos.desapilar(abierto)) {
                error = enPosicion(c, i) + " cierra y no hay nada abierto";
                return false;
            }
            if (abierto != aperturaDe(c)) {
                error = enPosicion(c, i) + " no cierra a '" + string(1, abierto) + "'";
                return false;
            }
            anterior = ')';
        } else {
            error = "el caracter de la posicion " + to_string(i + 1) + " no se admite";
            return false;
        }
        i++;
    }
    if (anterior == ' ') {
        error = "escribe una expresion";
        return false;
    }
    if (anterior == '+' || anterior == '(') {
        error = "falta un operando al final";
        return false;
    }
    if (abiertos.cima(abierto)) {
        error = "falta cerrar '" + string(1, abierto) + "'";
        return false;
    }
    return true;
}

string infijaAPostfija(const string& infija) {
    Pila<char> pila;
    string salida = "";
    char cima = ' ';
    int n = static_cast<int>(infija.length());
    int i = 0;
    while (i < n) {
        char c = infija[i];
        if (esDigito(c)) {
            // Un numero son sus cifras seguidas: va entero a la salida.
            int desde = i;
            while (i < n && esDigito(infija[i])) {
                i++;
            }
            agregar(salida, numero(infija, desde, i - desde));
            continue;
        }
        if (esLetra(c)) {
            agregar(salida, string(1, c));
        } else if (esAbre(c)) {
            pila.apilar(c);
        } else if (esCierra(c)) {
            // Salen los operadores hasta su pareja, que se descarta.
            while (pila.desapilar(cima) && cima != aperturaDe(c)) {
                agregar(salida, string(1, cima));
            }
        } else if (esOperador(c)) {
            // Salen los de mas prioridad y los de igual prioridad, salvo con ^,
            // que se asocia por la derecha: a ^ b ^ c es a ^ (b ^ c).
            while (pila.cima(cima) && esOperador(cima) &&
                   (prioridad(cima) > prioridad(c) ||
                    (prioridad(cima) == prioridad(c) && c != '^'))) {
                pila.desapilar(cima);
                agregar(salida, string(1, cima));
            }
            pila.apilar(c);
        }
        i++;
    }
    // Al final sale lo que queda en la pila, de la cima al fondo.
    while (pila.desapilar(cima)) {
        agregar(salida, string(1, cima));
    }
    return salida;
}

string infijaAPrefija(const string& infija) {
    Pila<char> pila;
    // Los simbolos salen al reves: se guardan en otra pila y al final se sacan ya invertidos.
    Pila<string> salida;
    char cima = ' ';
    int i = static_cast<int>(infija.length()) - 1;
    while (i >= 0) {
        char c = infija[i];
        if (esDigito(c)) {
            // Al leer al reves, el numero se recorre desde su ultima cifra.
            int hasta = i;
            while (i >= 0 && esDigito(infija[i])) {
                i--;
            }
            salida.apilar(numero(infija, i + 1, hasta - i));
            continue;
        }
        if (esLetra(c)) {
            salida.apilar(string(1, c));
        } else if (esCierra(c)) {
            // Al leer al reves, el que cierra hace de apertura.
            pila.apilar(aperturaDe(c));
        } else if (esAbre(c)) {
            // Y el que abre hace de cierre: salen los operadores hasta su pareja.
            while (pila.desapilar(cima) && cima != c) {
                salida.apilar(string(1, cima));
            }
        } else if (esOperador(c)) {
            // Al reves, con igual prioridad solo sale el ^.
            while (pila.cima(cima) && esOperador(cima) &&
                   (prioridad(cima) > prioridad(c) ||
                    (prioridad(cima) == prioridad(c) && c == '^'))) {
                pila.desapilar(cima);
                salida.apilar(string(1, cima));
            }
            pila.apilar(c);
        }
        i--;
    }
    while (pila.desapilar(cima)) {
        salida.apilar(string(1, cima));
    }
    // Se invierte la salida: lo ultimo que salio va primero.
    string prefija = "";
    string simbolo = "";
    while (salida.desapilar(simbolo)) {
        agregar(prefija, simbolo);
    }
    return prefija;
}

// Hace a o b como con int (la division trunca hacia cero). Falla con division entre cero,
// un exponente fuera de 0..MAX_EXPONENTE o un resultado que pasa de MAX_VALOR.
static bool operar(int a, char o, int b, int& resultado, string& error) {
    // long long: a * b puede pasar del rango de int antes de revisar el tope.
    long long cuenta = 0;
    if (o == '+') {
        cuenta = static_cast<long long>(a) + b;
    } else if (o == '-') {
        cuenta = static_cast<long long>(a) - b;
    } else if (o == '*') {
        cuenta = static_cast<long long>(a) * b;
    } else if (o == '/') {
        if (b == 0) {
            error = "no se puede dividir entre cero";
            return false;
        }
        cuenta = a / b;
    } else {
        if (b < 0 || b > MAX_EXPONENTE) {
            error = "el exponente va de 0 a " + to_string(MAX_EXPONENTE);
            return false;
        }
        cuenta = 1;
        for (int k = 0; k < b && cuenta <= MAX_VALOR && cuenta >= -MAX_VALOR; k++) {
            cuenta = cuenta * a;
        }
    }
    if (cuenta > MAX_VALOR || cuenta < -MAX_VALOR) {
        error = to_string(a) + " " + string(1, o) + " " + to_string(b) + " pasa de " +
                to_string(MAX_VALOR);
        return false;
    }
    resultado = static_cast<int>(cuenta);
    return true;
}

bool evaluarPostfija(const string& postfija, int& resultado, string& error) {
    int n = static_cast<int>(postfija.length());
    if (n > MAX_CARACTERES) {
        error = "la postfija tiene mas de " + to_string(MAX_CARACTERES) + " caracteres";
        return false;
    }
    Pila<int> pila;
    int simbolos = 0;
    int i = 0;
    while (i < n) {
        char c = postfija[i];
        if (c == ' ') {
            i++;
            continue;
        }
        simbolos++;
        if (simbolos > MAX_SIMBOLOS) {
            error = "tiene mas de " + to_string(MAX_SIMBOLOS) + " simbolos";
            return false;
        }
        if (esDigito(c)) {
            // Un numero se apila entero; sus cifras se juntan de izquierda a derecha.
            int desde = i;
            int valor = 0;
            while (i < n && esDigito(postfija[i]) && i - desde < 3) {
                valor = valor * 10 + (postfija[i] - '0');
                i++;
            }
            if (i < n && esDigito(postfija[i])) {
                error = "el numero de la posicion " + to_string(desde + 1) +
                        " tiene mas de 3 cifras (van de 0 a 999)";
                return false;
            }
            pila.apilar(valor);
            continue;
        }
        if (!esOperador(c)) {
            error = enPosicion(c, i) + " no es un numero ni un operador";
            return false;
        }
        // El primero que sale es el de la derecha: b; despues, a.
        int b = 0;
        int a = 0;
        if (!pila.desapilar(b) || !pila.desapilar(a)) {
            error = enPosicion(c, i) + " necesita dos numeros: falta un numero antes";
            return false;
        }
        int valor = 0;
        if (!operar(a, c, b, valor, error)) {
            return false;
        }
        pila.apilar(valor);
        i++;
    }
    if (pila.getCantidad() == 0) {
        error = "escribe una expresion";
        return false;
    }
    if (pila.getCantidad() > 1) {
        error = "sobran numeros: falta un operador";
        return false;
    }
    pila.desapilar(resultado);
    return true;
}
