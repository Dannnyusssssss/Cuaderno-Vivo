#ifndef GRAFOLISTA_H
#define GRAFOLISTA_H

#include "NodoAdy.h"

// Grafo de n vertices (A, B, C... son 0, 1, 2...) guardado en listas de
// adyacencia: cabeza[u] es el primer vecino de u, y cada lista va en orden
// alfabetico, el orden en que BFS y DFS miran los vecinos. En un grafo no
// dirigido cada arista esta en las dos listas.
class GrafoLista {
private:
    int n;
    bool dirigido;
    bool conPesos;
    NodoAdy** cabeza;
    int tiempo;
    // Inserta v en la lista de u sin romper el orden alfabetico.
    void insertarOrdenado(int u, int v, int peso);
    // DFS recursivo: descubre u, baja por cada vecino blanco y termina u.
    void dfsVisitar(int u, int* estado, int* d, int* f, int* padre);
    // Tipo de la arista u -> v cuando v ya no es blanco (retroceso, avance o cruce).
    const char* tipoArista(int u, int v, const int* estado, const int* d) const;
    // Escribe la arista con su flecha (A->B) o sin ella (A-B).
    void escribirArista(int u, int v) const;

public:
    // Crea un grafo de cant vertices sin aristas: todas las listas vacias.
    GrafoLista(int cant, bool esDirigido, bool esPonderado);
    // Libera cada nodo de cada lista y despues el arreglo de cabezas.
    ~GrafoLista();
    // Devuelve true si v esta en la lista de u.
    bool hayArista(int u, int v) const;
    // Agrega la arista u -> v con su peso; sin flechas, tambien v -> u.
    void agregarArista(int u, int v, int peso);
    // Cuenta las aristas del grafo (sin flechas, cada una esta en dos listas).
    int cantidadAristas() const;
    // Escribe la lista de vecinos de cada vertice.
    void mostrar() const;
    // Recorrido en anchura desde s: el orden, el nivel y el padre de cada vertice.
    void bfs(int s) const;
    // Recorrido en profundidad desde s; si queda alguno sin descubrir, sigue desde el.
    void dfs(int s);
};

#endif
