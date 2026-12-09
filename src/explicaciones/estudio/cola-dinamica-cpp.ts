// Estudio de ColaDinamica.cpp (ejercicio cola-dinamica, Unidad 1.5.3): la cola
// con nodos entra por fin y sale por frente; al sacar el último, fin también va
// a NULL. Cada línea guarda su texto: si el archivo cambia, el build se detiene
// hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_COLA_DINAMICA_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-5-colas/cola-dinamica',
  archivo: 'ColaDinamica.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include "ColaDinamica.h"' },
        { n: 5, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta: '`cout`, `NULL` y la declaración de la clase (que ya incluye `Nodo.h`).',
    },
    {
      lineas: [
        { n: 7, texto: 'ColaDinamica::ColaDinamica() {' },
        { n: 8, texto: '    frente = NULL;' },
        { n: 9, texto: '    fin = NULL;' },
        { n: 10, texto: '    cantidad = 0;' },
        { n: 11, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'La cola vacía: sin nodos, los dos extremos en `NULL`. No hay arreglo ni capacidad.',
    },
    {
      lineas: [
        { n: 13, texto: 'ColaDinamica::~ColaDinamica() {' },
        { n: 14, texto: '    vaciar();' },
        { n: 15, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Los nodos están en el heap: al destruir la cola, `vaciar` los libera todos.',
    },
    {
      lineas: [
        { n: 17, texto: 'bool ColaDinamica::estaVacia() const {' },
        { n: 18, texto: '    return frente == NULL;' },
        { n: 19, texto: '}' },
        { n: 21, texto: 'int ColaDinamica::getCantidad() const {' },
        { n: 22, texto: '    return cantidad;' },
        { n: 23, texto: '}' },
      ],
      tipo: 'metodos',
      corta:
        'Vacía si no hay primero. No hay `estaLlena`: la cola crece con un `new` por dato mientras haya heap.',
    },
    {
      lineas: [
        { n: 25, texto: 'void ColaDinamica::encolar(int valor) {' },
        { n: 35, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Es `insertarFinal` de la lista simple, pero sin recorrer: `fin` ya dice cuál es el último. Cuesta O(1).',
    },
    {
      lineas: [{ n: 26, texto: '    Nodo* nuevo = new Nodo(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo en el heap, con su dato y `sig` en `NULL`: va a ser el último.',
    },
    {
      lineas: [
        { n: 27, texto: '    if (estaVacia()) {' },
        { n: 29, texto: '        frente = nuevo;' },
        { n: 30, texto: '    } else {' },
        { n: 32, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Con la cola vacía no hay último al que engancharse: el nuevo es también el primero, y `frente` lo apunta.',
      mas: {
        error:
          'Sin este caso, con la cola vacía `fin` es `NULL` y `fin->setSig(nuevo)` lo desreferencia: el programa se cae en el primer `encolar`.',
      },
    },
    {
      lineas: [{ n: 31, texto: '        fin->setSig(nuevo);' }],
      tipo: 'sentencia',
      corta: 'Si ya había nodos, el último de ahora apunta al nuevo: queda enganchado detrás.',
    },
    {
      lineas: [{ n: 33, texto: '    fin = nuevo;' }],
      tipo: 'sentencia',
      corta:
        'En los dos casos, el nuevo pasa a ser el último. Va después de engancharlo: antes, el último viejo quedaría sin nadie que lo apunte.',
    },
    {
      lineas: [{ n: 34, texto: '    cantidad++;' }],
      tipo: 'sentencia',
      corta: 'Un nodo más.',
    },
    {
      lineas: [
        { n: 37, texto: 'bool ColaDinamica::desencolar(int& valor) {' },
        { n: 51, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Es `eliminarInicio` de la lista, con un paso más: si sale el último, `fin` también queda en `NULL`.',
    },
    {
      lineas: [
        { n: 38, texto: '    if (estaVacia()) {' },
        { n: 39, texto: '        return false;' },
        { n: 40, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin primero no hay nada que dar ni que liberar: `false`.',
    },
    {
      lineas: [{ n: 41, texto: '    Nodo* aux = frente;' }],
      tipo: 'sentencia',
      corta:
        '`aux` guarda la dirección del primero antes de mover `frente`: es la única forma de liberarlo después.',
    },
    {
      lineas: [{ n: 42, texto: '    valor = aux->getDato();' }],
      tipo: 'sentencia',
      corta: 'El dato del primero pasa a `valor`, la variable de quien llamó (por referencia).',
    },
    {
      lineas: [{ n: 43, texto: '    frente = frente->getSig();' }],
      tipo: 'sentencia',
      corta: '`frente` pasa al segundo; con un solo nodo, queda en `NULL`.',
    },
    {
      lineas: [
        { n: 45, texto: '    if (frente == NULL) {' },
        { n: 46, texto: '        fin = NULL;' },
        { n: 47, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si la cola quedó vacía, el que sale era también el último: `fin` lo apuntaba y tiene que soltarlo antes del `delete`.',
      mas: {
        error:
          'Sin estas líneas, `fin` queda colgante: guarda la dirección de un nodo liberado. Lo ves en «¿Y si no pongo fin en NULL al sacar el último?».',
        memoria:
          'Con dos o más nodos, `fin` apunta a otro nodo, el último, que sigue vivo: no hay que tocarlo.',
      },
    },
    {
      lineas: [{ n: 48, texto: '    delete aux;' }],
      tipo: 'sentencia',
      corta: 'Se libera el nodo que salió. Su dato solo queda en `valor`.',
    },
    {
      lineas: [
        { n: 49, texto: '    cantidad--;' },
        { n: 50, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Un nodo menos, y salió bien.',
    },
    {
      lineas: [
        { n: 53, texto: 'bool ColaDinamica::verFrente(int& valor) const {' },
        { n: 54, texto: '    if (estaVacia()) {' },
        { n: 55, texto: '        return false;' },
        { n: 56, texto: '    }' },
        { n: 57, texto: '    valor = frente->getDato();' },
        { n: 58, texto: '    return true;' },
        { n: 59, texto: '}' },
        { n: 61, texto: 'bool ColaDinamica::verFin(int& valor) const {' },
        { n: 62, texto: '    if (estaVacia()) {' },
        { n: 63, texto: '        return false;' },
        { n: 64, texto: '    }' },
        { n: 65, texto: '    valor = fin->getDato();' },
        { n: 66, texto: '    return true;' },
        { n: 67, texto: '}' },
      ],
      tipo: 'metodos',
      corta:
        'Miran el primero y el último sin quitarlos. Las dos preguntan por `frente` antes de leer: con la cola vacía, los dos extremos son `NULL`.',
    },
    {
      lineas: [
        { n: 69, texto: 'void ColaDinamica::vaciar() {' },
        { n: 70, texto: '    while (frente != NULL) {' },
        { n: 71, texto: '        Nodo* aux = frente;' },
        { n: 72, texto: '        frente = frente->getSig();' },
        { n: 73, texto: '        delete aux;' },
        { n: 74, texto: '    }' },
        { n: 75, texto: '    fin = NULL;' },
        { n: 76, texto: '    cantidad = 0;' },
        { n: 77, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Saca y libera desde el frente hasta que no queda nada; al final, `fin` también a `NULL`, porque apuntaba a un nodo que ya se liberó.',
    },
    {
      lineas: [
        { n: 79, texto: 'void ColaDinamica::mostrar() const {' },
        { n: 80, texto: '    if (estaVacia()) {' },
        { n: 81, texto: '        cout << "(vacia)" << endl;' },
        { n: 82, texto: '        return;' },
        { n: 83, texto: '    }' },
        { n: 84, texto: '    Nodo* aux = frente;' },
        { n: 85, texto: '    while (aux != NULL) {' },
        { n: 86, texto: '        cout << aux->getDato();' },
        { n: 87, texto: '        if (aux->getSig() != NULL) {' },
        { n: 88, texto: '            cout << " ";' },
        { n: 89, texto: '        }' },
        { n: 90, texto: '        aux = aux->getSig();' },
        { n: 91, texto: '    }' },
        { n: 92, texto: '    cout << endl;' },
        { n: 93, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'El recorrido de siempre, del frente al fin, con un `aux`: el orden en que van a salir.',
    },
  ],
};
