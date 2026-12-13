// Estudio de TablaHash.cpp (ejercicio tabla-hash, Unidad 2.3): la tabla hash con
// encadenamiento, partida en los pasos de su receta. La teoría de 2.3.3 enlaza
// sus líneas. Cada línea guarda su texto: si el archivo cambia, el build se
// detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_TABLA_HASH_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-3-busqueda/tabla-hash',
  archivo: 'TablaHash.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "TablaHash.h"' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta:
        'La declaración de la clase (que a su vez incluye `Nodo.h`), `<cstddef>` para `NULL` y `<iostream>` para `cout` en `mostrar`.',
    },
    {
      lineas: [{ n: 5, texto: 'using namespace std;' }],
      tipo: 'directiva',
      corta: 'Permite escribir `cout` y `endl` sin `std::` delante.',
    },
    {
      lineas: [
        { n: 7, texto: 'TablaHash::TablaHash(int tam) {' },
        { n: 12, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'Constructor: recibe el tamaño de la tabla y deja todas las casillas vacías.',
    },
    {
      lineas: [{ n: 8, texto: '    m = tam;' }],
      tipo: 'sentencia',
      corta: 'Guarda el tamaño: cuántas casillas tiene la tabla.',
    },
    {
      lineas: [{ n: 9, texto: '    tabla = new Nodo*[m];' }],
      tipo: 'sentencia',
      corta: 'Reserva en el heap un arreglo de `m` punteros a `Nodo`. Todavía contienen basura.',
      mas: {
        memoria:
          '`tabla` es un `Nodo**`: un puntero a un arreglo de punteros a `Nodo`. Cada elemento del arreglo es la cabeza de una lista, como `primero` en la lista simple de la 1.3; el arreglo de punteros es el mismo truco que `Cola** cubetas` en la 2.1.5.',
      },
    },
    {
      lineas: [
        { n: 10, texto: '    for (int i = 0; i < m; i++)' },
        { n: 11, texto: '        *(tabla + i) = NULL; // tabla[i] = NULL;' },
      ],
      tipo: 'sentencia',
      corta:
        'Recorre las `m` casillas y deja cada una vacía: una lista vacía es un puntero en `NULL`.',
      mas: {
        error:
          'Sin este ciclo, las cabezas tienen basura: `buscar` y el destructor seguirían punteros que no apuntan a ningún nodo.',
      },
    },
    {
      lineas: [
        { n: 14, texto: 'TablaHash::~TablaHash() {' },
        { n: 24, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Destructor: libera todos los nodos de todas las listas y después el arreglo.',
      mas: {
        error:
          'Con solo `delete[] tabla`, los nodos quedan en el heap sin ningún puntero que llegue a ellos: una fuga de memoria que no da ningún aviso.',
      },
    },
    {
      lineas: [
        { n: 15, texto: '    for (int i = 0; i < m; i++) {' },
        { n: 22, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre las `m` casillas de la tabla.',
    },
    {
      lineas: [{ n: 16, texto: '        Nodo* aux = *(tabla + i); // Nodo* aux = tabla[i];' }],
      tipo: 'sentencia',
      corta: 'Toma la cabeza de la lista de la casilla `i`.',
    },
    {
      lineas: [
        { n: 17, texto: '        while (aux != NULL) {' },
        { n: 21, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Mientras `aux` apunte a un nodo (no haya llegado al final de la lista).',
    },
    {
      lineas: [
        { n: 18, texto: '            Nodo* borrar = aux;' },
        { n: 19, texto: '            aux = aux->getSig();' },
        { n: 20, texto: '            delete borrar;' },
      ],
      tipo: 'sentencia',
      corta:
        'Guarda el nodo actual en `borrar`, avanza al siguiente y solo entonces libera el que ya se visitó.',
      mas: {
        error:
          'Con `delete aux;` y después `aux = aux->getSig();`, se lee el siguiente de un nodo ya liberado: comportamiento indefinido. Por eso se guarda en `borrar` y se avanza antes de liberar.',
      },
    },
    {
      lineas: [{ n: 23, texto: '    delete[] tabla;' }],
      tipo: 'sentencia',
      corta: 'Libera el arreglo de punteros (con `delete[]` porque se creó con `new[]`).',
    },
    {
      lineas: [
        { n: 26, texto: 'int TablaHash::hash(int x) const {' },
        { n: 28, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Función hash: es privada, solo la usa la propia tabla, para insertar y para buscar.',
      mas: {
        porque:
          'Insertar y buscar llaman al mismo `hash`: así una clave se busca exactamente en la casilla donde se guardó.',
      },
    },
    {
      lineas: [{ n: 27, texto: '    return x % m;' }],
      tipo: 'sentencia',
      corta:
        'El residuo de dividir la clave entre `m` da una posición válida entre 0 y `m - 1`: con m = 7, 22 % 7 = 1.',
      mas: {
        error:
          'Con una clave negativa, `%` da un residuo negativo en C++ (-3 % 7 es -3): una casilla fuera del arreglo. Por eso las claves son enteros >= 0.',
      },
    },
    {
      lineas: [
        { n: 30, texto: 'void TablaHash::insertar(int x) {' },
        { n: 35, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Guarda la clave `x` en la tabla, en un nodo nuevo al inicio de la lista de su casilla.',
      mas: {
        porque:
          'Al inicio no hace falta recorrer la lista: insertar cuesta lo mismo con 0 o con 12 nodos en la casilla, O(1). Por eso la lista queda al revés del orden de llegada.',
        como: 'No revisa si la clave ya estaba: una repetida entra dos veces, en dos nodos.',
      },
    },
    {
      lineas: [{ n: 31, texto: '    int pos = hash(x);' }],
      tipo: 'sentencia',
      corta: 'Calcula la casilla que le corresponde a `x`.',
    },
    {
      lineas: [{ n: 32, texto: '    Nodo* nuevo = new Nodo(x);' }],
      tipo: 'sentencia',
      corta: 'Crea en el heap el nodo que guardará la clave.',
    },
    {
      lineas: [
        { n: 33, texto: '    nuevo->setSig(*(tabla + pos)); // nuevo->setSig(tabla[pos]);' },
      ],
      tipo: 'sentencia',
      corta:
        'El siguiente del nodo nuevo pasa a ser la cabeza actual de la casilla (o `NULL`, si estaba vacía).',
    },
    {
      lineas: [{ n: 34, texto: '    *(tabla + pos) = nuevo; // tabla[pos] = nuevo;' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo pasa a ser la cabeza de la lista de esa casilla.',
    },
    {
      lineas: [
        { n: 37, texto: 'bool TablaHash::buscar(int x) const {' },
        { n: 45, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Devuelve `true` si `x` está en la tabla. Solo mira la lista de una casilla: la de `hash(x)`.',
    },
    {
      lineas: [
        { n: 38, texto: '    Nodo* aux = *(tabla + hash(x)); // Nodo* aux = tabla[hash(x)];' },
      ],
      tipo: 'sentencia',
      corta: 'Va directo a la casilla donde tendría que estar `x` y toma la cabeza de su lista.',
    },
    {
      lineas: [
        { n: 39, texto: '    while (aux != NULL) {' },
        { n: 43, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre la lista mientras `aux` apunte a un nodo, como el recorrido de la 1.3.',
      mas: {
        error:
          'Con `while (aux->getSig() != NULL)`, el último nodo nunca se compara, y si la casilla está vacía `aux` es `NULL` y `aux->getSig()` rompe el programa.',
      },
    },
    {
      lineas: [
        { n: 40, texto: '        if (aux->getDato() == x)' },
        { n: 41, texto: '            return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Si el nodo actual tiene la clave buscada, la encontró.',
    },
    {
      lineas: [{ n: 42, texto: '        aux = aux->getSig();' }],
      tipo: 'sentencia',
      corta: 'Si no, avanza al siguiente nodo de la lista.',
    },
    {
      lineas: [{ n: 44, texto: '    return false;' }],
      tipo: 'sentencia',
      corta: 'Llegó a `NULL` sin encontrarla: devuelve `false`.',
    },
    {
      lineas: [
        { n: 47, texto: 'void TablaHash::mostrar() const {' },
        { n: 57, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Muestra la tabla completa para ver cómo quedaron las listas: 1: 22 -> 8 -> 15 -> NULL.',
    },
    {
      lineas: [
        { n: 48, texto: '    for (int i = 0; i < m; i++) {' },
        { n: 56, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Una línea por casilla, de la 0 a la `m - 1`.',
    },
    {
      lineas: [{ n: 49, texto: '        cout << i << ": ";' }],
      tipo: 'sentencia',
      corta: 'Muestra el número de casilla.',
    },
    {
      lineas: [{ n: 50, texto: '        Nodo* aux = *(tabla + i); // Nodo* aux = tabla[i];' }],
      tipo: 'sentencia',
      corta: 'Toma la cabeza de la lista de la casilla `i`.',
    },
    {
      lineas: [
        { n: 51, texto: '        while (aux != NULL) {' },
        { n: 52, texto: '            cout << aux->getDato() << " -> ";' },
        { n: 53, texto: '            aux = aux->getSig();' },
        { n: 54, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre la lista: muestra el dato de cada nodo y una flecha hacia el siguiente.',
    },
    {
      lineas: [{ n: 55, texto: '        cout << "NULL" << endl;' }],
      tipo: 'sentencia',
      corta: 'Marca el final de la lista.',
    },
  ],
};
