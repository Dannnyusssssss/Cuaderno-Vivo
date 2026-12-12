#include <iostream>
#include <fstream>
#include "Mezcla.h"

using namespace std;

bool Mezcla::escribirF(const int* a, int n) {
    ofstream f("F.txt");                          // abrir para escribir vacía el archivo
    for (int i = 0; i < n; i++) {
        f << *(a + i) << " ";                     // a[i]
    }
    return static_cast<bool>(f);                  // false si no se abrió o falló al escribir
}

void Mezcla::mostrarF() const {
    ifstream f("F.txt");
    int x = 0;
    bool primero = true;
    while (f >> x) {
        if (!primero) {
            cout << " ";
        }
        cout << x;
        primero = false;
    }
    cout << endl;
}

int Mezcla::directa(int n) {
    int pasadas = 0;
    for (int t = 1; t < n; t *= 2) {
        repartirDirecta(t);
        mezclarDirecta(t);
        pasadas++;
        cout << "Pasada " << pasadas << " (tramos de " << 2 * t << "): ";
        mostrarF();
    }
    return pasadas;
}

void Mezcla::repartirDirecta(int t) {
    ifstream f("F.txt");
    ofstream f1("F1.txt");
    ofstream f2("F2.txt");
    int x = 0;
    int i = 0;                                    // posición del valor en F
    while (f >> x) {
        if ((i / t) % 2 == 0) {                   // tramos 0, 2, 4... a F1
            f1 << x << " ";
        } else {                                  // tramos 1, 3, 5... a F2
            f2 << x << " ";
        }
        i++;
    }
}

void Mezcla::mezclarDirecta(int t) {
    ifstream f1("F1.txt");
    ifstream f2("F2.txt");
    ofstream f("F.txt");
    int a = 0;
    int b = 0;
    bool hayA = static_cast<bool>(f1 >> a);       // ¿se pudo leer un valor de F1?
    bool hayB = static_cast<bool>(f2 >> b);
    while (hayA || hayB) {
        int i = 0;                                // cuántos van del tramo de F1
        int j = 0;                                // y del tramo de F2
        while (hayA && hayB && i < t && j < t) {
            if (a <= b) {
                f << a << " ";
                i++;
                hayA = static_cast<bool>(f1 >> a);
            } else {
                f << b << " ";
                j++;
                hayB = static_cast<bool>(f2 >> b);
            }
        }
        while (hayA && i < t) {                   // lo que queda del tramo de F1
            f << a << " ";
            i++;
            hayA = static_cast<bool>(f1 >> a);
        }
        while (hayB && j < t) {                   // lo que queda del tramo de F2
            f << b << " ";
            j++;
            hayB = static_cast<bool>(f2 >> b);
        }
    }
}

int Mezcla::natural() {
    int pasadas = 0;
    int tramos = 0;
    do {
        repartirNatural();
        tramos = mezclarNatural();
        pasadas++;
        cout << "Pasada " << pasadas << " (" << tramos << (tramos == 1 ? " tramo" : " tramos")
             << "): ";
        mostrarF();
    } while (tramos > 1);
    return pasadas;
}

void Mezcla::repartirNatural() {
    ifstream f("F.txt");
    ofstream f1("F1.txt");
    ofstream f2("F2.txt");
    int x = 0;
    int anterior = 0;
    bool primero = true;
    bool aF1 = true;
    while (f >> x) {
        if (!primero && x < anterior) {           // bajó: empieza otro tramo
            aF1 = !aF1;
        }
        if (aF1) {
            f1 << x << " ";
        } else {
            f2 << x << " ";
        }
        anterior = x;
        primero = false;
    }
}

int Mezcla::mezclarNatural() {
    ifstream f1("F1.txt");
    ifstream f2("F2.txt");
    ofstream f("F.txt");
    int a = 0;
    int b = 0;
    bool hayA = static_cast<bool>(f1 >> a);
    bool hayB = static_cast<bool>(f2 >> b);
    int tramos = 0;
    while (hayA || hayB) {
        tramos++;
        bool finA = !hayA;                        // ¿terminó el tramo de F1?
        bool finB = !hayB;
        while (!finA && !finB) {
            if (a <= b) {
                f << a << " ";
                int anterior = a;
                hayA = static_cast<bool>(f1 >> a);
                finA = !hayA || a < anterior;     // se acabó F1 o el valor bajó
            } else {
                f << b << " ";
                int anterior = b;
                hayB = static_cast<bool>(f2 >> b);
                finB = !hayB || b < anterior;
            }
        }
        while (!finA) {                           // lo que queda del tramo de F1
            f << a << " ";
            int anterior = a;
            hayA = static_cast<bool>(f1 >> a);
            finA = !hayA || a < anterior;
        }
        while (!finB) {                           // lo que queda del tramo de F2
            f << b << " ";
            int anterior = b;
            hayB = static_cast<bool>(f2 >> b);
            finB = !hayB || b < anterior;
        }
    }
    return tramos;
}
