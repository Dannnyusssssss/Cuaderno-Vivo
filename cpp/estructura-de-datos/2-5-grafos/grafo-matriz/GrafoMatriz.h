#ifndef GRAFOMATRIZ_H
#define GRAFOMATRIZ_H

// Grafo de n vertices (A, B, C... son 0, 1, 2...) guardado en una matriz de
// adyacencia: la casilla de la fila u y la columna v tiene el peso de la arista
// u -> v, o 0 si no hay arista (sin pesos, cada arista pesa 1). En un grafo no
// dirigido cada arista se guarda dos veces y la matriz queda simetrica.
class GrafoMatriz {
private:
    int n;
    bool dirigido;
    int** m;
    // Escribe una fila de la tabla de Dijkstra (u = -1 es la fila de inicio).
    void imprimirFila(const int* d, const int* pi, const bool* S, int u) const;
    // Escribe el camino minimo hasta v siguiendo pi hacia atras (recursiva).
    void imprimirCamino(const int* pi, int v) const;
    // Escribe el ciclo impar que cierra la arista u-v entre dos del mismo grupo.
    void imprimirCiclo(int u, int v, const int* padre) const;

public:
    // Crea un grafo de cant vertices sin aristas: toda la matriz en 0.
    GrafoMatriz(int cant, bool esDirigido);
    // Libera cada fila de la matriz y despues el arreglo de filas.
    ~GrafoMatriz();
    // Devuelve la cantidad de vertices.
    int getN() const;
    // Devuelve true si las aristas tienen flecha.
    bool esDirigido() const;
    // Devuelve el peso de la arista u -> v, o 0 si no existe.
    int getPeso(int u, int v) const;
    // Agrega la arista u -> v con su peso; sin flechas, tambien v -> u.
    void agregarArista(int u, int v, int peso);
    // Cuenta las aristas que salen de u (los no ceros de su fila).
    int gradoSalida(int u) const;
    // Cuenta las aristas que llegan a v (los no ceros de su columna).
    int gradoEntrada(int v) const;
    // Cuenta las aristas del grafo (sin flechas, cada una esta dos veces).
    int cantidadAristas() const;
    // Dibuja la matriz con el nombre de cada fila y cada columna.
    void mostrar() const;
    // Distancias minimas desde s: la tabla a mano, fila por fila, y cada camino.
    void dijkstra(int s) const;
    // Reparte los vertices en dos grupos; si no se puede, escribe el ciclo impar.
    bool esBipartito() const;
};

#endif
