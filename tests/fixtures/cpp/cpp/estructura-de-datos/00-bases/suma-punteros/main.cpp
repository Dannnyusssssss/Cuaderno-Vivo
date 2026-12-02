#include <iostream>
#include "Suma.h"

using namespace std;

int main() {
    int n = 0;
    cout << "Cantidad (1 a 10): ";
    if (!(cin >> n) || n < 1 || n > 10) {
        cout << endl << "Cantidad invalida." << endl;
        return 0;
    }
    int* v = new int[n];
    for (int i = 0; i < n; i++) {
        if (!(cin >> *(v + i))) {               // cin >> v[i]
            *(v + i) = 0;                       // v[i] = 0;
        }
    }
    cout << endl << "Al reves:";
    for (int i = n - 1; i >= 0; i--) {
        cout << " " << *(v + i);                // v[i]
    }
    Suma s;
    cout << endl << "Total: " << s.total(v, n) << endl;
    delete[] v;
    return 0;
}
