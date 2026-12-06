#ifndef CONJUNTO_H
#define CONJUNTO_H

#include <iostream>

// Cuantos elementos caben en cada Conjunto: el arreglo es estatico y no crece.
const int CAPACIDAD_CONJUNTO = 5;

// Un conjunto sin repetidos de hasta CAPACIDAD_CONJUNTO elementos de tipo T, en un
// arreglo estatico que vive dentro del objeto: no usa new ni delete. Por ser una
// plantilla, la clase y sus metodos van enteros en este .h.
template <typename T>
class Conjunto {
private:
    T elementos[CAPACIDAD_CONJUNTO];
    int cantidad;

public:
    // Crea un conjunto vacio.
    Conjunto();
    // Devuelve cuantos elementos tiene.
    int getCantidad() const;
    // Devuelve true si ya no cabe ninguno mas.
    bool estaLleno() const;
    // Devuelve true si valor esta en el conjunto.
    bool contiene(const T& valor) const;
    // Agrega valor al final si no esta y si cabe; devuelve false si no lo agrega.
    bool agregar(const T& valor);
    // Quita valor corriendo los siguientes un lugar; devuelve false si no estaba.
    bool quitar(const T& valor);
    // Muestra los elementos entre llaves: {3, 1, 4}.
    void mostrar() const;
};

template <typename T>
Conjunto<T>::Conjunto() {
    cantidad = 0;
}

template <typename T>
int Conjunto<T>::getCantidad() const {
    return cantidad;
}

template <typename T>
bool Conjunto<T>::estaLleno() const {
    return cantidad == CAPACIDAD_CONJUNTO;
}

template <typename T>
bool Conjunto<T>::contiene(const T& valor) const {
    for (int i = 0; i < cantidad; i++) {
        if (*(elementos + i) == valor) {        // elementos[i] == valor
            return true;
        }
    }
    return false;
}

template <typename T>
bool Conjunto<T>::agregar(const T& valor) {
    if (contiene(valor) || estaLleno()) {
        return false;
    }
    *(elementos + cantidad) = valor;            // elementos[cantidad] = valor;
    cantidad++;
    return true;
}

template <typename T>
bool Conjunto<T>::quitar(const T& valor) {
    for (int i = 0; i < cantidad; i++) {
        if (*(elementos + i) == valor) {        // elementos[i] == valor
            // Los que estan despues se corren un lugar a la izquierda.
            for (int j = i; j < cantidad - 1; j++) {
                *(elementos + j) = *(elementos + j + 1);    // elementos[j] = elementos[j + 1];
            }
            cantidad--;
            return true;
        }
    }
    return false;
}

template <typename T>
void Conjunto<T>::mostrar() const {
    std::cout << "{";
    for (int i = 0; i < cantidad; i++) {
        if (i > 0) {
            std::cout << ", ";
        }
        std::cout << *(elementos + i);          // elementos[i]
    }
    std::cout << "}" << std::endl;
}

#endif
