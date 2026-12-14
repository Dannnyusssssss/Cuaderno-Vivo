#ifndef ARBOLB_H
#define ARBOLB_H

#include "NodoB.h"

// Arbol B de orden m: cada nodo guarda como maximo m - 1 claves y, salvo la
// raiz, como minimo ceil(m/2) - 1. Todas las hojas estan al mismo nivel: el
// arbol crece y se achica por la raiz.
class ArbolB {
private:
    NodoB* raiz;
    int m;
    // Inserta x bajo p. Si p se desborda, lo divide y devuelve true: deja en
    // subida la clave del medio, que sube al padre, y en nuevoDer el nodo derecho.
    bool insertar(NodoB* p, int x, int& subida, NodoB*& nuevoDer);
    // Devuelve true si x esta en el subarbol de p.
    bool buscar(NodoB* p, int x) const;
    // Quita x del subarbol de p; cada hijo que quede corto se arregla al volver.
    void eliminar(NodoB* p, int x);
    // Si el hijo i de p quedo con menos del minimo, le presta un hermano o se fusiona.
    void arreglar(NodoB* p, int i);
    // El hermano izquierdo presta: su mayor sube a p y el separador baja al hijo i.
    void prestarIzq(NodoB* p, int i);
    // El hermano derecho presta: su menor sube a p y el separador baja al hijo i.
    void prestarDer(NodoB* p, int i);
    // Junta el hijo i, el separador i de p y el hijo i + 1 en un solo nodo.
    void fusionar(NodoB* p, int i);
    // Dibuja el subarbol de p de lado: un nodo por linea, 4 espacios por nivel.
    void mostrar(NodoB* p, int nivel) const;

public:
    // Crea un arbol vacio del orden dado: la raiz es una hoja sin claves.
    ArbolB(int orden);
    // Libera la raiz y, con ella, todo el arbol.
    ~ArbolB();
    // Inserta x en su hoja; si la raiz se divide, el arbol crece un nivel.
    void insertar(int x);
    // Devuelve true si x esta en el arbol.
    bool buscar(int x) const;
    // Elimina x; si la raiz queda sin claves, el arbol baja un nivel.
    void eliminar(int x);
    // Dibuja el arbol de lado: [10 20] y debajo, con sangria, sus hijos.
    void mostrar() const;
};

#endif
