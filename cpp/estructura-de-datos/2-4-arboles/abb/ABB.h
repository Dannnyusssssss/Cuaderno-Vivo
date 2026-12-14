#ifndef ABB_H
#define ABB_H

#include "NodoArbol.h"

// Arbol binario de busqueda: a la izquierda de cada nodo van las claves menores
// y a la derecha las mayores. Solo guarda la raiz; desde ella se llega a todos.
// Cada operacion publica llama a una privada y recursiva que recibe la raiz de
// un subarbol.
class ABB {
private:
    NodoArbol* raiz;
    // Inserta x en el subarbol de r y devuelve la raiz de ese subarbol ya actualizado.
    NodoArbol* insertar(NodoArbol* r, int x);
    // Devuelve true si x esta en el subarbol de r.
    bool buscar(NodoArbol* r, int x) const;
    // Devuelve el nodo con la clave menor del subarbol de r (el de mas a la izquierda).
    NodoArbol* minimo(NodoArbol* r) const;
    // Elimina x del subarbol de r y devuelve la raiz de ese subarbol ya actualizado.
    NodoArbol* eliminar(NodoArbol* r, int x);
    // Recorrido preorden: nodo, izquierdo, derecho.
    void preorden(NodoArbol* r) const;
    // Recorrido inorden: izquierdo, nodo, derecho (en un ABB sale ordenado).
    void inorden(NodoArbol* r) const;
    // Recorrido postorden: izquierdo, derecho, nodo.
    void postorden(NodoArbol* r) const;
    // Muestra los nodos del subarbol de r que estan en el nivel pedido (r es el nivel 1).
    void imprimirNivel(NodoArbol* r, int nivel) const;
    // Devuelve cuantos niveles tiene el subarbol de r (vacio: 0).
    int altura(NodoArbol* r) const;
    // Devuelve cuantos nodos tiene el subarbol de r.
    int contar(NodoArbol* r) const;
    // Devuelve cuantas hojas (nodos sin hijos) tiene el subarbol de r.
    int hojas(NodoArbol* r) const;
    // Dibuja el subarbol de r acostado, con 4 espacios por nivel.
    void mostrar(NodoArbol* r, int nivel) const;
    // Libera todos los nodos del subarbol de r, cada uno despues de sus hijos.
    void liberar(NodoArbol* r);

public:
    // Crea un arbol vacio (raiz en NULL).
    ABB();
    // Libera todos los nodos.
    ~ABB();
    // Inserta x como hoja en su lugar; si ya esta, no hace nada.
    void insertar(int x);
    // Devuelve true si x esta en el arbol.
    bool buscar(int x) const;
    // Elimina x (hoja, con un hijo o con dos hijos); si no esta, no hace nada.
    void eliminar(int x);
    // Muestra el recorrido preorden en una linea.
    void preorden() const;
    // Muestra el recorrido inorden en una linea.
    void inorden() const;
    // Muestra el recorrido postorden en una linea.
    void postorden() const;
    // Muestra el recorrido por niveles en una linea: de arriba abajo, de izquierda a derecha.
    void porNiveles() const;
    // Devuelve la altura del arbol.
    int altura() const;
    // Devuelve la cantidad de nodos.
    int contar() const;
    // Devuelve la cantidad de hojas.
    int hojas() const;
    // Dibuja el arbol acostado: la raiz a la izquierda y los mayores arriba.
    void mostrar() const;
};

#endif
