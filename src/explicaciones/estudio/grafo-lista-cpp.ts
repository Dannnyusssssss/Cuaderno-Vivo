// Estudio de GrafoLista.cpp (ejercicio grafo-lista, Unidad 2.5): un grafo con
// listas de adyacencia en orden alfabético, el BFS con su cola y el DFS
// recursivo. La teoría de 2.5.1 y 2.5.2 enlaza sus líneas. Cada línea guarda su
// texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_GRAFO_LISTA_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-5-grafos/grafo-lista',
  archivo: 'GrafoLista.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "GrafoLista.h"' }],
      tipo: 'directiva',
      corta: 'Trae la declaración de la clase `GrafoLista`, que incluye la de `NodoAdy`.',
    },
    {
      lineas: [{ n: 2, texto: '#include "Cola.h"' }],
      tipo: 'directiva',
      corta: 'La `Cola` con nodos, como la de la 1.5: la necesita el BFS.',
    },
    {
      lineas: [
        { n: 3, texto: '#include <cstddef>' },
        { n: 4, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta:
        '`<cstddef>` define `NULL`; `<iostream>` trae `cout` para mostrar el grafo y los recorridos.',
    },
    {
      lineas: [{ n: 6, texto: 'using namespace std;' }],
      tipo: 'declaracion',
      corta: 'Permite escribir `cout` y `endl` sin `std::`.',
    },
    {
      lineas: [
        { n: 8, texto: 'GrafoLista::GrafoLista(int cant, bool esDirigido, bool esPonderado) {' },
        { n: 17, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'Crea un grafo con `cant` vértices y ninguna arista.',
    },
    {
      lineas: [
        { n: 9, texto: '    n = cant;' },
        { n: 10, texto: '    dirigido = esDirigido;' },
        { n: 11, texto: '    conPesos = esPonderado;' },
        { n: 12, texto: '    tiempo = 0;' },
      ],
      tipo: 'sentencia',
      corta:
        'Guarda la cantidad de vértices, si las aristas tienen flecha y si llevan peso, y pone en 0 el reloj del DFS.',
    },
    {
      lineas: [{ n: 13, texto: '    cabeza = new NodoAdy*[n];' }],
      tipo: 'sentencia',
      corta:
        'Reserva el arreglo de cabezas: un puntero por vértice, cada uno al primer vecino de su lista.',
      mas: {
        memoria:
          '`cabeza` es un `NodoAdy**`: apunta a un arreglo de `n` punteros en el heap. Los nodos se crean después, uno por arista con flecha y dos por arista sin flecha.',
      },
    },
    {
      lineas: [
        { n: 14, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 15, texto: '        *(cabeza + i) = NULL; // cabeza[i] = NULL' },
        { n: 16, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Todas las listas empiezan vacías: cada cabeza en `NULL`.',
      mas: {
        error:
          '`new NodoAdy*[n]` no inicializa los punteros. Sin este ciclo, `mostrar` seguiría una dirección basura.',
      },
    },
    {
      lineas: [
        { n: 19, texto: 'GrafoLista::~GrafoLista() {' },
        { n: 29, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Libera todos los nodos y después el arreglo de cabezas.',
    },
    {
      lineas: [
        { n: 20, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 21, texto: '        NodoAdy* p = *(cabeza + i); // cabeza[i]' },
        { n: 27, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Para cada vértice, `p` empieza en la cabeza de su lista.',
    },
    {
      lineas: [
        { n: 22, texto: '        while (p != NULL) {' },
        { n: 23, texto: '            NodoAdy* borrar = p;' },
        { n: 24, texto: '            p = p->getSig();' },
        { n: 25, texto: '            delete borrar;' },
        { n: 26, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Libera la lista nodo por nodo: guarda el actual en `borrar`, avanza `p` y después libera.',
      mas: {
        error:
          'Leer `p->getSig()` después de `delete p` sería leer memoria liberada. Es el mismo cuidado que en la lista simple de la 1.3.',
      },
    },
    {
      lineas: [{ n: 28, texto: '    delete[] cabeza;' }],
      tipo: 'sentencia',
      corta: 'Al final, el arreglo de cabezas: un `delete[]` por el `new[]` del constructor.',
    },
    {
      lineas: [
        { n: 31, texto: 'void GrafoLista::insertarOrdenado(int u, int v, int peso) {' },
        { n: 46, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Inserta el vértice `v` en la lista de `u`, en su lugar del orden alfabético.',
      mas: {
        porque:
          'La lista dice quiénes son los vecinos, y para eso cualquier orden es correcto. Se usa el alfabético para que BFS y DFS miren los vecinos en el mismo orden que tú en el papel, y así haya un solo resultado que comparar.',
      },
    },
    {
      lineas: [{ n: 32, texto: '    NodoAdy* nuevo = new NodoAdy(v, peso);' }],
      tipo: 'sentencia',
      corta: 'Crea el nodo: «voy hacia `v` con este peso».',
    },
    {
      lineas: [{ n: 33, texto: '    NodoAdy* p = *(cabeza + u); // cabeza[u]' }],
      tipo: 'sentencia',
      corta: '`p` empieza en el primer vecino de `u`.',
    },
    {
      lineas: [
        { n: 35, texto: '    if (p == NULL || v < p->getDestino()) {' },
        { n: 39, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si la lista está vacía o `v` va antes que el primero, el nuevo tiene que quedar a la cabeza.',
      mas: {
        como: 'El orden de la condición importa: si `p` es `NULL`, el `||` se detiene ahí y nunca se llama a `p->getDestino()`.',
      },
    },
    {
      lineas: [
        { n: 36, texto: '        nuevo->setSig(p);' },
        { n: 37, texto: '        *(cabeza + u) = nuevo; // cabeza[u] = nuevo' },
        { n: 38, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Engancha el nuevo delante del primero, lo pone como cabeza y termina.',
    },
    {
      lineas: [
        { n: 41, texto: '    while (p->getSig() != NULL && p->getSig()->getDestino() < v) {' },
        { n: 43, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Avanza mientras el siguiente exista y sea menor que `v`: para en el último vecino menor.',
      mas: {
        porque:
          'Se mira el siguiente y no el actual porque, en una lista simple, para insertar hace falta tener en la mano el nodo anterior al hueco.',
      },
    },
    {
      lineas: [{ n: 42, texto: '        p = p->getSig();' }],
      tipo: 'sentencia',
      corta: 'Pasa al nodo siguiente.',
    },
    {
      lineas: [
        { n: 44, texto: '    nuevo->setSig(p->getSig());' },
        { n: 45, texto: '    p->setSig(nuevo);' },
      ],
      tipo: 'sentencia',
      corta:
        'Engancha el nuevo entre `p` y el que sigue: primero el `sig` del nuevo, después el de `p`.',
    },
    {
      lineas: [
        { n: 48, texto: 'bool GrafoLista::hayArista(int u, int v) const {' },
        { n: 55, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Dice si existe la arista `u -> v`.',
      mas: {
        porque:
          'Aquí se paga el ahorro de memoria: la matriz lo contesta leyendo una casilla; la lista tiene que recorrer los vecinos de `u`, tantos como su grado.',
      },
    },
    {
      lineas: [
        {
          n: 49,
          texto: '    for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) { // cabeza[u]',
        },
        { n: 50, texto: '        if (p->getDestino() == v) {' },
        { n: 51, texto: '            return true;' },
        { n: 52, texto: '        }' },
        { n: 53, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre la lista de `u`; si un nodo lleva a `v`, la arista existe.',
    },
    {
      lineas: [{ n: 54, texto: '    return false;' }],
      tipo: 'sentencia',
      corta: 'Se acabó la lista sin encontrar `v`: no hay arista.',
    },
    {
      lineas: [
        { n: 57, texto: 'void GrafoLista::agregarArista(int u, int v, int peso) {' },
        { n: 62, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Agrega una arista al grafo.',
    },
    {
      lineas: [{ n: 58, texto: '    insertarOrdenado(u, v, peso);' }],
      tipo: 'sentencia',
      corta: 'La ida: `v` entra en la lista de `u`.',
    },
    {
      lineas: [
        { n: 59, texto: '    if (!dirigido) {' },
        { n: 60, texto: '        insertarOrdenado(v, u, peso);' },
        { n: 61, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin flechas, también la vuelta: `u` entra en la lista de `v`.',
      mas: {
        porque:
          'Una arista sin flecha se cruza en los dos sentidos, y cada recorrido solo mira la lista del vértice donde está. Si solo se guardara la ida, desde `v` no se vería a `u`.',
      },
    },
    {
      lineas: [
        { n: 64, texto: 'int GrafoLista::cantidadAristas() const {' },
        { n: 72, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Cuenta las aristas del grafo contando nodos de lista.',
    },
    {
      lineas: [
        { n: 65, texto: '    int nodos = 0;' },
        { n: 66, texto: '    for (int i = 0; i < n; i++) {' },
        {
          n: 67,
          texto:
            '        for (NodoAdy* p = *(cabeza + i); p != NULL; p = p->getSig()) { // cabeza[i]',
        },
        { n: 68, texto: '            nodos++;' },
        { n: 69, texto: '        }' },
        { n: 70, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre todas las listas y suma 1 por cada nodo.',
    },
    {
      lineas: [{ n: 71, texto: '    return dirigido ? nodos : nodos / 2;' }],
      tipo: 'sentencia',
      corta:
        'Con flechas hay un nodo por arista; sin flechas, dos (ida y vuelta), y por eso se divide entre 2.',
    },
    {
      lineas: [
        { n: 74, texto: 'void GrafoLista::mostrar() const {' },
        { n: 88, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe la lista de vecinos de cada vértice, un vértice por renglón.',
    },
    {
      lineas: [
        { n: 75, texto: '    for (int u = 0; u < n; u++) {' },
        { n: 76, texto: '        cout << char(\'A\' + u) << " ->";' },
        { n: 87, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        "Para cada vértice escribe su letra: `char('A' + u)` pasa del índice 0, 1, 2… a A, B, C…",
    },
    {
      lineas: [
        { n: 77, texto: '        if (*(cabeza + u) == NULL) { // cabeza[u] == NULL' },
        { n: 78, texto: '            cout << " (sin vecinos)";' },
        { n: 79, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Una lista vacía también se dice: de ese vértice no sale ninguna arista.',
    },
    {
      lineas: [
        {
          n: 80,
          texto:
            '        for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) { // cabeza[u]',
        },
        { n: 81, texto: '            cout << " " << char(\'A\' + p->getDestino());' },
        { n: 82, texto: '            if (conPesos) {' },
        { n: 83, texto: '                cout << "(" << p->getPeso() << ")";' },
        { n: 84, texto: '            }' },
        { n: 85, texto: '        }' },
        { n: 86, texto: '        cout << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe cada vecino y, si el grafo tiene pesos, el peso entre paréntesis.',
    },
    {
      lineas: [
        { n: 90, texto: 'void GrafoLista::escribirArista(int u, int v) const {' },
        { n: 92, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe una arista con su flecha o sin ella; la usa el DFS.',
    },
    {
      lineas: [
        {
          n: 91,
          texto: '    cout << char(\'A\' + u) << (dirigido ? "->" : "-") << char(\'A\' + v);',
        },
      ],
      tipo: 'sentencia',
      corta: 'La letra de `u`, `->` o `-` según el grafo, y la letra de `v`.',
    },
    {
      lineas: [
        { n: 94, texto: 'void GrafoLista::bfs(int s) const {' },
        { n: 140, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Recorrido en anchura desde `s`: visita primero a los que están a 1 arista, después a los de 2, y así.',
      mas: {
        porque:
          'La cola impone ese orden: el primero que entra es el primero que sale, así que nadie de un nivel sale antes que los del nivel anterior.',
      },
    },
    {
      lineas: [
        { n: 95, texto: '    bool* visto = new bool[n];' },
        { n: 96, texto: '    int* nivel = new int[n]; // aristas desde s' },
        { n: 97, texto: '    int* padre = new int[n];' },
      ],
      tipo: 'sentencia',
      corta:
        'Tres arreglos con una casilla por vértice: si ya se vio, a cuántas aristas está de `s` y desde quién se llegó.',
    },
    {
      lineas: [
        { n: 98, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 99, texto: '        *(visto + i) = false; // visto[i] = false' },
        { n: 100, texto: '        *(nivel + i) = -1; // nivel[i] = -1' },
        { n: 101, texto: '        *(padre + i) = -1; // padre[i] = -1' },
        { n: 102, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Al empezar no se ha visto a nadie: sin nivel y sin padre (−1).',
    },
    {
      lineas: [{ n: 103, texto: '    Cola cola;' }],
      tipo: 'declaracion',
      corta: 'La cola de vértices vistos que todavía esperan su turno.',
    },
    {
      lineas: [
        { n: 105, texto: '    *(visto + s) = true; // visto[s] = true' },
        { n: 106, texto: '    *(nivel + s) = 0; // nivel[s] = 0' },
        { n: 107, texto: '    cola.encolar(s);' },
      ],
      tipo: 'sentencia',
      corta: 'El origen se marca, queda en el nivel 0 y entra a la cola.',
    },
    {
      lineas: [{ n: 108, texto: '    cout << "Orden BFS desde " << char(\'A\' + s) << ":";' }],
      tipo: 'sentencia',
      corta:
        'El título del recorrido; las letras se escriben en la misma línea, al salir de la cola.',
    },
    {
      lineas: [
        { n: 109, texto: '    while (!cola.estaVacia()) {' },
        { n: 121, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Mientras quede alguien en la cola hay vecinos por revisar. Cuando se vacía, ya se vio todo lo alcanzable.',
    },
    {
      lineas: [
        { n: 110, texto: '        int u = cola.desencolar();' },
        { n: 111, texto: '        cout << " " << char(\'A\' + u);' },
      ],
      tipo: 'sentencia',
      corta: 'Saca al del frente y lo escribe: este es el orden BFS.',
    },
    {
      lineas: [
        {
          n: 112,
          texto:
            '        for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) { // cabeza[u]',
        },
        { n: 113, texto: '            int v = p->getDestino();' },
        { n: 120, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre los vecinos de `u` en orden alfabético; `v` es el de este nodo.',
    },
    {
      lineas: [
        { n: 114, texto: '            if (!*(visto + v)) { // !visto[v]' },
        { n: 119, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta: 'Solo interesan los que nadie ha visto.',
      mas: {
        porque:
          'Si `v` ya se vio, entró a la cola antes que cualquiera que se agregue ahora: su camino no es más largo que pasar por `u`, y no hay nada que mejorar.',
      },
    },
    {
      lineas: [{ n: 115, texto: '                *(visto + v) = true; // visto[v] = true' }],
      tipo: 'sentencia',
      corta: 'Lo marca ahora, antes de que entre a la cola.',
      mas: {
        error:
          'Si se marcara al sacarlo, otro vecino podría encolarlo otra vez mientras espera: saldría y se visitaría dos veces.',
      },
    },
    {
      lineas: [
        {
          n: 116,
          texto: '                *(nivel + v) = *(nivel + u) + 1; // nivel[v] = nivel[u] + 1',
        },
      ],
      tipo: 'sentencia',
      corta: 'Anota a cuántas aristas está `v` del origen: una más que `u`.',
    },
    {
      lineas: [{ n: 117, texto: '                *(padre + v) = u; // padre[v] = u' }],
      tipo: 'sentencia',
      corta:
        '`v` se descubrió desde `u`: es su padre en el árbol BFS. Siguiendo los padres hacia atrás sale el camino.',
    },
    {
      lineas: [{ n: 118, texto: '                cola.encolar(v);' }],
      tipo: 'sentencia',
      corta: 'Entra al fin de la cola: le tocará después de todos los que ya esperan.',
    },
    {
      lineas: [
        { n: 122, texto: '    cout << endl;' },
        { n: 123, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 124, texto: '        cout << " " << char(\'A\' + i) << ": ";' },
        { n: 136, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Cierra la línea del orden y escribe un renglón por vértice.',
    },
    {
      lineas: [
        { n: 125, texto: '        if (!*(visto + i)) { // !visto[i]' },
        { n: 126, texto: '            cout << "no se llega desde " << char(\'A\' + s) << endl;' },
        { n: 127, texto: '            continue;' },
        { n: 128, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si nunca se marcó, no hay camino desde `s`: está en otra componente o las flechas no lo permiten.',
    },
    {
      lineas: [
        { n: 129, texto: '        cout << "nivel " << *(nivel + i) << ", padre "; // nivel[i]' },
        { n: 130, texto: '        if (*(padre + i) == -1) { // padre[i] == -1' },
        { n: 131, texto: '            cout << "-";' },
        { n: 132, texto: '        } else {' },
        { n: 133, texto: "            cout << char('A' + *(padre + i)); // padre[i]" },
        { n: 134, texto: '        }' },
        { n: 135, texto: '        cout << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe el nivel y el padre; el origen no tiene padre y lleva un guion.',
    },
    {
      lineas: [
        { n: 137, texto: '    delete[] visto;' },
        { n: 138, texto: '    delete[] nivel;' },
        { n: 139, texto: '    delete[] padre;' },
      ],
      tipo: 'sentencia',
      corta: 'Libera los tres arreglos: un `delete[]` por cada `new[]`.',
    },
    {
      lineas: [
        {
          n: 142,
          texto:
            'const char* GrafoLista::tipoArista(int u, int v, const int* estado, const int* d) const {',
        },
        { n: 150, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Dice de qué tipo es la arista `u -> v` cuando `v` ya se había descubierto.',
      mas: {
        como: 'Alcanza con el color y los tiempos `d`: si `v` sigue gris, es un antepasado; si ya es negro, el orden en que se descubrieron dice si es descendiente de `u` o de otra rama.',
      },
    },
    {
      lineas: [
        { n: 143, texto: '    if (*(estado + v) == 1) { // estado[v] == 1' },
        { n: 144, texto: '        return "retroceso";' },
        { n: 145, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        '`v` está gris: su llamada sigue en la pila. La arista vuelve a un antepasado: retroceso.',
    },
    {
      lineas: [
        { n: 146, texto: '    if (*(d + u) < *(d + v)) { // d[u] < d[v]' },
        { n: 147, texto: '        return "avance";' },
        { n: 148, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        '`v` está negro y se descubrió después que `u`: es un descendiente al que ya se llegó por otro lado. Avance.',
    },
    {
      lineas: [{ n: 149, texto: '    return "cruce";' }],
      tipo: 'sentencia',
      corta: '`v` está negro y se descubrió antes que `u`: es de una rama que ya terminó. Cruce.',
    },
    {
      lineas: [
        {
          n: 152,
          texto: 'void GrafoLista::dfsVisitar(int u, int* estado, int* d, int* f, int* padre) {',
        },
        { n: 172, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'El DFS recursivo: descubre `u`, baja por cada vecino nuevo y, cuando no queda ninguno, termina `u`.',
      mas: {
        memoria:
          'La pila del recorrido es la pila de llamadas: cada llamada abierta es un marco que recuerda en qué vecino iba (su `p`). En el peor caso, una fila de n vértices, hay n marcos a la vez.',
      },
    },
    {
      lineas: [
        { n: 153, texto: '    *(estado + u) = 1; // estado[u] = 1' },
        { n: 154, texto: '    *(d + u) = ++tiempo; // d[u] = ++tiempo' },
      ],
      tipo: 'sentencia',
      corta: 'Descubre `u`: lo pinta de gris y anota la hora. `++tiempo` suma 1 antes de guardar.',
      mas: {
        error:
          'Marcarlo antes de mirar los vecinos evita dar vueltas sin fin: sin esa marca, en un ciclo se volvería a entrar en `u` hasta agotar la pila.',
      },
    },
    {
      lineas: [
        {
          n: 155,
          texto: '    for (NodoAdy* p = *(cabeza + u); p != NULL; p = p->getSig()) { // cabeza[u]',
        },
        { n: 156, texto: '        int v = p->getDestino();' },
        { n: 169, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre los vecinos de `u` en orden alfabético.',
    },
    {
      lineas: [{ n: 157, texto: '        if (*(estado + v) == 0) { // estado[v] == 0' }],
      tipo: 'sentencia',
      corta: '`v` está blanco: nadie lo ha descubierto.',
    },
    {
      lineas: [
        { n: 158, texto: '            cout << " ";' },
        { n: 159, texto: '            escribirArista(u, v);' },
        { n: 160, texto: '            cout << ": arbol" << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe la arista por la que va a bajar: es del árbol DFS.',
    },
    {
      lineas: [{ n: 161, texto: '            *(padre + v) = u; // padre[v] = u' }],
      tipo: 'sentencia',
      corta: 'Anota que a `v` se llegó desde `u`.',
    },
    {
      lineas: [{ n: 162, texto: '            dfsVisitar(v, estado, d, f, padre);' }],
      tipo: 'sentencia',
      corta:
        'Baja por `v` ahora mismo, antes de mirar los demás vecinos de `u`. Eso es «en profundidad».',
      mas: {
        porque:
          'La llamada de `u` queda esperando en la pila. Cuando la de `v` termina, `u` sigue en el vecino donde se quedó: así se vuelve atrás sin programar nada más.',
      },
    },
    {
      lineas: [
        {
          n: 163,
          texto:
            '        } else if (dirigido || (*(estado + v) == 1 && v != *(padre + u))) { // dirigido || (estado[v] == 1 && v != padre[u])',
        },
        { n: 168, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        '`v` ya se había descubierto. Con flechas, la arista siempre se escribe. Sin flechas, solo si `v` sigue gris y no es el padre de `u`: así cada arista se escribe una sola vez.',
    },
    {
      lineas: [
        { n: 165, texto: '            cout << " ";' },
        { n: 166, texto: '            escribirArista(u, v);' },
        { n: 167, texto: '            cout << ": " << tipoArista(u, v, estado, d) << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe la arista con el tipo que da `tipoArista`.',
    },
    {
      lineas: [
        { n: 170, texto: '    *(estado + u) = 2; // estado[u] = 2' },
        { n: 171, texto: '    *(f + u) = ++tiempo; // f[u] = ++tiempo' },
      ],
      tipo: 'sentencia',
      corta: 'No quedan vecinos: `u` pasa a negro y se anota la hora en que termina.',
    },
    {
      lineas: [
        { n: 174, texto: 'void GrafoLista::dfs(int s) {' },
        { n: 218, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'La parte pública del DFS: prepara los arreglos, arranca en `s` y sigue con lo que quede sin descubrir.',
    },
    {
      lineas: [
        { n: 175, texto: '    int* estado = new int[n]; // 0 = blanco, 1 = gris, 2 = negro' },
        { n: 176, texto: '    int* d = new int[n];' },
        { n: 177, texto: '    int* f = new int[n];' },
        { n: 178, texto: '    int* padre = new int[n];' },
      ],
      tipo: 'sentencia',
      corta: 'Cuatro arreglos: el color de cada vértice, sus dos tiempos y su padre.',
    },
    {
      lineas: [
        { n: 179, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 180, texto: '        *(estado + i) = 0; // estado[i] = 0' },
        { n: 181, texto: '        *(d + i) = 0; // d[i] = 0' },
        { n: 182, texto: '        *(f + i) = 0; // f[i] = 0' },
        { n: 183, texto: '        *(padre + i) = -1; // padre[i] = -1' },
        { n: 184, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Todos empiezan blancos, sin tiempos y sin padre.',
    },
    {
      lineas: [{ n: 185, texto: '    tiempo = 0;' }],
      tipo: 'sentencia',
      corta: 'El reloj vuelve a 0: cada recorrido tiene sus propios tiempos.',
    },
    {
      lineas: [
        {
          n: 186,
          texto:
            '    cout << "DFS desde " << char(\'A\' + s) << " (cada arista que se mira, con su tipo):" << endl;',
        },
      ],
      tipo: 'sentencia',
      corta: 'El título del recorrido.',
    },
    {
      lineas: [{ n: 187, texto: '    dfsVisitar(s, estado, d, f, padre);' }],
      tipo: 'sentencia',
      corta: 'El primer árbol, desde `s`: descubre todo lo que se alcanza desde él.',
    },
    {
      lineas: [
        { n: 188, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 189, texto: '        if (*(estado + i) == 0) { // estado[i] == 0' },
        {
          n: 190,
          texto:
            '            cout << " " << char(\'A\' + i) << " sigue sin descubrir: empieza otro arbol desde ese vertice"',
        },
        { n: 191, texto: '                 << endl;' },
        { n: 192, texto: '            dfsVisitar(i, estado, d, f, padre);' },
        { n: 193, texto: '        }' },
        { n: 194, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Si queda algún blanco, empieza otro árbol desde él, hasta que no quede ninguno.',
      mas: {
        porque:
          'Desde `s` solo se descubre lo alcanzable. En un grafo no conexo quedarían vértices sin visitar. Sin flechas, cada árbol es una componente conexa.',
      },
    },
    {
      lineas: [
        { n: 195, texto: '    cout << "Orden DFS:";' },
        { n: 196, texto: '    for (int t = 1; t <= 2 * n; t++) {' },
        { n: 197, texto: '        for (int i = 0; i < n; i++) {' },
        { n: 198, texto: '            if (*(d + i) == t) { // d[i] == t' },
        { n: 199, texto: '                cout << " " << char(\'A\' + i);' },
        { n: 200, texto: '            }' },
        { n: 201, texto: '        }' },
        { n: 202, texto: '    }' },
        { n: 203, texto: '    cout << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe el orden DFS: el de los tiempos de descubrimiento, de menor a mayor.',
    },
    {
      lineas: [
        { n: 204, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 205, texto: '        cout << " " << char(\'A\' + i) << ": d=" << *(d + i); // d[i]' },
        { n: 206, texto: '        cout << " f=" << *(f + i) << ", padre "; // f[i]' },
        { n: 207, texto: '        if (*(padre + i) == -1) { // padre[i] == -1' },
        { n: 208, texto: '            cout << "-";' },
        { n: 209, texto: '        } else {' },
        { n: 210, texto: "            cout << char('A' + *(padre + i)); // padre[i]" },
        { n: 211, texto: '        }' },
        { n: 212, texto: '        cout << endl;' },
        { n: 213, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Un renglón por vértice con `d`, `f` y su padre.',
    },
    {
      lineas: [
        { n: 214, texto: '    delete[] estado;' },
        { n: 215, texto: '    delete[] d;' },
        { n: 216, texto: '    delete[] f;' },
        { n: 217, texto: '    delete[] padre;' },
      ],
      tipo: 'sentencia',
      corta: 'Libera los cuatro arreglos.',
    },
  ],
};
