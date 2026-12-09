#ifndef PILADINAMICA_H
#define PILADINAMICA_H

#include "Nodo.h"

// Una pila de enteros con nodos en el heap: tope apunta al nodo de la cima y
// cada nodo apunta al de abajo (el del fondo, a NULL). No tiene limite de tamano.
class PilaDinamica {
private:
    Nodo* tope;
    int cantidad;

public:
    // Crea una pila vacia (tope en NULL).
    PilaDinamica();
    // Libera todos los nodos.
    ~PilaDinamica();
    // Devuelve true si no tiene datos.
    bool estaVacia() const;
    // Devuelve cuantos datos tiene.
    int getCantidad() const;
    // Pone valor en un nodo nuevo, encima de la cima.
    void apilar(int valor);
    // Quita el nodo de la cima, deja su dato en valor y lo libera; devuelve false si esta vacia.
    bool desapilar(int& valor);
    // Deja en valor el dato de la cima sin quitarlo; devuelve false si esta vacia.
    bool cima(int& valor) const;
    // Libera todos los nodos y deja la pila vacia.
    void vaciar();
    // Muestra los datos de la cima al fondo: 3 8 5.
    void mostrar() const;
};

#endif
