#include <iostream>
#include "Arreglo.h"

using namespace std;

Arreglo::Arreglo(int n) {
    tam = n;
    datos = new int[tam];
    // new[] no limpia el bloque: se pone todo en 0 para no leer basura.
    for (int i = 0; i < tam; i++) {
        *(datos + i) = 0;                       // datos[i] = 0;
    }
}

Arreglo::Arreglo(const Arreglo& otro) {
    tam = otro.tam;
    // Un bloque propio: si solo se copiara el puntero, los dos objetos
    // compartirian el bloque y lo liberarian dos veces.
    datos = new int[tam];
    for (int i = 0; i < tam; i++) {
        *(datos + i) = *(otro.datos + i);       // datos[i] = otro.datos[i];
    }
}

Arreglo& Arreglo::operator=(const Arreglo& otro) {
    // a = a: no hay nada que copiar. Con este orden (copiar y despues liberar)
    // funcionaria igual sin el if, solo copiaria en balde; si se liberara
    // primero, a = a borraria sus propios datos antes de copiarlos.
    if (this == &otro) {
        return *this;
    }
    // Primero se copia en un bloque nuevo y despues se libera el anterior.
    int* nuevo = new int[otro.tam];
    for (int i = 0; i < otro.tam; i++) {
        *(nuevo + i) = *(otro.datos + i);       // nuevo[i] = otro.datos[i];
    }
    delete[] datos;
    datos = nuevo;
    tam = otro.tam;
    return *this;
}

Arreglo::~Arreglo() {
    // Con corchetes, porque el bloque se creo con new[].
    delete[] datos;
}

int Arreglo::getTam() const {
    return tam;
}

bool Arreglo::indiceValido(int indice) const {
    return indice >= 0 && indice < tam;
}

void Arreglo::asignar(int indice, int valor) {
    *(datos + indice) = valor;                  // datos[indice] = valor;
}

int Arreglo::obtener(int indice) const {
    return *(datos + indice);                   // return datos[indice];
}

void Arreglo::intercambiar(int i, int j) {
    int aux = *(datos + i);                     // int aux = datos[i];
    *(datos + i) = *(datos + j);                // datos[i] = datos[j];
    *(datos + j) = aux;                         // datos[j] = aux;
}

void Arreglo::mostrar() const {
    for (int i = 0; i < tam; i++) {
        if (i > 0) {
            cout << " ";
        }
        cout << *(datos + i);                   // datos[i]
    }
    cout << endl;
}
