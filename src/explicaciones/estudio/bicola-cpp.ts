// Estudio de Bicola.cpp (ejercicio bicola, Unidad 1.5.2): entrar y salir por los
// dos extremos con nodos dobles, sin recorrer. Los dos lados son simétricos: se
// explican con detalle insertarFrente y eliminarFin, y sus espejos en un tramo.
// Cada línea guarda su texto: si el archivo cambia, el build se detiene hasta
// revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_BICOLA_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-5-colas/bicola',
  archivo: 'Bicola.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include "Bicola.h"' },
        { n: 5, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta: '`cout`, `NULL` y la declaración de la clase (que ya incluye `NodoDoble.h`).',
    },
    {
      lineas: [
        { n: 7, texto: 'Bicola::Bicola() {' },
        { n: 8, texto: '    frente = NULL;' },
        { n: 9, texto: '    fin = NULL;' },
        { n: 10, texto: '    cantidad = 0;' },
        { n: 11, texto: '}' },
        { n: 13, texto: 'Bicola::~Bicola() {' },
        { n: 14, texto: '    vaciar();' },
        { n: 15, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'Vacía, con los dos extremos en `NULL`, como la cola dinámica; el destructor libera los nodos que queden.',
    },
    {
      lineas: [
        { n: 17, texto: 'bool Bicola::estaVacia() const {' },
        { n: 18, texto: '    return frente == NULL;' },
        { n: 19, texto: '}' },
        { n: 21, texto: 'int Bicola::getCantidad() const {' },
        { n: 22, texto: '    return cantidad;' },
        { n: 23, texto: '}' },
      ],
      tipo: 'metodos',
      corta: 'Vacía si no hay primero; la cantidad, en un atributo.',
    },
    {
      lineas: [
        { n: 25, texto: 'void Bicola::insertarFrente(int valor) {' },
        { n: 35, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Entra por delante: es `insertarInicio` de la lista doble de 1.3. Sin recorrer: O(1).',
    },
    {
      lineas: [{ n: 26, texto: '    NodoDoble* nuevo = new NodoDoble(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo, con `ant` y `sig` en `NULL`.',
    },
    {
      lineas: [
        { n: 27, texto: '    if (estaVacia()) {' },
        { n: 28, texto: '        fin = nuevo;' },
        { n: 29, texto: '    } else {' },
      ],
      tipo: 'sentencia',
      corta:
        'Con la bicola vacía, el nuevo es el único nodo: también es el último, y `fin` lo apunta.',
    },
    {
      lineas: [
        { n: 30, texto: '        nuevo->setSig(frente);' },
        { n: 31, texto: '        frente->setAnt(nuevo);' },
        { n: 32, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si había nodos, se enganchan los dos lados: el nuevo apunta al primero y el primero apunta de vuelta al nuevo.',
      mas: {
        error:
          'Con solo `setSig`, de ida se ve bien, pero de vuelta el recorrido termina antes del nuevo: el primero viejo sigue con `ant` en `NULL`.',
      },
    },
    {
      lineas: [
        { n: 33, texto: '    frente = nuevo;' },
        { n: 34, texto: '    cantidad++;' },
      ],
      tipo: 'sentencia',
      corta:
        'Recién entonces el nuevo pasa a ser el primero. Al revés, `frente->setAnt(nuevo)` lo apuntaría a sí mismo.',
    },
    {
      lineas: [
        { n: 37, texto: 'void Bicola::insertarFin(int valor) {' },
        { n: 38, texto: '    NodoDoble* nuevo = new NodoDoble(valor);' },
        { n: 39, texto: '    if (estaVacia()) {' },
        { n: 40, texto: '        frente = nuevo;' },
        { n: 41, texto: '    } else {' },
        { n: 42, texto: '        nuevo->setAnt(fin);' },
        { n: 43, texto: '        fin->setSig(nuevo);' },
        { n: 44, texto: '    }' },
        { n: 45, texto: '    fin = nuevo;' },
        { n: 46, texto: '    cantidad++;' },
        { n: 47, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'El espejo de `insertarFrente`: entra por detrás, el nuevo apunta con `ant` al último y el último apunta con `sig` al nuevo. Es el `encolar` de la cola.',
    },
    {
      lineas: [
        { n: 49, texto: 'bool Bicola::eliminarFrente(int& valor) {' },
        { n: 50, texto: '    if (estaVacia()) {' },
        { n: 51, texto: '        return false;' },
        { n: 52, texto: '    }' },
        { n: 53, texto: '    NodoDoble* aux = frente;' },
        { n: 54, texto: '    valor = aux->getDato();' },
        { n: 55, texto: '    frente = frente->getSig();' },
        { n: 56, texto: '    if (frente == NULL) {' },
        { n: 57, texto: '        fin = NULL;' },
        { n: 58, texto: '    } else {' },
        { n: 60, texto: '        frente->setAnt(NULL);' },
        { n: 61, texto: '    }' },
        { n: 62, texto: '    delete aux;' },
        { n: 63, texto: '    cantidad--;' },
        { n: 64, texto: '    return true;' },
        { n: 65, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Sale por delante: el `desencolar` de la cola dinámica, más un corte. El nuevo primero deja de apuntar con `ant` al que sale.',
    },
    {
      lineas: [
        { n: 67, texto: 'bool Bicola::eliminarFin(int& valor) {' },
        { n: 83, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Sale por detrás sin recorrer: gracias a `ant`, el penúltimo está a un paso de `fin`. En una cola con nodos simples esto costaría O(n).',
    },
    {
      lineas: [
        { n: 68, texto: '    if (estaVacia()) {' },
        { n: 69, texto: '        return false;' },
        { n: 70, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin nodos no hay último: `false`.',
    },
    {
      lineas: [
        { n: 71, texto: '    NodoDoble* aux = fin;' },
        { n: 72, texto: '    valor = aux->getDato();' },
      ],
      tipo: 'sentencia',
      corta: '`aux` guarda el último para liberarlo después, y su dato pasa a `valor`.',
    },
    {
      lineas: [{ n: 73, texto: '    fin = fin->getAnt();' }],
      tipo: 'sentencia',
      corta: '`fin` retrocede al penúltimo; con un solo nodo, queda en `NULL`.',
    },
    {
      lineas: [
        { n: 74, texto: '    if (fin == NULL) {' },
        { n: 75, texto: '        frente = NULL;' },
        { n: 76, texto: '    } else {' },
      ],
      tipo: 'sentencia',
      corta:
        'Si no queda nadie, el que sale era también el primero: `frente` lo suelta para no quedar colgante.',
    },
    {
      lineas: [
        { n: 78, texto: '        fin->setSig(NULL);' },
        { n: 79, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si quedan nodos, el nuevo último corta su `sig`: todavía apunta al que sale, que se va a liberar.',
      mas: {
        error:
          'Sin el corte, `mostrar` llega al nodo liberado: el `sig` del último queda colgante. Lo ves en «¿Y si no corto el sig del nuevo último?».',
      },
    },
    {
      lineas: [
        { n: 80, texto: '    delete aux;' },
        { n: 81, texto: '    cantidad--;' },
        { n: 82, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Se libera el nodo que salió, un nodo menos, y salió bien.',
    },
    {
      lineas: [
        { n: 85, texto: 'bool Bicola::verFrente(int& valor) const {' },
        { n: 86, texto: '    if (estaVacia()) {' },
        { n: 87, texto: '        return false;' },
        { n: 88, texto: '    }' },
        { n: 89, texto: '    valor = frente->getDato();' },
        { n: 90, texto: '    return true;' },
        { n: 91, texto: '}' },
        { n: 93, texto: 'bool Bicola::verFin(int& valor) const {' },
        { n: 94, texto: '    if (estaVacia()) {' },
        { n: 95, texto: '        return false;' },
        { n: 96, texto: '    }' },
        { n: 97, texto: '    valor = fin->getDato();' },
        { n: 98, texto: '    return true;' },
        { n: 99, texto: '}' },
      ],
      tipo: 'metodos',
      corta: 'Miran cada extremo sin quitarlo, después de preguntar si hay nodos.',
    },
    {
      lineas: [
        { n: 101, texto: 'void Bicola::vaciar() {' },
        { n: 102, texto: '    while (frente != NULL) {' },
        { n: 103, texto: '        NodoDoble* aux = frente;' },
        { n: 104, texto: '        frente = frente->getSig();' },
        { n: 105, texto: '        delete aux;' },
        { n: 106, texto: '    }' },
        { n: 107, texto: '    fin = NULL;' },
        { n: 108, texto: '    cantidad = 0;' },
        { n: 109, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Libera de adelante hacia atrás siguiendo `sig`; los `ant` no hace falta tocarlos porque sus nodos también se liberan.',
    },
    {
      lineas: [
        { n: 111, texto: 'void Bicola::mostrar() const {' },
        { n: 112, texto: '    if (estaVacia()) {' },
        { n: 113, texto: '        cout << "(vacia)" << endl;' },
        { n: 114, texto: '        return;' },
        { n: 115, texto: '    }' },
        { n: 116, texto: '    NodoDoble* aux = frente;' },
        { n: 117, texto: '    while (aux != NULL) {' },
        { n: 118, texto: '        cout << aux->getDato();' },
        { n: 119, texto: '        if (aux->getSig() != NULL) {' },
        { n: 120, texto: '            cout << " ";' },
        { n: 121, texto: '        }' },
        { n: 122, texto: '        aux = aux->getSig();' },
        { n: 123, texto: '    }' },
        { n: 124, texto: '    cout << endl;' },
        { n: 125, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'De ida: del frente al fin siguiendo `sig`.',
    },
    {
      lineas: [
        { n: 127, texto: 'void Bicola::mostrarAlReves() const {' },
        { n: 128, texto: '    if (estaVacia()) {' },
        { n: 129, texto: '        cout << "(vacia)" << endl;' },
        { n: 130, texto: '        return;' },
        { n: 131, texto: '    }' },
        { n: 132, texto: '    NodoDoble* aux = fin;' },
        { n: 133, texto: '    while (aux != NULL) {' },
        { n: 134, texto: '        cout << aux->getDato();' },
        { n: 135, texto: '        if (aux->getAnt() != NULL) {' },
        { n: 136, texto: '            cout << " ";' },
        { n: 137, texto: '        }' },
        { n: 138, texto: '        aux = aux->getAnt();' },
        { n: 139, texto: '    }' },
        { n: 140, texto: '    cout << endl;' },
        { n: 141, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'De vuelta: el mismo recorrido desde el otro extremo. Si los `ant` están bien enlazados, sale la bicola al revés: 8 5 7.',
    },
  ],
};
