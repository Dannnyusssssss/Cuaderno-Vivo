#ifndef NODOARBOL_H
#define NODOARBOL_H

// Un nodo del arbol binario: como el Nodo de la lista, pero con dos punteros,
// uno al hijo izquierdo y otro al derecho.
class NodoArbol {
private:
    int dato;
    NodoArbol* izq;
    NodoArbol* der;

public:
    // Crea una hoja con el dato dado: sus dos hijos quedan en NULL.
    NodoArbol(int valor);
    // Devuelve el dato guardado.
    int getDato() const;
    // Devuelve el hijo izquierdo, o NULL si no tiene.
    NodoArbol* getIzq() const;
    // Devuelve el hijo derecho, o NULL si no tiene.
    NodoArbol* getDer() const;
    // Cambia el dato guardado (se usa al eliminar un nodo con dos hijos).
    void setDato(int valor);
    // Cambia quien es el hijo izquierdo.
    void setIzq(NodoArbol* hijo);
    // Cambia quien es el hijo derecho.
    void setDer(NodoArbol* hijo);
};

#endif
