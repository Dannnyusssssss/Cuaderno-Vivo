// Estudio de GrafoMatriz.cpp (ejercicio grafo-matriz, Unidad 2.5): un grafo con
// matriz de adyacencia, Dijkstra con su tabla a mano y la comprobación de
// bipartito con el ciclo impar. La teoría de 2.5.1, 2.5.3 y 2.5.4 enlaza sus
// líneas. Cada línea guarda su texto: si el archivo cambia, el build se detiene
// hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_GRAFO_MATRIZ_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-5-grafos/grafo-matriz',
  archivo: 'GrafoMatriz.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "GrafoMatriz.h"' }],
      tipo: 'directiva',
      corta: 'Trae la declaración de la clase `GrafoMatriz`.',
    },
    {
      lineas: [{ n: 2, texto: '#include "Cola.h"' }],
      tipo: 'directiva',
      corta: 'La `Cola` con nodos, como la de la 1.5: la usa `esBipartito`.',
    },
    {
      lineas: [
        { n: 3, texto: '#include <iostream>' },
        { n: 4, texto: '#include <string>' },
      ],
      tipo: 'directiva',
      corta: '`<iostream>` trae `cout`; `<string>`, los textos de las celdas de la tabla.',
    },
    {
      lineas: [{ n: 6, texto: 'using namespace std;' }],
      tipo: 'declaracion',
      corta: 'Permite escribir `cout`, `string` y `endl` sin `std::`.',
    },
    {
      lineas: [{ n: 10, texto: 'const int INF = 1000000000;' }],
      tipo: 'declaracion',
      corta:
        'El «infinito» de Dijkstra: un número mayor que cualquier camino posible. Significa «todavía no conozco ningún camino».',
      mas: {
        porque:
          'Con 8 vértices, un camino tiene como mucho 7 aristas de peso 99: cuesta 693 o menos. Con el mayor `int`, en cambio, sumarle un peso por descuido lo desbordaría.',
      },
    },
    {
      lineas: [{ n: 13, texto: 'const int ANCHO = 7;' }],
      tipo: 'declaracion',
      corta: 'Ancho de cada columna de la tabla, para que queden alineadas.',
    },
    {
      lineas: [
        { n: 16, texto: 'static void escribirCelda(const string& texto, bool ultima) {' },
        { n: 23, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'Función auxiliar: escribe una celda y la completa con espacios.',
    },
    {
      lineas: [
        { n: 17, texto: '    cout << texto;' },
        { n: 18, texto: '    if (!ultima) {' },
        { n: 19, texto: '        for (int k = static_cast<int>(texto.size()); k < ANCHO; k++) {' },
        { n: 20, texto: '            cout << " ";' },
        { n: 21, texto: '        }' },
        { n: 22, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe el texto y, si no es la última columna, agrega espacios hasta el ancho fijo.',
    },
    {
      lineas: [
        { n: 25, texto: 'GrafoMatriz::GrafoMatriz(int cant, bool esDirigido) {' },
        { n: 35, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'Crea un grafo con `cant` vértices y ninguna arista.',
    },
    {
      lineas: [
        { n: 26, texto: '    n = cant;' },
        { n: 27, texto: '    dirigido = esDirigido;' },
      ],
      tipo: 'sentencia',
      corta: 'Guarda la cantidad de vértices y si las aristas tienen flecha.',
    },
    {
      lineas: [{ n: 28, texto: '    m = new int*[n];' }],
      tipo: 'sentencia',
      corta: 'Reserva el arreglo de filas: `n` punteros.',
      mas: {
        memoria:
          '`m` es un `int**`: apunta a un arreglo de `n` punteros, y cada uno apunta a una fila de `n` enteros. Son n + 1 bloques en el heap, reservados antes de que exista una sola arista.',
      },
    },
    {
      lineas: [
        { n: 29, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 30, texto: '        *(m + i) = new int[n]; // m[i]' },
        { n: 34, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Reserva cada fila, con una casilla por vértice.',
    },
    {
      lineas: [
        { n: 31, texto: '        for (int j = 0; j < n; j++) {' },
        { n: 32, texto: '            *(*(m + i) + j) = 0; // m[i][j] = 0' },
        { n: 33, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Pone toda la fila en 0: 0 significa «no hay arista».',
      mas: {
        error:
          '`new int[n]` no pone ceros. Sin este ciclo habría basura en las casillas, y cada número distinto de 0 se tomaría como una arista.',
      },
    },
    {
      lineas: [
        { n: 37, texto: 'GrafoMatriz::~GrafoMatriz() {' },
        { n: 43, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Libera las filas y después el arreglo de filas, al revés de como se reservaron.',
    },
    {
      lineas: [
        { n: 38, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 39, texto: '        int* fila = *(m + i); // m[i]' },
        { n: 40, texto: '        delete[] fila; // primero cada fila' },
        { n: 41, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Libera cada fila con `delete[]`.',
    },
    {
      lineas: [{ n: 42, texto: '    delete[] m;' }],
      tipo: 'sentencia',
      corta: 'Al final, el arreglo de punteros: antes hacía falta para llegar a las filas.',
    },
    {
      lineas: [
        { n: 45, texto: 'int GrafoMatriz::getN() const {' },
        { n: 46, texto: '    return n;' },
        { n: 47, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Devuelve la cantidad de vértices.',
    },
    {
      lineas: [
        { n: 49, texto: 'bool GrafoMatriz::esDirigido() const {' },
        { n: 50, texto: '    return dirigido;' },
        { n: 51, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Dice si las aristas tienen flecha.',
    },
    {
      lineas: [
        { n: 53, texto: 'int GrafoMatriz::getPeso(int u, int v) const {' },
        { n: 55, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Devuelve el peso de la arista `u -> v`, o 0 si no existe.',
    },
    {
      lineas: [{ n: 54, texto: '    return *(*(m + u) + v); // m[u][v]' }],
      tipo: 'sentencia',
      corta: 'Fila `u` (de dónde sale), columna `v` (adónde llega): una casilla, O(1).',
      mas: {
        porque:
          'Es la gran ventaja de la matriz: la posición de la casilla se calcula, no se busca. Cuesta lo mismo con 8 vértices que con 8000.',
      },
    },
    {
      lineas: [
        { n: 57, texto: 'void GrafoMatriz::agregarArista(int u, int v, int peso) {' },
        { n: 62, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Agrega una arista al grafo escribiendo su peso en la matriz.',
    },
    {
      lineas: [{ n: 58, texto: '    *(*(m + u) + v) = peso; // m[u][v] = peso' }],
      tipo: 'sentencia',
      corta: 'La ida: fila `u`, columna `v`.',
    },
    {
      lineas: [
        { n: 59, texto: '    if (!dirigido) {' },
        { n: 60, texto: '        *(*(m + v) + u) = peso; // m[v][u] = peso' },
        { n: 61, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin flechas, también la vuelta: fila `v`, columna `u`. La matriz queda simétrica.',
      mas: {
        porque:
          'Una arista sin flecha se cruza en los dos sentidos con el mismo costo, y Dijkstra solo mira la fila del vértice donde está.',
      },
    },
    {
      lineas: [
        { n: 64, texto: 'int GrafoMatriz::gradoSalida(int u) const {' },
        { n: 72, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Grado de salida: cuántas aristas salen de `u`.',
    },
    {
      lineas: [
        { n: 65, texto: '    int g = 0;' },
        { n: 66, texto: '    for (int j = 0; j < n; j++) {' },
        { n: 67, texto: '        if (*(*(m + u) + j) != 0) { // m[u][j] != 0' },
        { n: 68, texto: '            g++;' },
        { n: 69, texto: '        }' },
        { n: 70, texto: '    }' },
        { n: 71, texto: '    return g;' },
      ],
      tipo: 'sentencia',
      corta: 'Cuenta los no ceros de la fila `u`. Sin flechas, ese número es el grado del vértice.',
    },
    {
      lineas: [
        { n: 74, texto: 'int GrafoMatriz::gradoEntrada(int v) const {' },
        { n: 82, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Grado de entrada: cuántas aristas llegan a `v`.',
    },
    {
      lineas: [
        { n: 75, texto: '    int g = 0;' },
        { n: 76, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 77, texto: '        if (*(*(m + i) + v) != 0) { // m[i][v] != 0' },
        { n: 78, texto: '            g++;' },
        { n: 79, texto: '        }' },
        { n: 80, texto: '    }' },
        { n: 81, texto: '    return g;' },
      ],
      tipo: 'sentencia',
      corta: 'Lo mismo por la columna `v`: cambia la fila `i` y la columna queda fija.',
    },
    {
      lineas: [
        { n: 84, texto: 'int GrafoMatriz::cantidadAristas() const {' },
        { n: 90, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Cuenta las aristas del grafo.',
    },
    {
      lineas: [
        { n: 85, texto: '    int suma = 0;' },
        { n: 86, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 87, texto: '        suma += gradoSalida(i);' },
        { n: 88, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Suma los grados de salida de todos los vértices.',
    },
    {
      lineas: [{ n: 89, texto: '    return dirigido ? suma : suma / 2;' }],
      tipo: 'sentencia',
      corta:
        'Con flechas, cada arista sale de un solo vértice. Sin flechas se contó en sus dos extremos, y se divide entre 2.',
    },
    {
      lineas: [
        { n: 92, texto: 'void GrafoMatriz::mostrar() const {' },
        { n: 109, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Dibuja la matriz con las letras de las filas y las columnas.',
    },
    {
      lineas: [
        { n: 93, texto: '    cout << " ";' },
        { n: 94, texto: '    for (int j = 0; j < n; j++) {' },
        { n: 95, texto: '        cout << char(\'A\' + j) << (j < n - 1 ? " " : "");' },
        { n: 96, texto: '    }' },
        { n: 97, texto: '    cout << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'La cabecera: las letras de las columnas.',
    },
    {
      lineas: [
        { n: 98, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 99, texto: '        cout << char(\'A\' + i) << " | ";' },
        { n: 108, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Cada renglón empieza con la letra de su fila.',
    },
    {
      lineas: [
        { n: 100, texto: '        for (int j = 0; j < n; j++) {' },
        { n: 101, texto: '            int x = *(*(m + i) + j); // m[i][j]' },
        { n: 102, texto: '            cout << x;' },
        { n: 103, texto: '            if (j < n - 1) {' },
        { n: 104, texto: '                cout << (x > 9 ? " " : " ");' },
        { n: 105, texto: '            }' },
        { n: 106, texto: '        }' },
        { n: 107, texto: '        cout << endl;' },
      ],
      tipo: 'sentencia',
      corta:
        'Escribe las casillas; tras un número de dos cifras va un espacio menos, para no correr las columnas.',
    },
    {
      lineas: [
        {
          n: 111,
          texto:
            'void GrafoMatriz::imprimirFila(const int* d, const int* pi, const bool* S, int u) const {',
        },
        { n: 136, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe una fila de la tabla de Dijkstra, la misma que se hace a mano.',
    },
    {
      lineas: [
        { n: 112, texto: '    if (u == -1) {' },
        { n: 113, texto: '        cout << " inicio ";' },
        { n: 114, texto: '    } else {' },
        { n: 115, texto: '        cout << " elige " << char(\'A\' + u) << " ";' },
        { n: 116, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El rótulo: «inicio» (cuando `u` es −1) o el vértice elegido en esta vuelta.',
    },
    {
      lineas: [
        { n: 117, texto: '    for (int v = 0; v < n; v++) {' },
        { n: 118, texto: '        string celda;' },
      ],
      tipo: 'sentencia',
      corta: 'Una celda por vértice.',
    },
    {
      lineas: [
        { n: 119, texto: '        if (u != -1 && v != u && *(S + v)) { // S[v]' },
        { n: 120, texto: '            celda = "-";' },
      ],
      tipo: 'sentencia',
      corta:
        'Si `v` ya era definitivo de una vuelta anterior, un guion: su distancia ya no cambia.',
    },
    {
      lineas: [
        { n: 121, texto: '        } else if (*(d + v) == INF) { // d[v] == INF' },
        { n: 122, texto: '            celda = "INF";' },
      ],
      tipo: 'sentencia',
      corta: 'Si todavía no se conoce ningún camino, `INF`.',
    },
    {
      lineas: [
        { n: 123, texto: '        } else {' },
        { n: 124, texto: '            celda = to_string(*(d + v)); // d[v]' },
        { n: 125, texto: '            if (*(pi + v) != -1) { // pi[v] != -1' },
        { n: 126, texto: '                celda += ",";' },
        { n: 127, texto: "                celda += char('A' + *(pi + v)); // pi[v]" },
        { n: 128, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta: 'Si no, la mejor distancia conocida y, tras la coma, desde qué vértice se llega.',
    },
    {
      lineas: [
        { n: 129, texto: '            if (v == u) {' },
        { n: 130, texto: '                celda += "*";' },
        { n: 131, texto: '            }' },
        { n: 132, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'El elegido lleva un asterisco: en esta fila se vuelve definitivo.',
    },
    {
      lineas: [
        { n: 133, texto: '        escribirCelda(celda, v == n - 1);' },
        { n: 134, texto: '    }' },
        { n: 135, texto: '    cout << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe la celda con su ancho y, al final, cambia de línea.',
    },
    {
      lineas: [
        { n: 138, texto: 'void GrafoMatriz::imprimirCamino(const int* pi, int v) const {' },
        { n: 144, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe el camino desde el origen hasta `v`, siguiendo `pi` hacia atrás.',
    },
    {
      lineas: [
        { n: 139, texto: '    if (*(pi + v) != -1) { // pi[v] != -1' },
        { n: 140, texto: '        imprimirCamino(pi, *(pi + v)); // pi[v]' },
        { n: 141, texto: '        cout << " -> ";' },
        { n: 142, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Si `v` tiene predecesor, primero escribe el camino hasta él y después la flecha.',
      mas: {
        porque:
          '`pi` va del destino al origen, al revés de como se lee. La recursión lo da vuelta: cada llamada espera a que se escriba lo anterior antes de escribir su letra.',
      },
    },
    {
      lineas: [{ n: 143, texto: "    cout << char('A' + v);" }],
      tipo: 'sentencia',
      corta: 'Al volver, escribe `v`. El caso base es el origen, que no tiene predecesor.',
    },
    {
      lineas: [
        { n: 146, texto: 'void GrafoMatriz::dijkstra(int s) const {' },
        { n: 209, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Distancias mínimas desde `s` hasta todos los demás, con la tabla y los caminos.',
    },
    {
      lineas: [
        { n: 147, texto: '    int* d = new int[n];' },
        { n: 148, texto: '    int* pi = new int[n];' },
        { n: 149, texto: '    bool* S = new bool[n];' },
      ],
      tipo: 'sentencia',
      corta:
        'Tres arreglos: la mejor distancia conocida, el predecesor en ese camino y si ya es definitiva.',
    },
    {
      lineas: [
        { n: 150, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 151, texto: '        *(d + i) = INF; // d[i] = INF' },
        { n: 152, texto: '        *(pi + i) = -1; // pi[i] = -1' },
        { n: 153, texto: '        *(S + i) = false; // S[i] = false' },
        { n: 154, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Al empezar no se conoce ningún camino: todo en `INF`, sin predecesor y nadie definitivo.',
    },
    {
      lineas: [{ n: 155, texto: '    *(d + s) = 0; // d[s] = 0' }],
      tipo: 'sentencia',
      corta: 'El origen está a 0 de sí mismo. Por eso será el primer elegido.',
    },
    {
      lineas: [
        {
          n: 156,
          texto:
            '    cout << "Dijkstra desde " << char(\'A\' + s) << " (cada celda: d,pi; * = se vuelve definitiva;"',
        },
        { n: 157, texto: '         << " - = ya lo era)" << endl;' },
        { n: 158, texto: '    cout << " ";' },
        { n: 159, texto: '    for (int v = 0; v < n; v++) {' },
        { n: 160, texto: "        escribirCelda(string(1, char('A' + v)), v == n - 1);" },
        { n: 161, texto: '    }' },
        { n: 162, texto: '    cout << endl;' },
        { n: 163, texto: '    imprimirFila(d, pi, S, -1);' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe el título, las columnas y la fila de inicio de la tabla.',
    },
    {
      lineas: [
        { n: 165, texto: '    for (int vuelta = 0; vuelta < n; vuelta++) {' },
        { n: 193, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Una vuelta por vértice: cada una deja un vértice definitivo, así que n vueltas alcanzan.',
    },
    {
      lineas: [
        { n: 167, texto: '        int u = -1;' },
        { n: 168, texto: '        for (int v = 0; v < n; v++) {' },
        { n: 172, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Busca al elegido: `u` empieza en −1 (ninguno) y se recorren todos los vértices.',
    },
    {
      lineas: [
        {
          n: 169,
          texto:
            '            if (!*(S + v) && (u == -1 || *(d + v) < *(d + u))) { // !S[v] && (u == -1 || d[v] < d[u])',
        },
        { n: 170, texto: '                u = v;' },
        { n: 171, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta: 'Entre los no definitivos, se queda con el de menor `d`.',
      mas: {
        porque:
          'Es el único cuya distancia ya no puede bajar: cualquier otro camino hasta él pasaría por otro no definitivo, que ya está igual de lejos o más, y los pesos solo suman.',
        como: 'Compara con `<` estricto: en un empate gana el primero, en orden alfabético. Con cualquiera de los dos las distancias finales son las mismas.',
      },
    },
    {
      lineas: [
        { n: 173, texto: '        if (*(d + u) == INF) { // d[u] == INF' },
        {
          n: 174,
          texto:
            '            cout << " Los que faltan tienen d = INF: no hay camino hasta ellos." << endl;',
        },
        { n: 175, texto: '            break;' },
        { n: 176, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si el menor está en `INF`, a ninguno de los que faltan se llega desde `s`: se termina.',
    },
    {
      lineas: [{ n: 177, texto: '        *(S + u) = true; // S[u] = true' }],
      tipo: 'sentencia',
      corta: 'El elegido pasa a `S`: su distancia es definitiva.',
    },
    {
      lineas: [
        { n: 179, texto: '        for (int v = 0; v < n; v++) {' },
        { n: 180, texto: '            int peso = *(*(m + u) + v); // m[u][v]' },
        { n: 191, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre la fila de `u`: una casilla por posible vecino.',
    },
    {
      lineas: [
        { n: 181, texto: '            if (peso == 0) {' },
        { n: 182, texto: '                continue;' },
        { n: 183, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta: 'Un 0 en la matriz es que no hay arista: pasa al siguiente.',
      mas: {
        error:
          'Sin esta pregunta, el 0 se sumaría como si fuera una arista gratis, y desde `u` se «llegaría» a todos sin costo.',
      },
    },
    {
      lineas: [
        { n: 184, texto: '            if (*(S + v)) { // S[v]' },
        { n: 185, texto: '                continue;' },
        { n: 186, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si `v` ya es definitivo, no se toca: se eligió antes, con una distancia menor o igual.',
    },
    {
      lineas: [
        { n: 187, texto: '            if (*(d + u) + peso < *(d + v)) { // d[u] + peso < d[v]' },
        { n: 190, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        '¿Llegar a `v` pasando por `u` cuesta menos que el mejor camino conocido? Si no, nada cambia.',
    },
    {
      lineas: [
        { n: 188, texto: '                *(d + v) = *(d + u) + peso; // d[v] = d[u] + peso' },
      ],
      tipo: 'sentencia',
      corta: 'Guarda la nueva distancia de `v`: la de `u` más el peso de la arista.',
    },
    {
      lineas: [{ n: 189, texto: '                *(pi + v) = u; // pi[v] = u' }],
      tipo: 'sentencia',
      corta: 'Anota que a `v` se llega desde `u`.',
    },
    {
      lineas: [{ n: 192, texto: '        imprimirFila(d, pi, S, u);' }],
      tipo: 'sentencia',
      corta: 'Escribe la fila de esta vuelta, con las distancias ya relajadas.',
    },
    {
      lineas: [
        {
          n: 195,
          texto: '    cout << "Caminos minimos desde " << char(\'A\' + s) << ":" << endl;',
        },
        { n: 196, texto: '    for (int v = 0; v < n; v++) {' },
        { n: 197, texto: '        cout << " " << char(\'A\' + v) << ": ";' },
        { n: 205, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El resultado: un renglón por vértice.',
    },
    {
      lineas: [
        { n: 198, texto: '        if (*(d + v) == INF) { // d[v] == INF' },
        { n: 199, texto: '            cout << "inalcanzable" << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Si quedó en `INF`, no hay camino.',
    },
    {
      lineas: [
        { n: 200, texto: '        } else {' },
        { n: 201, texto: '            cout << "costo " << *(d + v) << ", camino "; // d[v]' },
        { n: 202, texto: '            imprimirCamino(pi, v);' },
        { n: 203, texto: '            cout << endl;' },
        { n: 204, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Si no, su costo y el camino reconstruido.',
    },
    {
      lineas: [
        { n: 206, texto: '    delete[] d;' },
        { n: 207, texto: '    delete[] pi;' },
        { n: 208, texto: '    delete[] S;' },
      ],
      tipo: 'sentencia',
      corta: 'Libera los tres arreglos.',
    },
    {
      lineas: [
        {
          n: 211,
          texto: 'void GrafoMatriz::imprimirCiclo(int u, int v, const int* padre) const {',
        },
        { n: 246, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Cuando el reparto falla, escribe el ciclo impar que lo demuestra.',
      mas: {
        como: '`u` y `v` son vecinos del mismo grupo. Los dos caminos que suben por `padre` se juntan en un antepasado común: esos dos caminos y la arista entre `u` y `v` forman un ciclo.',
      },
    },
    {
      lineas: [
        { n: 214, texto: '    bool* deV = new bool[n];' },
        { n: 215, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 216, texto: '        *(deV + i) = false; // deV[i] = false' },
        { n: 217, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Un arreglo de marcas, todas en falso.',
    },
    {
      lineas: [
        { n: 218, texto: '    for (int x = v; x != -1; x = *(padre + x)) { // padre[x]' },
        { n: 219, texto: '        *(deV + x) = true; // deV[x] = true' },
        { n: 220, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sube desde `v` hasta el origen y marca a `v` y a todos sus antepasados.',
    },
    {
      lineas: [
        { n: 221, texto: '    int comun = u;' },
        { n: 222, texto: '    while (!*(deV + comun)) { // !deV[comun]' },
        { n: 223, texto: '        comun = *(padre + comun); // padre[comun]' },
        { n: 224, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sube desde `u` hasta el primer marcado: ahí se juntan los dos caminos.',
    },
    {
      lineas: [{ n: 225, texto: '    int aristas = 1;' }],
      tipo: 'sentencia',
      corta: 'Empieza en 1: la arista entre `u` y `v`, la que cierra el ciclo.',
    },
    {
      lineas: [
        { n: 226, texto: '    cout << "Ciclo impar: ";' },
        { n: 227, texto: '    for (int x = u; x != comun; x = *(padre + x)) { // padre[x]' },
        { n: 228, texto: '        cout << char(\'A\' + x) << " -> ";' },
        { n: 229, texto: '        aristas++;' },
        { n: 230, texto: '    }' },
        { n: 231, texto: "    cout << char('A' + comun);" },
      ],
      tipo: 'sentencia',
      corta: 'Escribe el tramo de `u` hasta el antepasado común, contando sus aristas.',
    },
    {
      lineas: [
        { n: 233, texto: '    int* tramo = new int[n];' },
        { n: 234, texto: '    int k = 0;' },
        { n: 235, texto: '    for (int x = v; x != comun; x = *(padre + x)) { // padre[x]' },
        { n: 236, texto: '        *(tramo + k) = x; // tramo[k] = x' },
        { n: 237, texto: '        k++;' },
        { n: 238, texto: '        aristas++;' },
        { n: 239, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Guarda el tramo de `v` en un arreglo: subiendo sale al revés de como hay que escribirlo.',
    },
    {
      lineas: [
        { n: 240, texto: '    for (int j = k - 1; j >= 0; j--) {' },
        { n: 241, texto: '        cout << " -> " << char(\'A\' + *(tramo + j)); // tramo[j]' },
        { n: 242, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe ese tramo desde el final: del antepasado común hacia `v`.',
    },
    {
      lineas: [
        {
          n: 243,
          texto: '    cout << " -> " << char(\'A\' + u) << " (" << aristas << " aristas)" << endl;',
        },
      ],
      tipo: 'sentencia',
      corta: 'Cierra el ciclo volviendo a `u` y dice cuántas aristas tiene.',
    },
    {
      lineas: [
        { n: 244, texto: '    delete[] deV;' },
        { n: 245, texto: '    delete[] tramo;' },
      ],
      tipo: 'sentencia',
      corta: 'Libera los dos arreglos.',
    },
    {
      lineas: [
        { n: 248, texto: 'bool GrafoMatriz::esBipartito() const {' },
        { n: 304, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Reparte los vértices en dos grupos con un recorrido en anchura; si no se puede, escribe por qué.',
    },
    {
      lineas: [
        {
          n: 249,
          texto: '    int* color = new int[n]; // 0 = grupo 1, 1 = grupo 2, -1 = sin grupo',
        },
        { n: 250, texto: '    int* padre = new int[n]; // de quien recibio su grupo' },
      ],
      tipo: 'sentencia',
      corta: 'El grupo de cada vértice (−1 = sin grupo) y de quién lo recibió.',
    },
    {
      lineas: [
        { n: 251, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 252, texto: '        *(color + i) = -1; // color[i] = -1' },
        { n: 253, texto: '        *(padre + i) = -1; // padre[i] = -1' },
        { n: 254, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Al empezar, nadie tiene grupo.',
    },
    {
      lineas: [{ n: 255, texto: '    Cola cola;' }],
      tipo: 'declaracion',
      corta: 'La cola de vértices que ya tienen grupo y cuyos vecinos faltan por revisar.',
    },
    {
      lineas: [
        { n: 257, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 285, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Prueba con cada vértice como comienzo, por si el grafo tiene varias componentes.',
    },
    {
      lineas: [
        { n: 258, texto: '        if (*(color + i) != -1) { // color[i] != -1' },
        { n: 259, texto: '            continue;' },
        { n: 260, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Si ya tiene grupo, su componente ya se revisó.',
    },
    {
      lineas: [
        { n: 261, texto: '        *(color + i) = 0; // color[i] = 0' },
        { n: 262, texto: '        cola.encolar(i);' },
      ],
      tipo: 'sentencia',
      corta: 'El primero de la componente va al grupo 1 y entra a la cola.',
      mas: {
        porque:
          'Da igual en cuál empiece: si hay un reparto, intercambiar los dos grupos da otro también válido. Elegir uno no descarta nada.',
      },
    },
    {
      lineas: [
        { n: 263, texto: '        while (!cola.estaVacia()) {' },
        { n: 264, texto: '            int u = cola.desencolar();' },
        { n: 284, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Mientras haya vértices en la cola, saca el del frente para revisar a sus vecinos.',
    },
    {
      lineas: [
        { n: 266, texto: '            for (int v = 0; v < n; v++) {' },
        {
          n: 267,
          texto:
            '                if (*(*(m + u) + v) == 0 && *(*(m + v) + u) == 0) { // m[u][v] == 0 && m[v][u] == 0',
        },
        { n: 268, texto: '                    continue;' },
        { n: 269, texto: '                }' },
        { n: 283, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Recorre los posibles vecinos y salta los que no están unidos a `u` en ningún sentido.',
      mas: {
        porque:
          'Ser bipartito solo depende de quién está unido con quién. Por eso se miran las dos casillas, `m[u][v]` y `m[v][u]`: las flechas no importan.',
      },
    },
    {
      lineas: [{ n: 270, texto: '                if (*(color + v) == -1) { // color[v] == -1' }],
      tipo: 'sentencia',
      corta: '`v` todavía no tiene grupo.',
    },
    {
      lineas: [
        {
          n: 271,
          texto: '                    *(color + v) = 1 - *(color + u); // color[v] = 1 - color[u]',
        },
      ],
      tipo: 'sentencia',
      corta: 'Le da el grupo contrario al de `u`: `1 - 0` es 1 y `1 - 1` es 0.',
    },
    {
      lineas: [
        { n: 272, texto: '                    *(padre + v) = u; // padre[v] = u' },
        { n: 273, texto: '                    cola.encolar(v);' },
      ],
      tipo: 'sentencia',
      corta: 'Anota de quién recibió su grupo y lo encola para revisar después a sus vecinos.',
    },
    {
      lineas: [
        {
          n: 274,
          texto:
            '                } else if (*(color + v) == *(color + u)) { // color[v] == color[u]',
        },
        { n: 282, texto: '                }' },
      ],
      tipo: 'sentencia',
      corta: '`v` ya tenía grupo, es el mismo que el de `u`, y son vecinos: choque.',
      mas: {
        porque:
          'No hay otro reparto que probar: salvo intercambiar los dos grupos, cada grupo quedó obligado por el de un vecino. El choque prueba que no se puede.',
      },
    },
    {
      lineas: [
        {
          n: 275,
          texto:
            '                    cout << "No es bipartito: " << char(\'A\' + u) << " y " << char(\'A\' + v)',
        },
        {
          n: 276,
          texto:
            '                         << " son vecinos y los dos estan en el grupo " << *(color + u) + 1 // color[u]',
        },
        { n: 277, texto: '                         << "." << endl;' },
        { n: 278, texto: '                    imprimirCiclo(u, v, padre);' },
      ],
      tipo: 'sentencia',
      corta: 'Dice qué dos vértices chocan y escribe el ciclo impar.',
    },
    {
      lineas: [
        { n: 279, texto: '                    delete[] color;' },
        { n: 280, texto: '                    delete[] padre;' },
        { n: 281, texto: '                    return false;' },
      ],
      tipo: 'sentencia',
      corta: 'Libera los arreglos antes de salir y devuelve `false`.',
      mas: {
        error:
          'Este `return` está en medio del método: sin los `delete[]` aquí, los dos arreglos quedarían perdidos en el heap.',
      },
    },
    {
      lineas: [
        { n: 286, texto: '    cout << "Es bipartito:";' },
        { n: 287, texto: '    for (int grupo = 0; grupo < 2; grupo++) {' },
        { n: 288, texto: '        cout << (grupo == 0 ? " grupo 1 =" : "; grupo 2 =");' },
        { n: 299, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Se revisó todo sin choques: es bipartito. Escribe cada grupo.',
    },
    {
      lineas: [
        { n: 289, texto: '        int cuantos = 0;' },
        { n: 290, texto: '        for (int i = 0; i < n; i++) {' },
        { n: 291, texto: '            if (*(color + i) == grupo) { // color[i] == grupo' },
        { n: 292, texto: '                cout << " " << char(\'A\' + i);' },
        { n: 293, texto: '                cuantos++;' },
        { n: 294, texto: '            }' },
        { n: 295, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe los vértices de ese grupo y los cuenta.',
    },
    {
      lineas: [
        { n: 296, texto: '        if (cuantos == 0) {' },
        { n: 297, texto: '            cout << " (vacio)";' },
        { n: 298, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Un grupo puede quedar vacío: un solo vértice sin aristas también es bipartito.',
    },
    {
      lineas: [
        { n: 300, texto: '    cout << endl;' },
        { n: 301, texto: '    delete[] color;' },
        { n: 302, texto: '    delete[] padre;' },
        { n: 303, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Termina la línea, libera los arreglos y devuelve `true`.',
    },
  ],
};
