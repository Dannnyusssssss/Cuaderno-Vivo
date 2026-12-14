#ifndef NODOB_H
#define NODOB_H

// Un nodo del arbol B de orden m: guarda varias claves ordenadas y, si no es
// hoja, un hijo mas que claves. Los dos arreglos tienen un lugar de sobra para
// el desborde: m claves y m + 1 hijos.
class NodoB {
private:
    int n;
    int* claves;
    NodoB** hijos;
    bool hoja;

public:
    // Crea un nodo sin claves, con espacio para el orden dado y todos sus hijos en NULL.
    NodoB(int orden, bool esHoja);
    // Libera sus hijos (y, con ellos, todo lo que cuelga) y sus dos arreglos.
    ~NodoB();
    // Devuelve cuantas claves tiene ahora.
    int getN() const;
    // Cambia cuantas claves tiene.
    void setN(int cantidad);
    // Devuelve la clave de la posicion i.
    int getClave(int i) const;
    // Guarda el valor en la posicion i.
    void setClave(int i, int valor);
    // Devuelve el hijo de la posicion i, o NULL si no hay.
    NodoB* getHijo(int i) const;
    // Pone el hijo en la posicion i.
    void setHijo(int i, NodoB* hijo);
    // Devuelve true si el nodo es hoja (no tiene hijos).
    bool esHoja() const;
};

#endif
