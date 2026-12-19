#ifndef GRAFOCAMINO_H
#define GRAFOCAMINO_H

#include "NodoAdy.h"

// Grafo sin pesos de n vertices (A, B, C... son 0, 1, 2...) en listas de
// adyacencia, cada una en orden alfabetico. Ademas de guardar el grafo, busca
// el camino con menos aristas entre dos vertices.
class GrafoCamino {
private:
    int n;
    bool dirigido;
    NodoAdy** cabeza;
    // Inserta v en la lista de u sin romper el orden alfabetico.
    void insertarOrdenado(int u, int v);

public:
    // Crea un grafo de cant vertices sin aristas: todas las listas vacias.
    GrafoCamino(int cant, bool esDirigido);
    // Libera cada nodo de cada lista y despues el arreglo de cabezas.
    ~GrafoCamino();
    // Devuelve true si v esta en la lista de u.
    bool hayArista(int u, int v) const;
    // Agrega la arista u -> v; sin flechas, tambien v -> u.
    void agregarArista(int u, int v);
    // Cuenta las aristas del grafo (sin flechas, cada una esta en dos listas).
    int cantidadAristas() const;
    // Escribe la lista de vecinos de cada vertice.
    void mostrar() const;
    // Escribe el camino con menos aristas de s a t y devuelve cuantas tiene,
    // o -1 si no hay camino.
    int caminoMasCorto(int s, int t) const;
};

#endif
