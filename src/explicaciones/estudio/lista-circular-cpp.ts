// Estudio de ListaCircular.cpp (ejercicio lista-circular, Unidad 1.3.1): una
// lista simple cuyo último nodo apunta al primero, guardada solo con `ultimo`.
// Ningún recorrido espera un NULL. Cada línea guarda su texto: si el archivo
// cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_LISTA_CIRCULAR_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-3-listas/lista-circular',
  archivo: 'ListaCircular.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "ListaCircular.h"' },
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
        { n: 7, texto: 'ListaCircular::ListaCircular() {' },
        { n: 8, texto: '    ultimo = NULL;' },
        { n: 9, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'La lista vacía: `ultimo` en `NULL`. Es el único momento en que aparece un `NULL` en una lista circular.',
    },
    {
      lineas: [
        { n: 11, texto: 'ListaCircular::~ListaCircular() {' },
        { n: 12, texto: '    vaciar();' },
        { n: 13, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Libera todos los nodos al destruir la lista.',
    },
    {
      lineas: [
        { n: 15, texto: 'bool ListaCircular::estaVacia() const {' },
        { n: 16, texto: '    return ultimo == NULL;' },
        { n: 17, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Vacía si no hay último. Con un solo nodo, `ultimo` apunta a él.',
    },
    {
      lineas: [
        { n: 19, texto: 'void ListaCircular::insertarInicio(int valor) {' },
        { n: 29, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`insertarInicio`: el nuevo queda justo después de `ultimo`, que es donde está el primero. O(1).',
      mas: {
        porque:
          'Por eso la lista guarda `ultimo` y no `primero`: desde el último se llega al primero en un paso (`ultimo->getSig()`), pero desde el primero habría que dar toda la vuelta para llegar al último.',
      },
    },
    {
      lineas: [{ n: 20, texto: '    Nodo* nuevo = new Nodo(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo, con `sig` en `NULL` por un momento.',
    },
    {
      lineas: [
        { n: 21, texto: '    if (ultimo == NULL) {' },
        { n: 23, texto: '        nuevo->setSig(nuevo);' },
        { n: 24, texto: '        ultimo = nuevo;' },
        { n: 25, texto: '    } else {' },
        { n: 28, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Con la lista vacía, el nuevo es el primero y el último: su `sig` apunta a sí mismo. El círculo más chico tiene un nodo.',
      mas: {
        memoria:
          'Un nodo que se apunta a sí mismo: en el dibujo, una flecha que sale y vuelve a la misma caja. Aquí es correcto; en una lista simple sería el síntoma de un re-enlace al revés.',
        error:
          'Dejar el `sig` del único nodo en `NULL`: la lista deja de ser circular y el primer `do`/`while` que la recorra desreferencia `NULL`.',
      },
    },
    {
      lineas: [{ n: 26, texto: '        nuevo->setSig(ultimo->getSig());' }],
      tipo: 'sentencia',
      corta:
        'Paso 1: el nuevo apunta al primero (`ultimo->getSig()`). Primero se engancha lo nuevo.',
    },
    {
      lineas: [{ n: 27, texto: '        ultimo->setSig(nuevo);' }],
      tipo: 'sentencia',
      corta: 'Paso 2: el último apunta al nuevo, que pasa a ser el primero. `ultimo` no cambia.',
      mas: {
        error:
          'Al revés, el último apuntaría al nuevo y el nuevo copiaría esa dirección: se apuntaría a sí mismo y el resto del círculo quedaría perdido. La misma trampa que en la lista simple.',
      },
    },
    {
      lineas: [
        { n: 31, texto: 'void ListaCircular::insertarFinal(int valor) {' },
        { n: 42, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`insertarFinal`: el nuevo va en el mismo lugar que al inicio, y después `ultimo` se mueve a él. También O(1).',
    },
    {
      lineas: [{ n: 32, texto: '    Nodo* nuevo = new Nodo(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo.',
    },
    {
      lineas: [
        { n: 33, texto: '    if (ultimo == NULL) {' },
        { n: 34, texto: '        nuevo->setSig(nuevo);' },
        { n: 35, texto: '    } else {' },
        { n: 39, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Lista vacía: el único nodo se apunta a sí mismo. Si no, se mete entre el último y el primero (el `else`).',
    },
    {
      lineas: [
        { n: 37, texto: '        nuevo->setSig(ultimo->getSig());' },
        { n: 38, texto: '        ultimo->setSig(nuevo);' },
      ],
      tipo: 'sentencia',
      corta:
        'Las dos líneas de `insertarInicio`, en el mismo orden: el nuevo queda entre el último y el primero.',
    },
    {
      lineas: [{ n: 41, texto: '    ultimo = nuevo;' }],
      tipo: 'sentencia',
      corta:
        'La única diferencia con insertar al inicio: el nuevo pasa a ser el último. En un círculo, inicio y final están en el mismo lugar.',
      mas: {
        como: 'Con `5 -> 8 -> 3` y el 7: el 7 queda entre el 3 y el 5. Si `ultimo` sigue en el 3, el 7 es el primero; si pasa al 7, el 7 es el último.',
      },
    },
    {
      lineas: [
        { n: 44, texto: 'bool ListaCircular::eliminarInicio() {' },
        { n: 57, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`eliminarInicio` quita el nodo que sigue a `ultimo`. O(1).',
    },
    {
      lineas: [
        { n: 45, texto: '    if (ultimo == NULL) {' },
        { n: 46, texto: '        return false;' },
        { n: 47, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Lista vacía: nada que quitar.',
    },
    {
      lineas: [{ n: 48, texto: '    Nodo* primero = ultimo->getSig();' }],
      tipo: 'sentencia',
      corta:
        'Una variable local llamada `primero` guarda el nodo que sale. La lista no tiene un atributo con ese nombre.',
    },
    {
      lineas: [
        { n: 49, texto: '    if (primero == ultimo) {' },
        { n: 51, texto: '        ultimo = NULL;' },
        { n: 52, texto: '    } else {' },
        { n: 54, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si el primero es también el último, había un solo nodo: la lista queda vacía. Si no, el último salta por encima del primero (el `else`).',
      mas: {
        error:
          'Sin este caso, con un solo nodo `ultimo->setSig(primero->getSig())` haría que el nodo se apuntara a sí mismo (ya lo hacía), y tras el `delete` `ultimo` quedaría colgante.',
      },
    },
    {
      lineas: [{ n: 53, texto: '        ultimo->setSig(primero->getSig());' }],
      tipo: 'sentencia',
      corta:
        'El último apunta al segundo: el primero queda fuera del círculo. `primero` todavía sabe dónde está.',
    },
    {
      lineas: [
        { n: 55, texto: '    delete primero;' },
        { n: 56, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Fuera del círculo, se libera.',
    },
    {
      lineas: [
        { n: 59, texto: 'void ListaCircular::avanzar() {' },
        { n: 60, texto: '    if (ultimo != NULL) {' },
        { n: 61, texto: '        ultimo = ultimo->getSig();' },
        { n: 62, texto: '    }' },
        { n: 63, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`avanzar` mueve `ultimo` un nodo: el que era el primero pasa a ser el último. Ningún nodo se mueve ni se re-enlaza.',
      mas: {
        porque:
          'Es el turno rotativo: el que fue atendido pasa al final de la fila. En una lista simple habría que quitarlo del principio e insertarlo al final; en la circular basta mover un puntero.',
        como: 'Con `5 -> 8 -> 3` y `ultimo` en el 3: tras `avanzar`, `ultimo` está en el 5 y la vuelta se lee `8 -> 3 -> 5`.',
      },
    },
    {
      lineas: [
        { n: 65, texto: 'int ListaCircular::buscar(int valor) const {' },
        { n: 80, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`buscar` da una sola vuelta y devuelve la posición (0 = el primero) o -1.',
    },
    {
      lineas: [
        { n: 66, texto: '    if (ultimo == NULL) {' },
        { n: 67, texto: '        return -1;' },
        { n: 68, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'La lista vacía se descarta antes: el `do` de abajo entra al menos una vez y necesita un nodo.',
    },
    {
      lineas: [
        { n: 70, texto: '    Nodo* aux = ultimo->getSig();' },
        { n: 71, texto: '    int posicion = 0;' },
      ],
      tipo: 'sentencia',
      corta: '`aux` empieza en el primero, el que sigue a `ultimo`.',
    },
    {
      lineas: [
        { n: 72, texto: '    do {' },
        { n: 73, texto: '        if (aux->getDato() == valor) {' },
        { n: 74, texto: '            return posicion;' },
        { n: 75, texto: '        }' },
        { n: 76, texto: '        aux = aux->getSig();' },
        { n: 77, texto: '        posicion++;' },
        { n: 78, texto: '    } while (aux != ultimo->getSig());' },
      ],
      tipo: 'sentencia',
      corta:
        'Compara y avanza hasta volver al primero. Es un `do`/`while` porque al empezar `aux` ya está en el primero.',
      mas: {
        porque:
          'Un `while (aux != ultimo->getSig())` común no entraría nunca: la condición es falsa desde el principio. El `do` hace la primera vuelta antes de preguntar.',
        error:
          'Esperar `NULL`, como en la lista simple (`while (aux != NULL)`): en un círculo nunca llega, y el ciclo da vueltas para siempre.',
      },
    },
    {
      lineas: [{ n: 79, texto: '    return -1;' }],
      tipo: 'sentencia',
      corta: 'Una vuelta completa sin encontrarlo.',
    },
    {
      lineas: [
        { n: 82, texto: 'void ListaCircular::mostrar() const {' },
        { n: 93, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`mostrar` escribe una vuelta y dice a quién vuelve: `5 -> 8 -> 3 -> (vuelve a 5)`.',
    },
    {
      lineas: [
        { n: 83, texto: '    if (ultimo == NULL) {' },
        { n: 84, texto: '        cout << "(vacia)" << endl;' },
        { n: 85, texto: '        return;' },
        { n: 86, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Lista vacía: no hay vuelta que mostrar.',
    },
    {
      lineas: [
        { n: 87, texto: '    Nodo* aux = ultimo->getSig();' },
        { n: 88, texto: '    do {' },
        { n: 89, texto: '        cout << aux->getDato() << " -> ";' },
        { n: 90, texto: '        aux = aux->getSig();' },
        { n: 91, texto: '    } while (aux != ultimo->getSig());' },
      ],
      tipo: 'sentencia',
      corta:
        'El recorrido circular: desde el primero, un `do`/`while` que para al volver a él. Es el esqueleto de toda vuelta.',
    },
    {
      lineas: [{ n: 92, texto: '    cout << "(vuelve a " << aux->getDato() << ")" << endl;' }],
      tipo: 'sentencia',
      corta:
        'Al salir, `aux` está otra vez en el primero: se muestra para que se vea el círculo cerrado.',
    },
    {
      lineas: [
        { n: 95, texto: 'void ListaCircular::vaciar() {' },
        { n: 96, texto: '    while (ultimo != NULL) {' },
        { n: 97, texto: '        eliminarInicio();' },
        { n: 98, texto: '    }' },
        { n: 99, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`vaciar` quita el primero hasta que no quede nada. Funciona porque `eliminarInicio` pone `ultimo` en `NULL` al quitar el último nodo.',
    },
  ],
};
