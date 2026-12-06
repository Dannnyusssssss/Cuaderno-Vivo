#include <iostream>
#include <string>
#include "Palindromo.h"

using namespace std;

// Si cambia, cambiar tambien el mensaje de palabra larga.
const int MAX_LETRAS = 30;

int main() {
    string palabra;
    do {
        cout << "Palabra sin espacios (fin para salir): ";
        if (!(cin >> palabra)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        if (palabra == "fin") {
            continue;
        }
        int largo = static_cast<int>(palabra.length());
        if (largo > MAX_LETRAS) {
            cout << "Demasiado larga: como maximo 30 letras." << endl;
        } else if (esPalindromo(palabra, 0, largo - 1)) {
            cout << palabra << " es palindromo." << endl;
        } else {
            cout << palabra << " no es palindromo." << endl;
        }
    } while (palabra != "fin");
    cout << "Fin." << endl;
    return 0;
}
