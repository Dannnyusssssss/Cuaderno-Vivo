#include "GrafoMatriz.h"
#include "Cola.h"
#include <iostream>
#include <string>

using namespace std;

// Distancia "infinita" de Dijkstra: mayor que cualquier camino posible (como
// mucho 7 aristas de peso 99).
const int INF = 1000000000;

// Ancho de cada columna de la tabla de Dijkstra.
const int ANCHO = 7;

// Escribe el texto y lo completa con espacios hasta el ancho de la columna.
static void escribirCelda(const string& texto, bool ultima) {
    cout << texto;
    if (!ultima) {
        for (int k = static_cast<int>(texto.size()); k < ANCHO; k++) {
            cout << " ";
        }
    }
}

GrafoMatriz::GrafoMatriz(int cant, bool esDirigido) {
    n = cant;
    dirigido = esDirigido;
    m = new int*[n];
    for (int i = 0; i < n; i++) {
        *(m + i) = new int[n];                        // m[i]
        for (int j = 0; j < n; j++) {
            *(*(m + i) + j) = 0;                      // m[i][j] = 0
        }
    }
}

GrafoMatriz::~GrafoMatriz() {
    for (int i = 0; i < n; i++) {
        int* fila = *(m + i);                         // m[i]
        delete[] fila;                                // primero cada fila
    }
    delete[] m;
}

int GrafoMatriz::getN() const {
    return n;
}

bool GrafoMatriz::esDirigido() const {
    return dirigido;
}

int GrafoMatriz::getPeso(int u, int v) const {
    return *(*(m + u) + v);                           // m[u][v]
}

void GrafoMatriz::agregarArista(int u, int v, int peso) {
    *(*(m + u) + v) = peso;                           // m[u][v] = peso
    if (!dirigido) {
        *(*(m + v) + u) = peso;                       // m[v][u] = peso
    }
}

int GrafoMatriz::gradoSalida(int u) const {
    int g = 0;
    for (int j = 0; j < n; j++) {
        if (*(*(m + u) + j) != 0) {                   // m[u][j] != 0
            g++;
        }
    }
    return g;
}

int GrafoMatriz::gradoEntrada(int v) const {
    int g = 0;
    for (int i = 0; i < n; i++) {
        if (*(*(m + i) + v) != 0) {                   // m[i][v] != 0
            g++;
        }
    }
    return g;
}

int GrafoMatriz::cantidadAristas() const {
    int suma = 0;
    for (int i = 0; i < n; i++) {
        suma += gradoSalida(i);
    }
    return dirigido ? suma : suma / 2;
}

void GrafoMatriz::mostrar() const {
    cout << "    ";
    for (int j = 0; j < n; j++) {
        cout << char('A' + j) << (j < n - 1 ? "  " : "");
    }
    cout << endl;
    for (int i = 0; i < n; i++) {
        cout << char('A' + i) << " | ";
        for (int j = 0; j < n; j++) {
            int x = *(*(m + i) + j);                  // m[i][j]
            cout << x;
            if (j < n - 1) {
                cout << (x > 9 ? " " : "  ");
            }
        }
        cout << endl;
    }
}

void GrafoMatriz::imprimirFila(const int* d, const int* pi, const bool* S, int u) const {
    if (u == -1) {
        cout << "  inicio  ";
    } else {
        cout << "  elige " << char('A' + u) << " ";
    }
    for (int v = 0; v < n; v++) {
        string celda;
        if (u != -1 && v != u && *(S + v)) {          // S[v]
            celda = "-";
        } else if (*(d + v) == INF) {                 // d[v] == INF
            celda = "INF";
        } else {
            celda = to_string(*(d + v));              // d[v]
            if (*(pi + v) != -1) {                    // pi[v] != -1
                celda += ",";
                celda += char('A' + *(pi + v));       // pi[v]
            }
            if (v == u) {
                celda += "*";
            }
        }
        escribirCelda(celda, v == n - 1);
    }
    cout << endl;
}

void GrafoMatriz::imprimirCamino(const int* pi, int v) const {
    if (*(pi + v) != -1) {                            // pi[v] != -1
        imprimirCamino(pi, *(pi + v));                // pi[v]
        cout << " -> ";
    }
    cout << char('A' + v);
}

void GrafoMatriz::dijkstra(int s) const {
    int* d = new int[n];
    int* pi = new int[n];
    bool* S = new bool[n];
    for (int i = 0; i < n; i++) {
        *(d + i) = INF;                               // d[i] = INF
        *(pi + i) = -1;                               // pi[i] = -1
        *(S + i) = false;                             // S[i] = false
    }
    *(d + s) = 0;                                     // d[s] = 0
    cout << "Dijkstra desde " << char('A' + s) << " (cada celda: d,pi; * = se vuelve definitiva;"
         << " - = ya lo era)" << endl;
    cout << "          ";
    for (int v = 0; v < n; v++) {
        escribirCelda(string(1, char('A' + v)), v == n - 1);
    }
    cout << endl;
    imprimirFila(d, pi, S, -1);

    for (int vuelta = 0; vuelta < n; vuelta++) {
        // Se elige el no definitivo de menor d; en un empate, el primero (orden alfabetico).
        int u = -1;
        for (int v = 0; v < n; v++) {
            if (!*(S + v) && (u == -1 || *(d + v) < *(d + u))) {  // !S[v] && (u == -1 || d[v] < d[u])
                u = v;
            }
        }
        if (*(d + u) == INF) {                        // d[u] == INF
            cout << "  Los que faltan tienen d = INF: no hay camino hasta ellos." << endl;
            break;
        }
        *(S + u) = true;                              // S[u] = true
        // Relajar cada arista que sale de u.
        for (int v = 0; v < n; v++) {
            int peso = *(*(m + u) + v);               // m[u][v]
            if (peso == 0) {
                continue;
            }
            if (*(S + v)) {                           // S[v]
                continue;
            }
            if (*(d + u) + peso < *(d + v)) {         // d[u] + peso < d[v]
                *(d + v) = *(d + u) + peso;           // d[v] = d[u] + peso
                *(pi + v) = u;                        // pi[v] = u
            }
        }
        imprimirFila(d, pi, S, u);
    }

    cout << "Caminos minimos desde " << char('A' + s) << ":" << endl;
    for (int v = 0; v < n; v++) {
        cout << "  " << char('A' + v) << ": ";
        if (*(d + v) == INF) {                        // d[v] == INF
            cout << "inalcanzable" << endl;
        } else {
            cout << "costo " << *(d + v) << ", camino ";  // d[v]
            imprimirCamino(pi, v);
            cout << endl;
        }
    }
    delete[] d;
    delete[] pi;
    delete[] S;
}

void GrafoMatriz::imprimirCiclo(int u, int v, const int* padre) const {
    // Se marcan v y sus antepasados en el arbol del reparto; el primero marcado
    // al subir desde u es el antepasado comun, donde se juntan los dos caminos.
    bool* deV = new bool[n];
    for (int i = 0; i < n; i++) {
        *(deV + i) = false;                           // deV[i] = false
    }
    for (int x = v; x != -1; x = *(padre + x)) {      // padre[x]
        *(deV + x) = true;                            // deV[x] = true
    }
    int comun = u;
    while (!*(deV + comun)) {                         // !deV[comun]
        comun = *(padre + comun);                     // padre[comun]
    }
    int aristas = 1;
    cout << "Ciclo impar: ";
    for (int x = u; x != comun; x = *(padre + x)) {   // padre[x]
        cout << char('A' + x) << " -> ";
        aristas++;
    }
    cout << char('A' + comun);
    // El tramo de v se escribe al reves: del antepasado comun hacia v.
    int* tramo = new int[n];
    int k = 0;
    for (int x = v; x != comun; x = *(padre + x)) {   // padre[x]
        *(tramo + k) = x;                             // tramo[k] = x
        k++;
        aristas++;
    }
    for (int j = k - 1; j >= 0; j--) {
        cout << " -> " << char('A' + *(tramo + j));   // tramo[j]
    }
    cout << " -> " << char('A' + u) << " (" << aristas << " aristas)" << endl;
    delete[] deV;
    delete[] tramo;
}

bool GrafoMatriz::esBipartito() const {
    int* color = new int[n];                          // 0 = grupo 1, 1 = grupo 2, -1 = sin grupo
    int* padre = new int[n];                          // de quien recibio su grupo
    for (int i = 0; i < n; i++) {
        *(color + i) = -1;                            // color[i] = -1
        *(padre + i) = -1;                            // padre[i] = -1
    }
    Cola cola;
    // Cada vertice sin grupo empieza otra componente, desde el grupo 1.
    for (int i = 0; i < n; i++) {
        if (*(color + i) != -1) {                     // color[i] != -1
            continue;
        }
        *(color + i) = 0;                             // color[i] = 0
        cola.encolar(i);
        while (!cola.estaVacia()) {
            int u = cola.desencolar();
            // Las flechas no importan: basta con que u y v esten unidos.
            for (int v = 0; v < n; v++) {
                if (*(*(m + u) + v) == 0 && *(*(m + v) + u) == 0) {  // m[u][v] == 0 && m[v][u] == 0
                    continue;
                }
                if (*(color + v) == -1) {             // color[v] == -1
                    *(color + v) = 1 - *(color + u);  // color[v] = 1 - color[u]
                    *(padre + v) = u;                 // padre[v] = u
                    cola.encolar(v);
                } else if (*(color + v) == *(color + u)) {  // color[v] == color[u]
                    cout << "No es bipartito: " << char('A' + u) << " y " << char('A' + v)
                         << " son vecinos y los dos estan en el grupo " << *(color + u) + 1  // color[u]
                         << "." << endl;
                    imprimirCiclo(u, v, padre);
                    delete[] color;
                    delete[] padre;
                    return false;
                }
            }
        }
    }
    cout << "Es bipartito:";
    for (int grupo = 0; grupo < 2; grupo++) {
        cout << (grupo == 0 ? " grupo 1 =" : "; grupo 2 =");
        int cuantos = 0;
        for (int i = 0; i < n; i++) {
            if (*(color + i) == grupo) {              // color[i] == grupo
                cout << " " << char('A' + i);
                cuantos++;
            }
        }
        if (cuantos == 0) {
            cout << " (vacio)";
        }
    }
    cout << endl;
    delete[] color;
    delete[] padre;
    return true;
}
