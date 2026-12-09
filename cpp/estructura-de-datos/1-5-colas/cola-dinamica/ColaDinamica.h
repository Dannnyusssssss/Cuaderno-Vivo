#ifndef COLADINAMICA_H
#define COLADINAMICA_H

#include "Nodo.h"

// Una cola de enteros con nodos en el heap: se entra por fin y se sale por
// frente. frente apunta al primero (el proximo en salir) y fin al ultimo; los
// dos son NULL si esta vacia. No se llena: entra mientras haya heap.
class ColaDinamica {
private:
    Nodo* frente;
    Nodo* fin;
    int cantidad;

public:
    // Crea una cola vacia (frente y fin en NULL).
    ColaDinamica();
    // Libera todos los nodos que queden.
    ~ColaDinamica();
    // Devuelve true si no tiene nodos.
    bool estaVacia() const;
    // Devuelve cuantos nodos tiene.
    int getCantidad() const;
    // Crea un nodo con valor y lo engancha detras del ultimo.
    void encolar(int valor);
    // Quita el primero, deja su dato en valor y lo libera; false si esta vacia.
    bool desencolar(int& valor);
    // Deja en valor el dato del primero sin quitarlo; false si esta vacia.
    bool verFrente(int& valor) const;
    // Deja en valor el dato del ultimo sin quitarlo; false si esta vacia.
    bool verFin(int& valor) const;
    // Libera todos los nodos y deja la cola vacia.
    void vaciar();
    // Muestra los datos del frente al fin: 5 8 3.
    void mostrar() const;
};

#endif
