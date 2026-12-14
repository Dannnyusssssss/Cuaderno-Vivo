#ifndef ABBRANGO_H
#define ABBRANGO_H

#include "NodoArbol.h"

// Arbol binario de busqueda que responde consultas por rango: cuantas claves
// hay entre a y b (los dos incluidos) y cuales son, de menor a mayor. Usa la
// regla del ABB para no entrar en un subarbol que no puede tener ninguna.
class ABBRango {
private:
    NodoArbol* raiz;
    // Inserta x en el subarbol de r y devuelve la raiz de ese subarbol ya actualizado.
    NodoArbol* insertar(NodoArbol* r, int x);
    // Devuelve true si x esta en el subarbol de r.
    bool buscar(NodoArbol* r, int x) const;
    // Cuenta las claves del subarbol de r que estan entre a y b, y suma 1 a
    // mirados por cada nodo al que llega.
    int contarRango(NodoArbol* r, int a, int b, int& mirados) const;
    // Muestra, de menor a mayor, las claves del subarbol de r que estan entre a y b.
    void mostrarRango(NodoArbol* r, int a, int b) const;
    // Devuelve cuantos nodos tiene el subarbol de r.
    int contar(NodoArbol* r) const;
    // Libera los nodos del subarbol de r, cada uno despues de sus hijos.
    void liberar(NodoArbol* r);

public:
    // Crea un arbol vacio (raiz en NULL).
    ABBRango();
    // Libera todos los nodos.
    ~ABBRango();
    // Inserta x como hoja en su lugar; si ya esta, no hace nada.
    void insertar(int x);
    // Devuelve true si x esta en el arbol.
    bool buscar(int x) const;
    // Devuelve cuantas claves hay entre a y b (a <= b); en mirados deja cuantos
    // nodos visito para saberlo.
    int contarRango(int a, int b, int& mirados) const;
    // Muestra en una linea, de menor a mayor, las claves que hay entre a y b.
    void mostrarRango(int a, int b) const;
    // Devuelve la cantidad de nodos.
    int contar() const;
};

#endif
