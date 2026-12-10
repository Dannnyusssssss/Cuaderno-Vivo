#ifndef COLA_H
#define COLA_H

#include "Nodo.h"

// Una cola con nodos: se entra por el fin y se sale por el frente (FIFO).
// Cada cubeta de distribucion y de radix es una de estas colas.
class Cola {
private:
    Nodo* frente;
    Nodo* fin;

public:
    // Crea una cola vacia (frente y fin en NULL).
    Cola();
    // Libera todos los nodos que queden.
    ~Cola();
    // Devuelve true si no tiene nodos.
    bool estaVacia() const;
    // Engancha un nodo nuevo con el valor detras del fin.
    void encolar(int valor);
    // Saca el nodo del frente y devuelve su dato; solo se llama si no esta vacia.
    int desencolar();
};

#endif
