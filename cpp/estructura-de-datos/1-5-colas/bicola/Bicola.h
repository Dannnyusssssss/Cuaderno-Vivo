#ifndef BICOLA_H
#define BICOLA_H

#include "NodoDoble.h"

// Una bicola (cola doble) de enteros con nodos dobles en el heap: se entra y se
// sale por los dos extremos. frente apunta al primero y fin al ultimo (los dos
// NULL si esta vacia); con ant, sacar del final no tiene que recorrer.
class Bicola {
private:
    NodoDoble* frente;
    NodoDoble* fin;
    int cantidad;

public:
    // Crea una bicola vacia (frente y fin en NULL).
    Bicola();
    // Libera todos los nodos que queden.
    ~Bicola();
    // Devuelve true si no tiene nodos.
    bool estaVacia() const;
    // Devuelve cuantos nodos tiene.
    int getCantidad() const;
    // Crea un nodo con valor y lo pone delante del primero.
    void insertarFrente(int valor);
    // Crea un nodo con valor y lo pone detras del ultimo.
    void insertarFin(int valor);
    // Quita el primero y deja su dato en valor; false si esta vacia.
    bool eliminarFrente(int& valor);
    // Quita el ultimo y deja su dato en valor; false si esta vacia.
    bool eliminarFin(int& valor);
    // Deja en valor el dato del primero sin quitarlo; false si esta vacia.
    bool verFrente(int& valor) const;
    // Deja en valor el dato del ultimo sin quitarlo; false si esta vacia.
    bool verFin(int& valor) const;
    // Libera todos los nodos y deja la bicola vacia.
    void vaciar();
    // Muestra los datos del frente al fin: 7 5 8.
    void mostrar() const;
    // Muestra los datos del fin al frente, siguiendo ant: 8 5 7.
    void mostrarAlReves() const;
};

#endif
