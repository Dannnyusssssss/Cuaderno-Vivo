#ifndef LISTA_H
#define LISTA_H

#include "Nodo.h"

// Una lista crea sus nodos y los destruye al terminar (composicion).
class Lista {
private:
    Nodo* cab;
    int cantidad;

public:
    // Crea una lista vacia (cab queda en NULL).
    Lista();
    // Libera todos los nodos.
    ~Lista();
    // Crea un nodo con el valor y lo pone al principio.
    void insertarAlFrente(int valor);
    // Devuelve el primer nodo, o NULL si la lista esta vacia.
    Nodo* getCab() const;
    // Devuelve cuantos nodos hay.
    int getCantidad() const;
};

#endif
