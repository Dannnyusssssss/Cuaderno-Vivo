#ifndef NODOADY_H
#define NODOADY_H

// Un nodo de la lista de vecinos de un vertice: "hay una arista hacia destino".
class NodoAdy {
private:
    int destino;
    NodoAdy* sig;

public:
    // Crea un nodo hacia el vertice dest y sin siguiente.
    NodoAdy(int dest);
    // Devuelve el vertice al que lleva la arista.
    int getDestino() const;
    // Devuelve el siguiente vecino, o NULL si este es el ultimo.
    NodoAdy* getSig() const;
    // Enlaza este nodo con el siguiente vecino.
    void setSig(NodoAdy* siguiente);
};

#endif
