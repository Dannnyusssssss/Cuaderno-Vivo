#ifndef NODO_H
#define NODO_H

// Un nodo guarda un dato y un puntero al siguiente nodo de la cadena.
class Nodo {
private:
    int dato;
    Nodo* sig;

public:
    // Crea un nodo con el dato dado y sin siguiente (sig queda en NULL).
    Nodo(int valor);
    // Devuelve el dato guardado.
    int getDato() const;
    // Devuelve el siguiente nodo, o NULL si este es el ultimo.
    Nodo* getSig() const;
    // Cambia el dato guardado.
    void setDato(int valor);
    // Enlaza este nodo con el siguiente.
    void setSig(Nodo* siguiente);
};

#endif
