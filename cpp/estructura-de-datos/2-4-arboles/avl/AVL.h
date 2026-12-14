#ifndef AVL_H
#define AVL_H

#include "NodoAVL.h"

// Arbol AVL: un ABB que, despues de cada insercion o eliminacion, revisa el
// factor de equilibrio (fe = altura izquierda - altura derecha) de cada nodo
// del camino y rota donde llega a +2 o -2, para que la altura siga siendo
// pequena.
class AVL {
private:
    NodoAVL* raiz;
    // Devuelve la altura guardada del nodo; un hijo ausente (NULL) mide 0.
    int alt(NodoAVL* n) const;
    // Devuelve el factor de equilibrio del nodo (NULL: 0).
    int fe(NodoAVL* n) const;
    // Recalcula la altura del nodo a partir de la de sus hijos.
    void actualizar(NodoAVL* n);
    // Rotacion simple a la derecha sobre z; devuelve la nueva raiz del subarbol.
    NodoAVL* rotarDerecha(NodoAVL* z);
    // Rotacion simple a la izquierda sobre z; devuelve la nueva raiz del subarbol.
    NodoAVL* rotarIzquierda(NodoAVL* z);
    // Si el nodo quedo con fe de +2 o -2, lo arregla con una rotacion simple o doble.
    NodoAVL* balancear(NodoAVL* n);
    // Inserta x como en un ABB y balancea cada nodo del camino al volver.
    NodoAVL* insertar(NodoAVL* r, int x);
    // Devuelve true si x esta en el subarbol de r.
    bool buscar(NodoAVL* r, int x) const;
    // Devuelve el nodo con la clave menor del subarbol de r.
    NodoAVL* minimo(NodoAVL* r) const;
    // Elimina x como en un ABB y balancea cada nodo del camino al volver.
    NodoAVL* eliminar(NodoAVL* r, int x);
    // Recorrido preorden: nodo, izquierdo, derecho.
    void preorden(NodoAVL* r) const;
    // Recorrido inorden: izquierdo, nodo, derecho (sale ordenado).
    void inorden(NodoAVL* r) const;
    // Recorrido postorden: izquierdo, derecho, nodo.
    void postorden(NodoAVL* r) const;
    // Muestra los nodos del subarbol de r que estan en el nivel pedido (r es el nivel 1).
    void imprimirNivel(NodoAVL* r, int nivel) const;
    // Dibuja el subarbol de r acostado, cada nodo con su fe.
    void mostrar(NodoAVL* r, int nivel) const;
    // Libera todos los nodos del subarbol de r, cada uno despues de sus hijos.
    void liberar(NodoAVL* r);

public:
    // Crea un arbol vacio (raiz en NULL).
    AVL();
    // Libera todos los nodos.
    ~AVL();
    // Inserta x y rebalancea; si ya esta, no hace nada.
    void insertar(int x);
    // Devuelve true si x esta en el arbol.
    bool buscar(int x) const;
    // Elimina x y rebalancea; si no esta, no hace nada.
    void eliminar(int x);
    // Muestra el recorrido preorden en una linea.
    void preorden() const;
    // Muestra el recorrido inorden en una linea.
    void inorden() const;
    // Muestra el recorrido postorden en una linea.
    void postorden() const;
    // Muestra el recorrido por niveles en una linea.
    void porNiveles() const;
    // Devuelve la altura del arbol (la guardada en la raiz).
    int altura() const;
    // Dibuja el arbol acostado: la raiz a la izquierda, los mayores arriba y el fe de cada nodo.
    void mostrar() const;
};

#endif
