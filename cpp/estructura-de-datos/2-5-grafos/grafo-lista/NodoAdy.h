#ifndef NODOADY_H
#define NODOADY_H

// Un nodo de la lista de vecinos de un vertice: "voy hacia destino con este peso".
class NodoAdy {
private:
    int destino;
    int peso;
    NodoAdy* sig;

public:
    // Crea un nodo hacia el vertice dest con su peso y sin siguiente.
    NodoAdy(int dest, int costo);
    // Devuelve el vertice al que lleva la arista.
    int getDestino() const;
    // Devuelve el peso de la arista.
    int getPeso() const;
    // Devuelve el siguiente vecino, o NULL si este es el ultimo.
    NodoAdy* getSig() const;
    // Enlaza este nodo con el siguiente vecino.
    void setSig(NodoAdy* siguiente);
};

#endif
