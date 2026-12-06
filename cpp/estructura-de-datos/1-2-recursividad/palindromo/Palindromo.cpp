#include <string>
#include "Palindromo.h"

using namespace std;

bool esPalindromo(const string& palabra, int izquierda, int derecha) {
    // Caso base: los extremos se cruzaron o quedo una sola letra.
    if (izquierda >= derecha) {
        return true;
    }
    // Caso base: los extremos son distintos, ya no hace falta seguir.
    if (palabra[izquierda] != palabra[derecha]) {
        return false;
    }
    // Recursion de cola: lo ultimo que hace es llamarse, un paso mas adentro.
    return esPalindromo(palabra, izquierda + 1, derecha - 1);
}
