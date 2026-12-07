#ifndef LISTADOBLE_H
#define LISTADOBLE_H

#include "NodoDoble.h"

// Lista doblemente enlazada de enteros: se recorre de ida (por sig) y de vuelta (por ant).
class ListaDoble {
private:
    NodoDoble* primero;
    NodoDoble* ultimo;

public:
    // Crea una lista vacia: primero y ultimo en NULL.
    ListaDoble();
    // Libera todos los nodos.
    ~ListaDoble();
    // Devuelve true si la lista no tiene nodos.
    bool estaVacia() const;
    // Agrega un nodo al principio.
    void insertarInicio(int valor);
    // Agrega un nodo al final, sin recorrer: ultimo ya dice donde esta.
    void insertarFinal(int valor);
    // Quita el primer nodo con ese valor. Devuelve false si no esta.
    bool eliminar(int valor);
    // Muestra los datos de ida, de primero a ultimo: 5 -> 8 -> 3 -> NULL.
    void mostrar() const;
    // Muestra los datos de vuelta, de ultimo a primero: 3 -> 8 -> 5 -> NULL.
    void mostrarAlReves() const;
    // Libera todos los nodos y deja la lista vacia.
    void vaciar();
};

#endif
