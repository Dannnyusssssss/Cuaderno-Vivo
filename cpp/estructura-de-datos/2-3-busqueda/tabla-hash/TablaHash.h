#ifndef TABLAHASH_H
#define TABLAHASH_H

#include "Nodo.h"

// Tabla hash con encadenamiento: cada casilla es la cabeza de una lista de
// nodos con las claves que caen en ella. Las claves son enteros >= 0.
class TablaHash {
private:
    Nodo** tabla;
    int m;
    // Devuelve la casilla de la clave: el residuo de dividirla entre m.
    int hash(int x) const;

public:
    // Crea una tabla de tam casillas, todas vacias (cabeza en NULL).
    TablaHash(int tam);
    // Libera todos los nodos de todas las listas y el arreglo de cabezas.
    ~TablaHash();
    // Pone un nodo con la clave al inicio de la lista de su casilla.
    void insertar(int x);
    // Devuelve true si la clave esta en la lista de su casilla.
    bool buscar(int x) const;
    // Muestra cada casilla con su lista: 1: 22 -> 15 -> 8 -> NULL.
    void mostrar() const;
};

#endif
