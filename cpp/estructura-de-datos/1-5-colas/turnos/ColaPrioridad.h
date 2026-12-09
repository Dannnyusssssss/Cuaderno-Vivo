#ifndef COLAPRIORIDAD_H
#define COLAPRIORIDAD_H

#include "NodoPrioridad.h"

// La prioridad va de 0 a PRIORIDAD_MAX: el numero menor es el mas urgente.
const int PRIORIDAD_MAX = 9;

// Una cola de prioridad con nodos en el heap, ordenada al insertar: frente
// apunta al que sale primero. Sale antes el de numero de prioridad menor
// (0 = el mas urgente); entre iguales, el que llego antes.
class ColaPrioridad {
private:
    NodoPrioridad* frente;
    int cantidad;

public:
    // Crea una cola vacia (frente en NULL).
    ColaPrioridad();
    // Libera todos los nodos que queden.
    ~ColaPrioridad();
    // Devuelve true si no tiene nodos.
    bool estaVacia() const;
    // Devuelve cuantos nodos tiene.
    int getCantidad() const;
    // Inserta valor detras de los igual o mas urgentes (numero menor o igual;
    // 0 = el mas urgente); devuelve false si la prioridad no va de 0 a PRIORIDAD_MAX.
    bool encolar(int valor, int prioridad);
    // Quita el del frente y deja su dato y su prioridad; false si esta vacia.
    bool desencolar(int& valor, int& prioridad);
    // Deja el dato y la prioridad del frente sin quitarlo; false si esta vacia.
    bool verFrente(int& valor, int& prioridad) const;
    // Libera todos los nodos y deja la cola vacia.
    void vaciar();
    // Muestra los datos en el orden en que saldran, con su prioridad: 8(p0) 5(p2).
    void mostrar() const;
};

#endif
