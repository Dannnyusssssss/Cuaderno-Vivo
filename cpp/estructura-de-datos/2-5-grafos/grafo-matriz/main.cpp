#include <iostream>
#include <string>
#include "GrafoMatriz.h"

using namespace std;

// Los mismos topes que el editor de grafos de la pagina, para probar los mismos grafos.
const int MAX_VERTICES = 8;
const int MAX_ARISTAS = 20;
const int MAX_PESO = 99;

// Pide un entero hasta que se escriba uno valido. Devuelve false si se acaba la entrada.
bool leerEntero(const char* mensaje, int& valor) {
    while (true) {
        cout << mensaje;
        if (cin >> valor) {
            return true;
        }
        if (cin.eof()) {
            return false;
        }
        cout << "Entrada invalida: escribe un numero entero." << endl;
        cin.clear();
        cin.ignore(10000, '\n');
    }
}

// Como leerEntero, pero vuelve a pedir el dato hasta que este entre minimo y maximo.
bool leerEnRango(const char* mensaje, int minimo, int maximo, int& valor) {
    while (true) {
        cout << mensaje << " (" << minimo << " a " << maximo << "): ";
        if (cin >> valor) {
            if (valor >= minimo && valor <= maximo) {
                return true;
            }
            cout << "Fuera de rango." << endl;
        } else {
            if (cin.eof()) {
                return false;
            }
            cout << "Entrada invalida: escribe un numero entero." << endl;
            cin.clear();
            cin.ignore(10000, '\n');
        }
    }
}

// Pide 1 (si) o 0 (no). Devuelve false si se acaba la entrada.
bool leerSiNo(const char* mensaje, bool& valor) {
    while (true) {
        int x = 0;
        cout << mensaje << " (1 = si, 0 = no): ";
        if (cin >> x) {
            if (x == 0 || x == 1) {
                valor = x == 1;
                return true;
            }
            cout << "Responde 1 o 0." << endl;
        } else {
            if (cin.eof()) {
                return false;
            }
            cout << "Entrada invalida: escribe 1 o 0." << endl;
            cin.clear();
            cin.ignore(10000, '\n');
        }
    }
}

// Pide un vertice por su letra (A, B, C...; vale en minuscula) hasta que exista.
// Devuelve false si se acaba la entrada.
bool leerVertice(const char* mensaje, int n, int& v) {
    char ultima = char('A' + n - 1);
    while (true) {
        cout << mensaje << " (A";
        if (n > 1) {
            cout << " a " << ultima;
        }
        cout << "): ";
        string texto;
        if (!(cin >> texto)) {
            return false;
        }
        if (texto.size() == 1) {
            char c = texto.at(0);
            if (c >= 'a' && c <= 'z') {
                c = char(c - 'a' + 'A');
            }
            if (c >= 'A' && c <= ultima) {
                v = c - 'A';
                return true;
            }
        }
        cout << "Vertice invalido: escribe una letra de A a " << ultima << "." << endl;
    }
}

// Escribe la arista con su flecha (A->B) o sin ella (A-B).
void escribirArista(int u, int v, bool dirigido) {
    cout << char('A' + u) << (dirigido ? "->" : "-") << char('A' + v);
}

// Escribe el grado de cada vertice y la cuenta que lo comprueba.
void mostrarGrados(const GrafoMatriz& g) {
    int suma = 0;
    for (int i = 0; i < g.getN(); i++) {
        if (g.esDirigido()) {
            cout << char('A' + i) << ": sale " << g.gradoSalida(i) << ", entra "
                 << g.gradoEntrada(i) << endl;
        } else {
            cout << "grado(" << char('A' + i) << ") = " << g.gradoSalida(i) << endl;
        }
        suma += g.gradoSalida(i);
    }
    if (g.esDirigido()) {
        cout << "Aristas = " << g.cantidadAristas() << " = suma de las salidas = suma de las entradas"
             << endl;
    } else {
        cout << "Suma de grados = " << suma << " = 2 x " << g.cantidadAristas() << " aristas" << endl;
    }
}

int main() {
    int n = 0;
    bool dirigido = false;
    bool conPesos = false;
    if (!leerEnRango("Vertices", 1, MAX_VERTICES, n) || !leerSiNo("Dirigido", dirigido) ||
        !leerSiNo("Con pesos", conPesos)) {
        cout << endl << "No hay mas datos." << endl;
        return 0;
    }
    GrafoMatriz g(n, dirigido);
    cout << "Grafo " << (dirigido ? "dirigido" : "no dirigido") << (conPesos ? " con" : " sin")
         << " pesos, vertices de A a " << char('A' + n - 1) << "." << endl;
    int opcion = -1;
    int u = 0;
    int v = 0;
    int peso = 1;
    do {
        cout << endl
             << "1. Agregar arista  2. Mostrar matriz  3. Grados  4. Dijkstra  5. Bipartito  0. Salir"
             << endl;
        if (!leerEntero("Opcion: ", opcion)) {
            cout << endl << "No hay mas datos." << endl;
            return 0;
        }
        switch (opcion) {
            case 1:
                if (g.cantidadAristas() == MAX_ARISTAS) {
                    cout << "Ya hay " << MAX_ARISTAS << " aristas: es el tope." << endl;
                    break;
                }
                if (!leerVertice("Desde", n, u) || !leerVertice("Hacia", n, v)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                if (u == v) {
                    cout << "Una arista no puede ir de un vertice a si mismo (seria un lazo)." << endl;
                    break;
                }
                if (g.getPeso(u, v) != 0) {
                    cout << "La arista ";
                    escribirArista(u, v, dirigido);
                    cout << " ya esta.";
                    if (!dirigido) {
                        cout << " Sin flechas, " << char('A' + u) << "-" << char('A' + v) << " y "
                             << char('A' + v) << "-" << char('A' + u) << " son la misma.";
                    }
                    cout << endl;
                    break;
                }
                peso = 1;
                if (conPesos && !leerEnRango("Peso", 1, MAX_PESO, peso)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                g.agregarArista(u, v, peso);
                cout << "Arista ";
                escribirArista(u, v, dirigido);
                if (conPesos) {
                    cout << " con peso " << peso;
                }
                cout << ": listo." << endl;
                break;
            case 2:
                g.mostrar();
                break;
            case 3:
                mostrarGrados(g);
                break;
            case 4:
                if (!leerVertice("Origen", n, u)) {
                    cout << endl << "No hay mas datos." << endl;
                    return 0;
                }
                g.dijkstra(u);
                break;
            case 5:
                g.esBipartito();
                break;
            case 0:
                cout << "Fin." << endl;
                break;
            default:
                cout << "Opcion invalida: elige 0, 1, 2, 3, 4 o 5." << endl;
                break;
        }
    } while (opcion != 0);
    return 0;
}
