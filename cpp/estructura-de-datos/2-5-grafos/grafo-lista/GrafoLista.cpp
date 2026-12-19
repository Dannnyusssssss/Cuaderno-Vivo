#include "GrafoLista.h"
#include "Cola.h"
#include <cstddef>
#include <iostream>

using namespace std;

GrafoLista::GrafoLista(int cant, bool esDirigido, bool esPonderado) {
    n = cant;
    dirigido = esDirigido;
    conPesos = esPonderado;
    tiempo = 0;
    cabeza = new NodoAdy*[n];
    for (int i = 0; i < n; i++) {
        *(cabeza + i) = NULL;                         // cabeza[i] = NULL
    }
}

GrafoLista::~GrafoLista() {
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

void GrafoLista::insertarOrdenado(int u, int v, int peso) {
    NodoAdy* nuevo = new NodoAdy(v, peso);
    NodoAdy* p = *(cabeza + u);                       // cabeza[u]
    // Lista vacia, o v va antes que el primero: el nuevo pasa a ser la cabeza.
    if (p == NULL || v < p->getDestino()) {
        nuevo->setSig(p);
        *(cabeza + u) = nuevo;                        // cabeza[u] = nuevo
        return;
    }
    // Avanzar hasta el ultimo vecino menor que v y enganchar el nuevo detras.
    while (p->getSig() != NULL && p->getSig()->getDestino() < v) {
        p = p->getSig();
    }
    nuevo->setSig(p->getSig());
    p->setSig(nuevo);
}

bool GrafoLista::hayArista(int u, int v) const {
    for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {  // cabeza[u]
        if (p->getDestino() == v) {
            return true;
        }
    }
    return false;
}

void GrafoLista::agregarArista(int u, int v, int peso) {
    insertarOrdenado(u, v, peso);
    if (!dirigido) {
        insertarOrdenado(v, u, peso);
    }
}

int GrafoLista::cantidadAristas() const {
    int nodos = 0;
    for (int i = 0; i < n; i++) {
        for (NodoAdy* p = *(cabeza + i); p != NULL; p = p->getSig()) {  // cabeza[i]
            nodos++;
        }
    }
    return dirigido ? nodos : nodos / 2;
}

void GrafoLista::mostrar() const {
    for (int u = 0; u < n; u++) {
        cout << char('A' + u) << " ->";
        if (*(cabeza + u) == NULL) {                  // cabeza[u] == NULL
            cout << " (sin vecinos)";
        }
        for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {  // cabeza[u]
            cout << " " << char('A' + p->getDestino());
            if (conPesos) {
                cout << "(" << p->getPeso() << ")";
            }
        }
        cout << endl;
    }
}

void GrafoLista::escribirArista(int u, int v) const {
    cout << char('A' + u) << (dirigido ? "->" : "-") << char('A' + v);
}

void GrafoLista::bfs(int s) const {
    bool* visto = new bool[n];
    int* nivel = new int[n];                          // aristas desde s
    int* padre = new int[n];
    for (int i = 0; i < n; i++) {
        *(visto + i) = false;                         // visto[i] = false
        *(nivel + i) = -1;                            // nivel[i] = -1
        *(padre + i) = -1;                            // padre[i] = -1
    }
    Cola cola;
    // Se marca al encolar, no al sacar: asi nadie entra dos veces a la cola.
    *(visto + s) = true;                              // visto[s] = true
    *(nivel + s) = 0;                                 // nivel[s] = 0
    cola.encolar(s);
    cout << "Orden BFS desde " << char('A' + s) << ":";
    while (!cola.estaVacia()) {
        int u = cola.desencolar();
        cout << " " << char('A' + u);
        for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {  // cabeza[u]
            int v = p->getDestino();
            if (!*(visto + v)) {                      // !visto[v]
                *(visto + v) = true;                  // visto[v] = true
                *(nivel + v) = *(nivel + u) + 1;      // nivel[v] = nivel[u] + 1
                *(padre + v) = u;                     // padre[v] = u
                cola.encolar(v);
            }
        }
    }
    cout << endl;
    for (int i = 0; i < n; i++) {
        cout << "  " << char('A' + i) << ": ";
        if (!*(visto + i)) {                          // !visto[i]
            cout << "no se llega desde " << char('A' + s) << endl;
            continue;
        }
        cout << "nivel " << *(nivel + i) << ", padre ";  // nivel[i]
        if (*(padre + i) == -1) {                     // padre[i] == -1
            cout << "-";
        } else {
            cout << char('A' + *(padre + i));         // padre[i]
        }
        cout << endl;
    }
    delete[] visto;
    delete[] nivel;
    delete[] padre;
}

const char* GrafoLista::tipoArista(int u, int v, const int* estado, const int* d) const {
    if (*(estado + v) == 1) {                         // estado[v] == 1
        return "retroceso";
    }
    if (*(d + u) < *(d + v)) {                        // d[u] < d[v]
        return "avance";
    }
    return "cruce";
}

void GrafoLista::dfsVisitar(int u, int* estado, int* d, int* f, int* padre) {
    *(estado + u) = 1;                                // estado[u] = 1
    *(d + u) = ++tiempo;                              // d[u] = ++tiempo
    for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) {  // cabeza[u]
        int v = p->getDestino();
        if (*(estado + v) == 0) {                     // estado[v] == 0
            cout << "  ";
            escribirArista(u, v);
            cout << ": arbol" << endl;
            *(padre + v) = u;                         // padre[v] = u
            dfsVisitar(v, estado, d, f, padre);
        } else if (dirigido || (*(estado + v) == 1 && v != *(padre + u))) {  // dirigido || (estado[v] == 1 && v != padre[u])
            // Sin flechas, la arista al padre y la que ya se miro desde el otro lado no se repiten.
            cout << "  ";
            escribirArista(u, v);
            cout << ": " << tipoArista(u, v, estado, d) << endl;
        }
    }
    *(estado + u) = 2;                                // estado[u] = 2
    *(f + u) = ++tiempo;                              // f[u] = ++tiempo
}

void GrafoLista::dfs(int s) {
    int* estado = new int[n];                         // 0 = blanco, 1 = gris, 2 = negro
    int* d = new int[n];
    int* f = new int[n];
    int* padre = new int[n];
    for (int i = 0; i < n; i++) {
        *(estado + i) = 0;                            // estado[i] = 0
        *(d + i) = 0;                                 // d[i] = 0
        *(f + i) = 0;                                 // f[i] = 0
        *(padre + i) = -1;                            // padre[i] = -1
    }
    tiempo = 0;
    cout << "DFS desde " << char('A' + s) << " (cada arista que se mira, con su tipo):" << endl;
    dfsVisitar(s, estado, d, f, padre);
    for (int i = 0; i < n; i++) {
        if (*(estado + i) == 0) {                     // estado[i] == 0
            cout << "  " << char('A' + i) << " sigue sin descubrir: empieza otro arbol desde el"
                 << endl;
            dfsVisitar(i, estado, d, f, padre);
        }
    }
    cout << "Orden DFS:";
    for (int t = 1; t <= 2 * n; t++) {
        for (int i = 0; i < n; i++) {
            if (*(d + i) == t) {                      // d[i] == t
                cout << " " << char('A' + i);
            }
        }
    }
    cout << endl;
    for (int i = 0; i < n; i++) {
        cout << "  " << char('A' + i) << ": d=" << *(d + i);  // d[i]
        cout << " f=" << *(f + i) << ", padre ";              // f[i]
        if (*(padre + i) == -1) {                     // padre[i] == -1
            cout << "-";
        } else {
            cout << char('A' + *(padre + i));         // padre[i]
        }
        cout << endl;
    }
    delete[] estado;
    delete[] d;
    delete[] f;
    delete[] padre;
}
