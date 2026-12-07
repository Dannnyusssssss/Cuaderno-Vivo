#ifndef LISTASIMPLE_H
#define LISTASIMPLE_H

#include "Nodo.h"

// Lista simplemente enlazada de enteros: cada nodo conoce solo al siguiente.
class ListaSimple {
private:
    Nodo* primero;
    int cantidad;

public:
    // Crea una lista vacia: primero en NULL y cantidad en 0.
    ListaSimple();
    // Libera todos los nodos.
    ~ListaSimple();
    // Devuelve true si la lista no tiene nodos.
    bool estaVacia() const;
    // Devuelve cuantos nodos tiene la lista.
    int getCantidad() const;
    // Agrega un nodo al principio.
    void insertarInicio(int valor);
    // Agrega un nodo al final.
    void insertarFinal(int valor);
    // Agrega un nodo antes del primero que sea mayor (la lista sigue ordenada de menor a mayor).
    void insertarOrdenado(int valor);
    // Agrega un nodo en la posicion dada (0 = el primero). Devuelve false si esa posicion no existe.
    bool insertarEnPosicion(int posicion, int valor);
    // Quita el primer nodo. Devuelve false si la lista esta vacia.
    bool eliminarInicio();
    // Quita el ultimo nodo. Devuelve false si la lista esta vacia.
    bool eliminarFinal();
    // Quita el primer nodo con ese valor. Devuelve false si no esta.
    bool eliminar(int valor);
    // Devuelve la posicion del primer nodo con ese valor (0 = el primero), o -1 si no esta.
    int buscar(int valor) const;
    // Muestra los datos en orden: 5 -> 8 -> 3 -> NULL.
    void mostrar() const;
    // Libera todos los nodos y deja la lista vacia.
    void vaciar();
};

#endif
