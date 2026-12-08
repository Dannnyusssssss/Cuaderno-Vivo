#ifndef PARENTESIS_H
#define PARENTESIS_H

#include <string>

// Topes del texto (los mismos que el bloque de la pagina).
const int MAX_CARACTERES = 60;
const int MAX_PARENTESIS = 30;
const int MAX_ABIERTOS = 10;

// Revisa que los parentesis ( ) [ ] { } esten balanceados: cada uno se cierra con su
// pareja y en orden. Las letras, los numeros y los operadores se saltan. Si no estan
// balanceados, o hay un caracter que no se admite, deja el motivo en error.
bool balanceados(const std::string& texto, std::string& error);

#endif
