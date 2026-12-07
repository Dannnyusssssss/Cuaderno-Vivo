#ifndef NODODOBLE_H
#define NODODOBLE_H

// Un nodo doble guarda un dato y dos punteros: al nodo anterior y al siguiente.
class NodoDoble {
private:
    int dato;
    NodoDoble* ant;
    NodoDoble* sig;

public:
    // Crea un nodo con el dato dado, sin anterior ni siguiente (los dos en NULL).
    NodoDoble(int valor);
    // Devuelve el dato guardado.
    int getDato() const;
    // Devuelve el nodo anterior, o NULL si este es el primero.
    NodoDoble* getAnt() const;
    // Devuelve el nodo siguiente, o NULL si este es el ultimo.
    NodoDoble* getSig() const;
    // Enlaza este nodo con el anterior.
    void setAnt(NodoDoble* anterior);
    // Enlaza este nodo con el siguiente.
    void setSig(NodoDoble* siguiente);
};

#endif
