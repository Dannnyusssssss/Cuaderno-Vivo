#ifndef LISTACIRCULAR_H
#define LISTACIRCULAR_H

#include "Nodo.h"

// Lista circular simple de enteros: el ultimo nodo apunta al primero.
// Solo se guarda ultimo: el primero es ultimo->getSig().
class ListaCircular {
private:
    Nodo* ultimo;

public:
    // Crea una lista vacia: ultimo en NULL.
    ListaCircular();
    // Libera todos los nodos.
    ~ListaCircular();
    // Devuelve true si la lista no tiene nodos.
    bool estaVacia() const;
    // Agrega un nodo al principio: queda justo despues de ultimo.
    void insertarInicio(int valor);
    // Agrega un nodo al final: queda despues de ultimo y pasa a ser el ultimo.
    void insertarFinal(int valor);
    // Quita el primer nodo. Devuelve false si la lista esta vacia.
    bool eliminarInicio();
    // Pasa el primero al final sin mover nodos: ultimo avanza uno (turno rotativo).
    void avanzar();
    // Devuelve la posicion del primer nodo con ese valor (0 = el primero), o -1 si no esta.
    int buscar(int valor) const;
    // Muestra una vuelta completa: 5 -> 8 -> 3 -> (vuelve a 5).
    void mostrar() const;
    // Libera todos los nodos y deja la lista vacia.
    void vaciar();
};

#endif
