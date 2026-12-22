#include <iostream>

using namespace std;

// Ejemplo de la teoria de 3.2.2: contar cuantas veces corre el cuerpo de un for.
int main() {
    int n = 4;
    int ops = 0;
    for (int i = 0; i < n; i++) {
        ops = ops + 1;
    }
    cout << ops << endl;
    return 0;
}
