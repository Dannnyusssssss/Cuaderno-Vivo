#ifndef NODOPRIORIDAD_H
#define NODOPRIORIDAD_H

// Un nodo de la cola de prioridad: un dato, su prioridad (0 es la mas urgente)
// y un puntero al siguiente nodo.
class NodoPrioridad {
private:
    int dato;
    int prioridad;
    NodoPrioridad* sig;

public:
    // Crea un nodo con el dato y la prioridad dados, sin siguiente (sig en NULL).
    NodoPrioridad(int valor, int urgencia);
    // Devuelve el dato guardado.
    int getDato() const;
    // Devuelve la prioridad (un numero menor sale antes).
    int getPrioridad() const;
    // Devuelve el siguiente nodo, o NULL si este es el ultimo.
    NodoPrioridad* getSig() const;
    // Enlaza este nodo con el siguiente.
    void setSig(NodoPrioridad* siguiente);
};

#endif
