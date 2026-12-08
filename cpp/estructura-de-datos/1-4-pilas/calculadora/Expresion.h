#ifndef EXPRESION_H
#define EXPRESION_H

#include <string>

// Topes de una expresion (los mismos que el bloque de la pagina).
const int MAX_CARACTERES = 60;
const int MAX_SIMBOLOS = 30;
const int MAX_ABIERTOS = 10;
const int MAX_PARENTESIS = 30;
const int MAX_VALOR = 999999;
const int MAX_EXPONENTE = 9;

// Revisa que los parentesis ( ) [ ] { } esten balanceados: cada uno se cierra con su
// pareja y en orden. Las letras, los numeros y los operadores se saltan. Si no estan
// balanceados, o hay un caracter que no se admite, deja el motivo en error.
bool balanceados(const std::string& texto, std::string& error);
// Devuelve true si c es uno de los operadores + - * / ^.
bool esOperador(char c);
// Devuelve la prioridad de un operador: ^ vale 3, * y / valen 2, + y - valen 1.
int prioridad(char operador);
// Revisa la infija: letras, numeros de 0 a 999, un operador entre dos operandos (sin menos
// delante) y parentesis ( ) [ ] { } emparejados; si no, deja el motivo en error.
bool infijaValida(const std::string& infija, std::string& error);
// Convierte una infija valida a postfija, con los simbolos separados por un espacio.
std::string infijaAPostfija(const std::string& infija);
// Evalua una postfija de numeros enteros (la division es entera, como con int); si no se
// puede, deja el motivo en error.
bool evaluarPostfija(const std::string& postfija, int& resultado, std::string& error);

#endif
