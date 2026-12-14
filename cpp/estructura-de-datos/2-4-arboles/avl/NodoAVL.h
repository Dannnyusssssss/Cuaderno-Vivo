#ifndef NODOAVL_H
#define NODOAVL_H

// Un nodo del arbol AVL: como el del ABB, pero guarda ademas la altura del
// subarbol que cuelga de el, para no recalcularla cada vez.
class NodoAVL {
private:
    int dato;
    int altura;
    NodoAVL* izq;
    NodoAVL* der;

public:
    // Crea una hoja con el dato dado: altura 1 y los dos hijos en NULL.
    NodoAVL(int valor);
    // Devuelve el dato guardado.
    int getDato() const;
    // Devuelve la altura guardada (una hoja mide 1).
    int getAltura() const;
    // Devuelve el hijo izquierdo, o NULL si no tiene.
    NodoAVL* getIzq() const;
    // Devuelve el hijo derecho, o NULL si no tiene.
    NodoAVL* getDer() const;
    // Cambia el dato guardado (se usa al eliminar un nodo con dos hijos).
    void setDato(int valor);
    // Cambia la altura guardada.
    void setAltura(int valor);
    // Cambia quien es el hijo izquierdo.
    void setIzq(NodoAVL* hijo);
    // Cambia quien es el hijo derecho.
    void setDer(NodoAVL* hijo);
};

#endif
