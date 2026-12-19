#include "GrafoCamino.h"
#include "Cola.h"
#include <cstddef>
#include <iostream>

using namespace std;

GrafoCamino::GrafoCamino(int cant, bool esDirigido) {
    n = cant;
    dirigido = esDirigido;
    cabeza = new NodoAdy*[n];
    for (int i = 0; i < n; i++) {
        *(cabeza + i) = NULL;                         // cabeza[i] = NULL
    }
}

GrafoCamino::~GrafoCamino() {
    for (int i = 0; i < n; i++) {
        NodoAdy* p = *(cabeza + i);                   // cabeza[i]
        while (p != NULL) {
            NodoAdy* borrar = p;
            p = p->getSig();
            delete borrar;
        }
    }
    delete[] cabeza;
}

void GrafoCamino::insertarOrdenado(int u, int v) {
    NodoAdy* nuevo = new NodoAdy(v);
    NodoAdy* p = *(cabeza + u);                       // cabeza[u]
    if (p == NULL || v < p->getDestino()) {
        nuevo->setSig(p);
        *(cabeza + u) = nuevo;                        // cabeza[u] = nuevo
        return;
    }
    while (p->getSig() != NULL && p->getSig()->getDestino() < v) {
        p = p->getSig();
    }
    nuevo->setSig(p->getSig());
    p->setSig(nuevo);
}

bool GrafoCamino::hayArista(int u, int v) const {
    for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {  // cabeza[u]
        if (p->getDestino() == v) {
            return true;
        }
    }
    return false;
}

void GrafoCamino::agregarArista(int u, int v) {
    insertarOrdenado(u, v);
    if (!dirigido) {
        insertarOrdenado(v, u);
    }
}

int GrafoCamino::cantidadAristas() const {
    int nodos = 0;
    for (int i = 0; i < n; i++) {
        for (NodoAdy* p = *(cabeza + i); p != NULL; p = p->getSig()) {  // cabeza[i]
            nodos++;
        }
    }
    return dirigido ? nodos : nodos / 2;
}

void GrafoCamino::mostrar() const {
    for (int u = 0; u < n; u++) {
        cout << char('A' + u) << " ->";
        if (*(cabeza + u) == NULL) {                  // cabeza[u] == NULL
            cout << " (sin vecinos)";
        }
        for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {  // cabeza[u]
            cout << " " << char('A' + p->getDestino());
        }
        cout << endl;
    }
}

int GrafoCamino::caminoMasCorto(int s, int t) const {
    bool* visto = new bool[n];
    int* padre = new int[n];
    for (int i = 0; i < n; i++) {
        *(visto + i) = false;                         // visto[i] = false
        *(padre + i) = -1;                            // padre[i] = -1
    }
    // BFS desde s: visita por niveles, asi el primero en llegar a t usa menos aristas.
    Cola cola;
    *(visto + s) = true;                              // visto[s] = true
    cola.encolar(s);
    while (!cola.estaVacia() && !*(visto + t)) {      // !visto[t]
        int u = cola.desencolar();
        for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {  // cabeza[u]
            int v = p->getDestino();
            if (!*(visto + v)) {                      // !visto[v]
                *(visto + v) = true;                  // visto[v] = true
                *(padre + v) = u;                     // padre[v] = u
                cola.encolar(v);
            }
        }
    }
    int aristas = -1;
    if (!*(visto + t)) {                              // !visto[t]
        cout << "No hay camino de " << char('A' + s) << " a " << char('A' + t) << "." << endl;
    } else {
        // Se sigue padre desde t hasta s: el camino sale al reves y se guarda para darlo vuelta.
        int* camino = new int[n];
        int k = 0;
        for (int x = t; x != -1; x = *(padre + x)) {  // padre[x]
            *(camino + k) = x;                        // camino[k] = x
            k++;
        }
        aristas = k - 1;
        cout << "Camino de " << char('A' + s) << " a " << char('A' + t) << ":";
        for (int j = k - 1; j >= 0; j--) {
            cout << " " << char('A' + *(camino + j));  // camino[j]
            if (j > 0) {
                cout << " ->";
            }
        }
        cout << " (" << aristas << (aristas == 1 ? " arista" : " aristas") << ")" << endl;
        delete[] camino;
    }
    delete[] visto;
    delete[] padre;
    return aristas;
}
