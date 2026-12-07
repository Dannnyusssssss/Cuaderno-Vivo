// Estudio de ListaDoble.cpp (ejercicio lista-doble, Unidad 1.3.1): cada enlace
// existe dos veces (sig de ida, ant de vuelta) y la lista guarda los dos
// extremos. Los re-enlaces van línea por línea. Cada línea guarda su texto: si
// el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_LISTA_DOBLE_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-3-listas/lista-doble',
  archivo: 'ListaDoble.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "ListaDoble.h"' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta: 'La declaración de la clase, `NULL` y `cout`.',
    },
    {
      lineas: [{ n: 5, texto: 'using namespace std;' }],
      tipo: 'directiva',
      corta: 'Para escribir `cout` sin `std::`; solo en el `.cpp`.',
    },
    {
      lineas: [
        { n: 7, texto: 'ListaDoble::ListaDoble() {' },
        { n: 8, texto: '    primero = NULL;' },
        { n: 9, texto: '    ultimo = NULL;' },
        { n: 10, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'La lista vacía: sin primero ni último. Desde aquí, o los dos son `NULL` o los dos apuntan a un nodo.',
    },
    {
      lineas: [
        { n: 12, texto: 'ListaDoble::~ListaDoble() {' },
        { n: 13, texto: '    vaciar();' },
        { n: 14, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Libera todos los nodos al destruir la lista, reutilizando `vaciar`.',
    },
    {
      lineas: [
        { n: 16, texto: 'bool ListaDoble::estaVacia() const {' },
        { n: 17, texto: '    return primero == NULL;' },
        { n: 18, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Vacía si no hay primero (y entonces tampoco hay último).',
    },
    {
      lineas: [
        { n: 20, texto: 'void ListaDoble::insertarInicio(int valor) {' },
        { n: 31, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`insertarInicio` de la doble: como en la simple, pero ahora hay dos enlaces que crear y un extremo más que cuidar.',
    },
    {
      lineas: [{ n: 21, texto: '    NodoDoble* nuevo = new NodoDoble(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo, con `ant` y `sig` en `NULL`.',
    },
    {
      lineas: [
        { n: 22, texto: '    if (primero == NULL) {' },
        { n: 23, texto: '        primero = nuevo;' },
        { n: 24, texto: '        ultimo = nuevo;' },
        { n: 25, texto: '    } else {' },
        { n: 30, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'En la lista vacía, el nuevo es el primero y el último a la vez. Si no, se engancha delante del primero (el `else`).',
      mas: {
        error:
          'Olvidar `ultimo = nuevo;`: la lista tiene un nodo pero `ultimo` sigue en `NULL`. El próximo `insertarFinal` la tomaría por vacía y pisaría `primero`: el nodo que había queda perdido (fuga).',
      },
    },
    {
      lineas: [{ n: 27, texto: '        nuevo->setSig(primero);' }],
      tipo: 'sentencia',
      corta: 'Enlace de ida: el nuevo sigue hacia el que era el primero.',
    },
    {
      lineas: [{ n: 28, texto: '        primero->setAnt(nuevo);' }],
      tipo: 'sentencia',
      corta:
        'Enlace de vuelta: el viejo primero ahora tiene anterior, el nuevo. `primero` todavía apunta al viejo, por eso sirve aquí.',
      mas: {
        error:
          'Sin esta línea, de ida se ve bien, pero de vuelta el recorrido se corta en el viejo primero: su `ant` sigue en `NULL` y el nuevo no aparece.',
      },
    },
    {
      lineas: [{ n: 29, texto: '        primero = nuevo;' }],
      tipo: 'sentencia',
      corta:
        'Al final, `primero` pasa al nuevo. Si fuera antes, la línea anterior haría que el nuevo fuera su propio anterior.',
    },
    {
      lineas: [
        { n: 33, texto: 'void ListaDoble::insertarFinal(int valor) {' },
        { n: 43, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`insertarFinal` sin recorrer: `ultimo` dice dónde está el final. O(1), contra O(n) en la simple.',
    },
    {
      lineas: [{ n: 34, texto: '    NodoDoble* nuevo = new NodoDoble(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo, suelto.',
    },
    {
      lineas: [
        { n: 35, texto: '    if (ultimo == NULL) {' },
        { n: 36, texto: '        primero = nuevo;' },
        { n: 37, texto: '        ultimo = nuevo;' },
        { n: 38, texto: '    } else {' },
        { n: 42, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Lista vacía: el nuevo es los dos extremos. Si no, va detrás del último.',
    },
    {
      lineas: [{ n: 39, texto: '        nuevo->setAnt(ultimo);' }],
      tipo: 'sentencia',
      corta: 'Enlace de vuelta: el nuevo vuelve hacia el que era el último.',
    },
    {
      lineas: [{ n: 40, texto: '        ultimo->setSig(nuevo);' }],
      tipo: 'sentencia',
      corta:
        'Enlace de ida: el viejo último sigue hacia el nuevo. Pisa un `NULL`: no se pierde nada.',
    },
    {
      lineas: [{ n: 41, texto: '        ultimo = nuevo;' }],
      tipo: 'sentencia',
      corta: 'El nuevo pasa a ser el último. Es el espejo exacto de `insertarInicio`.',
      mas: {
        como: 'Cambia `sig` por `ant`, `primero` por `ultimo`, y tienes `insertarInicio`. Muchas operaciones de la doble tienen su espejo.',
      },
    },
    {
      lineas: [
        { n: 45, texto: 'bool ListaDoble::eliminar(int valor) {' },
        { n: 70, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`eliminar` en la doble: un solo puntero de búsqueda alcanza, porque el nodo sabe quién está a cada lado.',
    },
    {
      lineas: [
        { n: 46, texto: '    NodoDoble* aux = primero;' },
        { n: 47, texto: '    while (aux != NULL && aux->getDato() != valor) {' },
        { n: 48, texto: '        aux = aux->getSig();' },
        { n: 49, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Busca el nodo con el valor. A diferencia de la simple, no hace falta llevar `anterior`: lo da `aux->getAnt()`.',
    },
    {
      lineas: [
        { n: 50, texto: '    if (aux == NULL) {' },
        { n: 51, texto: '        return false;' },
        { n: 52, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'No está: no se toca nada.',
    },
    {
      lineas: [
        { n: 54, texto: '    NodoDoble* izquierda = aux->getAnt();' },
        { n: 55, texto: '    NodoDoble* derecha = aux->getSig();' },
      ],
      tipo: 'sentencia',
      corta:
        'Los dos vecinos de `aux`, en dos variables con nombre. Pueden ser `NULL`: no hay izquierda si `aux` es el primero, ni derecha si es el último.',
      mas: {
        porque:
          'Con nombres, cada enlace se lee solo: «izquierda salta a derecha», «derecha vuelve a izquierda». Es lo mismo que `aux->getAnt()->setSig(aux->getSig())`, pero sin cadenas de flechas.',
      },
    },
    {
      lineas: [
        { n: 57, texto: '    if (izquierda == NULL) {' },
        { n: 58, texto: '        primero = derecha;' },
        { n: 59, texto: '    } else {' },
        { n: 60, texto: '        izquierda->setSig(derecha);' },
        { n: 61, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Arreglo de ida: el de la izquierda salta por encima de `aux`. Si `aux` era el primero, quien salta es `primero`.',
    },
    {
      lineas: [
        { n: 63, texto: '    if (derecha == NULL) {' },
        { n: 64, texto: '        ultimo = izquierda;' },
        { n: 65, texto: '    } else {' },
        { n: 66, texto: '        derecha->setAnt(izquierda);' },
        { n: 67, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Arreglo de vuelta: el de la derecha vuelve por encima de `aux`. Si `aux` era el último, el que cambia es `ultimo`.',
      mas: {
        error:
          'Olvidar este `if`: de ida la lista se ve bien, pero el `ant` de la derecha sigue apuntando a `aux`, que se libera en la línea siguiente. Al recorrerla de vuelta se lee un bloque liberado.',
        como: 'Con un solo nodo, `izquierda` y `derecha` son `NULL`: `primero` y `ultimo` quedan en `NULL` y la lista, vacía. Los dos `if` cubren los cuatro casos.',
      },
    },
    {
      lineas: [
        { n: 68, texto: '    delete aux;' },
        { n: 69, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Con los dos enlaces arreglados, nadie apunta a `aux`: se libera.',
    },
    {
      lineas: [
        { n: 72, texto: 'void ListaDoble::mostrar() const {' },
        { n: 79, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`mostrar` recorre de ida, de `primero` a `NULL` por `sig`.',
    },
    {
      lineas: [
        { n: 73, texto: '    NodoDoble* aux = primero;' },
        { n: 74, texto: '    while (aux != NULL) {' },
        { n: 75, texto: '        cout << aux->getDato() << " -> ";' },
        { n: 76, texto: '        aux = aux->getSig();' },
        { n: 77, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El mismo recorrido que en la lista simple.',
    },
    {
      lineas: [{ n: 78, texto: '    cout << "NULL" << endl;' }],
      tipo: 'sentencia',
      corta: 'El `NULL` del final.',
    },
    {
      lineas: [
        { n: 81, texto: 'void ListaDoble::mostrarAlReves() const {' },
        { n: 88, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`mostrarAlReves` recorre de vuelta, de `ultimo` a `NULL` por `ant`. Comprueba que los enlaces de vuelta están bien.',
    },
    {
      lineas: [
        { n: 82, texto: '    NodoDoble* aux = ultimo;' },
        { n: 83, texto: '    while (aux != NULL) {' },
        { n: 84, texto: '        cout << aux->getDato() << " -> ";' },
        { n: 85, texto: '        aux = aux->getAnt();' },
        { n: 86, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El espejo de `mostrar`: empieza en el otro extremo y avanza por el otro enlace.',
      mas: {
        porque:
          'Si un `ant` quedó mal después de un cambio, de ida todo se ve bien y solo este recorrido lo delata. Por eso el `main.cpp` muestra la lista de ida y de vuelta tras cada operación.',
      },
    },
    {
      lineas: [{ n: 87, texto: '    cout << "NULL" << endl;' }],
      tipo: 'sentencia',
      corta: 'El `NULL` del `ant` del primero.',
    },
    {
      lineas: [
        { n: 90, texto: 'void ListaDoble::vaciar() {' },
        { n: 97, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`vaciar` libera todos los nodos de adelante hacia atrás.',
    },
    {
      lineas: [
        { n: 91, texto: '    while (primero != NULL) {' },
        { n: 92, texto: '        NodoDoble* aux = primero;' },
        { n: 93, texto: '        primero = primero->getSig();' },
        { n: 94, texto: '        delete aux;' },
        { n: 95, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Igual que en la simple: guardar, avanzar y liberar. Los `ant` no importan aquí: todos los nodos se van.',
    },
    {
      lineas: [{ n: 96, texto: '    ultimo = NULL;' }],
      tipo: 'sentencia',
      corta: 'El ciclo dejó `primero` en `NULL`; `ultimo` todavía apunta al nodo liberado.',
      mas: {
        error:
          'Sin esta línea, `ultimo` queda colgante y el siguiente `insertarFinal` haría `ultimo->setSig(nuevo)` sobre un bloque liberado.',
      },
    },
  ],
};
