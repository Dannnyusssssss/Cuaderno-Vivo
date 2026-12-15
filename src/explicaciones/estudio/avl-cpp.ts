// Estudio de AVL.cpp (ejercicio avl, Unidad 2.4): el árbol AVL, un ABB que
// guarda la altura en cada nodo y, al volver de insertar o eliminar, revisa el
// factor de equilibrio y rota. La teoría de 2.4.2 y 2.4.3 enlaza las líneas de
// balancear, las rotaciones y eliminar. Cada línea guarda su texto: si el
// archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_AVL_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-4-arboles/avl',
  archivo: 'AVL.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "AVL.h"' }],
      tipo: 'directiva',
      corta: 'Trae la declaración de la clase `AVL`, que incluye la de `NodoAVL`.',
    },
    {
      lineas: [
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta: '`<cstddef>` define `NULL`; `<iostream>` trae `cout` para los recorridos y `mostrar`.',
    },
    {
      lineas: [{ n: 5, texto: 'using namespace std;' }],
      tipo: 'declaracion',
      corta: 'Permite escribir `cout` y `endl` sin `std::`.',
    },
    {
      lineas: [
        { n: 7, texto: 'AVL::AVL() {' },
        { n: 8, texto: '    raiz = NULL;' },
        { n: 9, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'Crea el árbol vacío: `raiz` en `NULL`.',
    },
    {
      lineas: [
        { n: 11, texto: 'AVL::~AVL() {' },
        { n: 12, texto: '    liberar(raiz);' },
        { n: 13, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Libera todos los nodos con `liberar`, en postorden, como el ABB.',
    },
    {
      lineas: [
        { n: 15, texto: 'int AVL::alt(NodoAVL* n) const {' },
        { n: 16, texto: '    return n == NULL ? 0 : n->getAltura();' },
        { n: 17, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Altura de un nodo, leída del atributo: 0 si es `NULL`, para no tener que preguntarlo en cada cuenta.',
      mas: {
        porque:
          'El AVL guarda la altura en cada nodo para no recalcularla: el `altura` recursivo del ABB recorre todo el subárbol, y aquí se consulta muchas veces por inserción. Leer un atributo cuesta O(1).',
      },
    },
    {
      lineas: [
        { n: 19, texto: 'int AVL::fe(NodoAVL* n) const {' },
        { n: 20, texto: '    return n == NULL ? 0 : alt(n->getIzq()) - alt(n->getDer());' },
        { n: 21, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Factor de equilibrio: altura del subárbol izquierdo menos la del derecho. Positivo, pesa a la izquierda; negativo, a la derecha.',
      mas: {
        como: 'En un AVL cada nodo tiene fe −1, 0 o +1: sus dos subárboles miden lo mismo o difieren en un nivel. Si llega a +2 o −2, hay que rotar.',
      },
    },
    {
      lineas: [
        { n: 23, texto: 'void AVL::actualizar(NodoAVL* n) {' },
        { n: 27, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Recalcula la altura guardada en `n` a partir de las de sus hijos.',
    },
    {
      lineas: [
        { n: 24, texto: '    int a = alt(n->getIzq());' },
        { n: 25, texto: '    int b = alt(n->getDer());' },
        { n: 26, texto: '    n->setAltura(1 + (a > b ? a : b));' },
      ],
      tipo: 'sentencia',
      corta:
        'La mayor altura de los dos hijos, más 1 por el propio nodo. Los hijos tienen que estar ya al día.',
    },
    {
      lineas: [
        { n: 29, texto: 'NodoAVL* AVL::rotarDerecha(NodoAVL* z) {' },
        { n: 36, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Rotación a la derecha sobre `z`: su hijo izquierdo `y` sube a su lugar y `z` baja a la derecha de `y`. Devuelve la nueva raíz del subárbol.',
      mas: {
        porque:
          'Arregla un subárbol pesado a la izquierda en línea recta (caso LL): subir a `y` acorta un nivel el lado izquierdo y alarga uno el derecho. El orden se conserva: `y < z` antes y después.',
      },
    },
    {
      lineas: [{ n: 30, texto: '    NodoAVL* y = z->getIzq(); // y sube' }],
      tipo: 'sentencia',
      corta: '`y` es el hijo izquierdo de `z`: el que va a subir.',
    },
    {
      lineas: [
        { n: 31, texto: '    z->setIzq(y->getDer()); // el subarbol derecho de y pasa a z' },
      ],
      tipo: 'sentencia',
      corta: 'El subárbol derecho de `y` pasa a ser el izquierdo de `z`.',
      mas: {
        porque:
          'Esos nodos son mayores que `y` y menores que `z`. Después de la rotación, `y` necesita su lado derecho para `z`, y el lugar libre que respeta el orden es a la izquierda de `z`.',
      },
    },
    {
      lineas: [{ n: 32, texto: '    y->setDer(z); // z baja a la derecha de y' }],
      tipo: 'sentencia',
      corta: '`z` cuelga ahora a la derecha de `y`: `y` es la raíz del subárbol.',
    },
    {
      lineas: [
        { n: 33, texto: '    actualizar(z); // primero el que quedo abajo' },
        { n: 34, texto: '    actualizar(y);' },
      ],
      tipo: 'sentencia',
      corta:
        'Actualiza las alturas, primero la de `z` y después la de `y`: `z` quedó abajo y la altura de `y` depende de la suya.',
    },
    {
      lineas: [{ n: 35, texto: '    return y;' }],
      tipo: 'sentencia',
      corta: 'Devuelve `y`: quien llamó lo engancha donde antes estaba `z`.',
    },
    {
      lineas: [
        { n: 38, texto: 'NodoAVL* AVL::rotarIzquierda(NodoAVL* z) {' },
        { n: 45, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Rotación a la izquierda sobre `z`: el espejo de la anterior. El hijo derecho `y` sube y `z` baja a su izquierda.',
      mas: {
        porque: 'Arregla el caso RR: un subárbol pesado a la derecha en línea recta.',
      },
    },
    {
      lineas: [{ n: 39, texto: '    NodoAVL* y = z->getDer(); // y sube' }],
      tipo: 'sentencia',
      corta: '`y` es el hijo derecho de `z`.',
    },
    {
      lineas: [
        { n: 40, texto: '    z->setDer(y->getIzq()); // el subarbol izquierdo de y pasa a z' },
      ],
      tipo: 'sentencia',
      corta:
        'El subárbol izquierdo de `y` (mayores que `z`, menores que `y`) pasa a la derecha de `z`.',
    },
    {
      lineas: [{ n: 41, texto: '    y->setIzq(z); // z baja a la izquierda de y' }],
      tipo: 'sentencia',
      corta: '`z` baja a la izquierda de `y`.',
    },
    {
      lineas: [
        { n: 42, texto: '    actualizar(z);' },
        { n: 43, texto: '    actualizar(y);' },
      ],
      tipo: 'sentencia',
      corta: 'Primero la altura de `z`, que quedó abajo; después la de `y`.',
    },
    {
      lineas: [{ n: 44, texto: '    return y;' }],
      tipo: 'sentencia',
      corta: 'Devuelve `y`, la nueva raíz del subárbol.',
    },
    {
      lineas: [
        { n: 47, texto: 'NodoAVL* AVL::balancear(NodoAVL* n) {' },
        { n: 61, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Revisa un nodo al volver de la recursión: actualiza su altura y, si su fe llegó a ±2, rota. Devuelve la raíz del subárbol, rotado o no.',
      mas: {
        como: 'Se llama en cada nodo del camino, de abajo hacia arriba: el primero con |fe| = 2 es `z`; `y`, su hijo del lado más alto; y `x`, el hijo más alto de `y`.',
      },
    },
    {
      lineas: [
        { n: 48, texto: '    actualizar(n);' },
        { n: 49, texto: '    int f = fe(n);' },
      ],
      tipo: 'sentencia',
      corta:
        'Primero la altura, con los hijos ya al día por la recursión; después, el fe con esa altura.',
    },
    {
      lineas: [{ n: 50, texto: '    if (f > 1) { // pesado a la izquierda' }],
      tipo: 'sentencia',
      corta:
        'fe > 1: el lado izquierdo mide dos niveles más. `z` es este nodo e `y`, su hijo izquierdo.',
    },
    {
      lineas: [
        { n: 51, texto: '        if (fe(n->getIzq()) < 0) // codo: caso Izquierda-Derecha' },
        { n: 52, texto: '            n->setIzq(rotarIzquierda(n->getIzq()));' },
      ],
      tipo: 'sentencia',
      corta:
        'Si `y` pesa hacia el otro lado (fe(y) < 0), es un codo: caso LR. Primero rota `y` a la izquierda para enderezarlo.',
      mas: {
        porque:
          'En el codo, `x` está entre `y` y `z`. Una rotación simple sobre `z` solo cambiaría el codo de lado. Rotar antes sobre `y` sube a `x` y deja los tres en línea recta, el caso LL, que una rotación a la derecha resuelve.',
      },
    },
    {
      lineas: [{ n: 53, texto: '        return rotarDerecha(n);' }],
      tipo: 'sentencia',
      corta:
        'Rotación a la derecha sobre `z`: con LL basta esta; con LR es la segunda de la doble.',
    },
    {
      lineas: [{ n: 54, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el caso pesado a la izquierda.',
    },
    {
      lineas: [{ n: 55, texto: '    if (f < -1) { // pesado a la derecha' }],
      tipo: 'sentencia',
      corta: 'fe < −1: pesa a la derecha. `y` es el hijo derecho de `z`.',
    },
    {
      lineas: [
        { n: 56, texto: '        if (fe(n->getDer()) > 0) // codo: caso Derecha-Izquierda' },
        { n: 57, texto: '            n->setDer(rotarDerecha(n->getDer()));' },
      ],
      tipo: 'sentencia',
      corta:
        'Si `y` pesa a la izquierda (fe(y) > 0), es el codo RL: primero rota `y` a la derecha.',
    },
    {
      lineas: [{ n: 58, texto: '        return rotarIzquierda(n);' }],
      tipo: 'sentencia',
      corta: 'Rotación a la izquierda sobre `z`: con RR basta esta; con RL es la segunda.',
    },
    {
      lineas: [{ n: 59, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el caso pesado a la derecha.',
    },
    {
      lineas: [{ n: 60, texto: '    return n; // fe entre -1 y 1: nada que arreglar' }],
      tipo: 'sentencia',
      corta: 'El fe está entre −1 y 1: el nodo está equilibrado y se devuelve tal cual.',
    },
    {
      lineas: [
        { n: 63, texto: 'NodoAVL* AVL::insertar(NodoAVL* r, int x) {' },
        { n: 73, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Inserta como en el ABB y, al volver, equilibra cada nodo del camino.',
    },
    {
      lineas: [
        { n: 64, texto: '    if (r == NULL)' },
        { n: 65, texto: '        return new NodoAVL(x);' },
      ],
      tipo: 'sentencia',
      corta: 'Llegó a un hueco: el nodo nuevo entra como hoja, con altura 1.',
    },
    {
      lineas: [
        { n: 66, texto: '    if (x < r->getDato())' },
        { n: 67, texto: '        r->setIzq(insertar(r->getIzq(), x));' },
      ],
      tipo: 'sentencia',
      corta: 'Menor: baja por la izquierda y engancha lo que devuelve.',
    },
    {
      lineas: [
        { n: 68, texto: '    else if (x > r->getDato())' },
        { n: 69, texto: '        r->setDer(insertar(r->getDer(), x));' },
      ],
      tipo: 'sentencia',
      corta: 'Mayor: baja por la derecha.',
    },
    {
      lineas: [
        { n: 70, texto: '    else' },
        { n: 71, texto: '        return r; // ya estaba: no se repite' },
      ],
      tipo: 'sentencia',
      corta: 'Igual: ya estaba. Se devuelve sin balancear, porque nada cambió.',
    },
    {
      lineas: [{ n: 72, texto: '    return balancear(r); // lo unico distinto del ABB' }],
      tipo: 'sentencia',
      corta: 'Lo único distinto del ABB: antes de devolver el subárbol, lo equilibra.',
      mas: {
        como: 'Como casi toda llamada termina con `balancear` (la que encuentra la clave repetida sale antes, sin cambiar nada), al deshacerse la recursión se revisan uno por uno los nodos del camino, desde el padre de la hoja nueva hasta la raíz.',
      },
    },
    {
      lineas: [
        { n: 75, texto: 'bool AVL::buscar(NodoAVL* r, int x) const {' },
        { n: 83, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Busca igual que en el ABB: el equilibrio no cambia la regla de orden.',
    },
    {
      lineas: [
        { n: 76, texto: '    if (r == NULL)' },
        { n: 77, texto: '        return false;' },
      ],
      tipo: 'sentencia',
      corta: 'Llegó a `NULL`: no está.',
    },
    {
      lineas: [
        { n: 78, texto: '    if (x == r->getDato())' },
        { n: 79, texto: '        return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Lo encontró.',
    },
    {
      lineas: [
        { n: 80, texto: '    if (x < r->getDato())' },
        { n: 81, texto: '        return buscar(r->getIzq(), x);' },
      ],
      tipo: 'sentencia',
      corta: 'Menor: sigue por la izquierda.',
    },
    {
      lineas: [{ n: 82, texto: '    return buscar(r->getDer(), x);' }],
      tipo: 'sentencia',
      corta: 'Mayor: sigue por la derecha.',
    },
    {
      lineas: [
        { n: 85, texto: 'NodoAVL* AVL::minimo(NodoAVL* r) const {' },
        { n: 89, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Devuelve el nodo con el menor dato del subárbol: el del extremo izquierdo.',
    },
    {
      lineas: [
        { n: 86, texto: '    while (r->getIzq() != NULL)' },
        { n: 87, texto: '        r = r->getIzq();' },
      ],
      tipo: 'sentencia',
      corta: 'Baja por la izquierda mientras pueda.',
    },
    {
      lineas: [{ n: 88, texto: '    return r;' }],
      tipo: 'sentencia',
      corta: 'El que no tiene hijo izquierdo es el mínimo.',
    },
    {
      lineas: [
        { n: 91, texto: 'NodoAVL* AVL::eliminar(NodoAVL* r, int x) {' },
        { n: 116, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Elimina como en el ABB (tres casos) y, al volver, equilibra cada nodo del camino.',
      mas: {
        porque:
          'En la inserción, una rotación devuelve al subárbol la altura que tenía antes y nada más arriba cambia. Al eliminar no pasa eso: el subárbol rotado puede quedar un nivel más bajo que antes de eliminar, y ese nivel menos puede desequilibrar a un nodo de más arriba, que también necesita su rotación.',
      },
    },
    {
      lineas: [
        { n: 92, texto: '    if (r == NULL)' },
        { n: 93, texto: '        return NULL;' },
      ],
      tipo: 'sentencia',
      corta: 'Llegó a `NULL`: no está.',
    },
    {
      lineas: [
        { n: 94, texto: '    if (x < r->getDato()) {' },
        { n: 95, texto: '        r->setIzq(eliminar(r->getIzq(), x));' },
      ],
      tipo: 'sentencia',
      corta: 'Menor: elimina en el subárbol izquierdo.',
    },
    {
      lineas: [
        { n: 96, texto: '    } else if (x > r->getDato()) {' },
        { n: 97, texto: '        r->setDer(eliminar(r->getDer(), x));' },
      ],
      tipo: 'sentencia',
      corta: 'Mayor: elimina en el derecho.',
    },
    {
      lineas: [{ n: 98, texto: '    } else {' }],
      tipo: 'sentencia',
      corta: 'Igual: este es el nodo que hay que quitar.',
    },
    {
      lineas: [
        { n: 99, texto: '        if (r->getIzq() == NULL) {' },
        { n: 100, texto: '            NodoAVL* hijo = r->getDer();' },
        { n: 101, texto: '            delete r;' },
        { n: 102, texto: '            return hijo;' },
        { n: 103, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin hijo izquierdo (hoja o solo derecho): sube el derecho y se libera el nodo.',
    },
    {
      lineas: [
        { n: 104, texto: '        if (r->getDer() == NULL) {' },
        { n: 105, texto: '            NodoAVL* hijo = r->getIzq();' },
        { n: 106, texto: '            delete r;' },
        { n: 107, texto: '            return hijo;' },
        { n: 108, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin hijo derecho: sube el izquierdo.',
    },
    {
      lineas: [
        { n: 109, texto: '        NodoAVL* suc = minimo(r->getDer());' },
        { n: 110, texto: '        r->setDato(suc->getDato());' },
        { n: 111, texto: '        r->setDer(eliminar(r->getDer(), suc->getDato()));' },
      ],
      tipo: 'sentencia',
      corta: 'Dos hijos: copia el sucesor inorden y lo quita del subárbol derecho, como en el ABB.',
    },
    {
      lineas: [{ n: 112, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el caso «es igual».',
    },
    {
      lineas: [{ n: 115, texto: '    return balancear(r);' }],
      tipo: 'sentencia',
      corta: 'Al volver de la recursión, revisa este nodo del camino.',
    },
    {
      lineas: [
        { n: 118, texto: 'void AVL::preorden(NodoAVL* r) const {' },
        { n: 124, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Preorden: raíz, izquierdo, derecho. Igual que en el ABB.',
    },
    {
      lineas: [
        { n: 119, texto: '    if (r == NULL)' },
        { n: 120, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Un subárbol vacío no escribe nada.',
    },
    {
      lineas: [
        { n: 121, texto: '    cout << r->getDato() << " ";' },
        { n: 122, texto: '    preorden(r->getIzq());' },
        { n: 123, texto: '    preorden(r->getDer());' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe el nodo y después recorre sus dos subárboles.',
    },
    {
      lineas: [
        { n: 126, texto: 'void AVL::inorden(NodoAVL* r) const {' },
        { n: 132, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Inorden: izquierdo, raíz, derecho. Las claves salen ordenadas, también después de rotar.',
      mas: {
        porque:
          'Una rotación nunca cambia el orden: solo cambia quién cuelga de quién. Por eso el inorden de un AVL es igual al de un ABB con las mismas claves.',
      },
    },
    {
      lineas: [
        { n: 127, texto: '    if (r == NULL)' },
        { n: 128, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Un subárbol vacío no escribe nada.',
    },
    {
      lineas: [
        { n: 129, texto: '    inorden(r->getIzq());' },
        { n: 130, texto: '    cout << r->getDato() << " ";' },
        { n: 131, texto: '    inorden(r->getDer());' },
      ],
      tipo: 'sentencia',
      corta: 'Izquierdo, nodo, derecho.',
    },
    {
      lineas: [
        { n: 134, texto: 'void AVL::postorden(NodoAVL* r) const {' },
        { n: 140, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Postorden: izquierdo, derecho y, al final, la raíz.',
    },
    {
      lineas: [
        { n: 135, texto: '    if (r == NULL)' },
        { n: 136, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Un subárbol vacío no escribe nada.',
    },
    {
      lineas: [
        { n: 137, texto: '    postorden(r->getIzq());' },
        { n: 138, texto: '    postorden(r->getDer());' },
        { n: 139, texto: '    cout << r->getDato() << " ";' },
      ],
      tipo: 'sentencia',
      corta: 'Los dos subárboles y después el nodo.',
    },
    {
      lineas: [
        { n: 142, texto: 'void AVL::imprimirNivel(NodoAVL* r, int nivel) const {' },
        { n: 149, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe solo los nodos de un nivel, restando 1 al bajar.',
    },
    {
      lineas: [
        { n: 143, texto: '    if (r == NULL)' },
        { n: 144, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Subárbol vacío: nada en este nivel.',
    },
    {
      lineas: [
        { n: 145, texto: '    if (nivel == 1)' },
        { n: 146, texto: '        cout << r->getDato() << " ";' },
      ],
      tipo: 'sentencia',
      corta: 'Si `nivel` es 1, es del nivel pedido: lo escribe.',
    },
    {
      lineas: [
        { n: 147, texto: '    imprimirNivel(r->getIzq(), nivel - 1);' },
        { n: 148, texto: '    imprimirNivel(r->getDer(), nivel - 1);' },
      ],
      tipo: 'sentencia',
      corta: 'Baja a los dos hijos con un nivel menos.',
    },
    {
      lineas: [
        { n: 151, texto: 'void AVL::mostrar(NodoAVL* r, int nivel) const {' },
        { n: 159, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Dibuja el árbol acostado, como el ABB, con el fe de cada nodo al lado.',
    },
    {
      lineas: [
        { n: 152, texto: '    if (r == NULL)' },
        { n: 153, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Un subárbol vacío no dibuja nada.',
    },
    {
      lineas: [{ n: 154, texto: '    mostrar(r->getDer(), nivel + 1);' }],
      tipo: 'sentencia',
      corta: 'Primero el subárbol derecho: los mayores quedan arriba.',
    },
    {
      lineas: [
        { n: 155, texto: '    for (int i = 0; i < nivel; i++)' },
        { n: 156, texto: '        cout << " ";' },
      ],
      tipo: 'sentencia',
      corta: '4 espacios por nivel.',
    },
    {
      lineas: [{ n: 157, texto: '    cout << r->getDato() << " (fe=" << fe(r) << ")" << endl;' }],
      tipo: 'sentencia',
      corta: 'Escribe el dato y su fe: después de cada operación todos deben ser −1, 0 o 1.',
    },
    {
      lineas: [{ n: 158, texto: '    mostrar(r->getIzq(), nivel + 1);' }],
      tipo: 'sentencia',
      corta: 'Al final, el subárbol izquierdo.',
    },
    {
      lineas: [
        { n: 161, texto: 'void AVL::liberar(NodoAVL* r) {' },
        { n: 167, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Libera el subárbol en postorden: los hijos antes que el nodo.',
    },
    {
      lineas: [
        { n: 162, texto: '    if (r == NULL)' },
        { n: 163, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Nada que liberar.',
    },
    {
      lineas: [
        { n: 164, texto: '    liberar(r->getIzq());' },
        { n: 165, texto: '    liberar(r->getDer());' },
      ],
      tipo: 'sentencia',
      corta: 'Primero los dos subárboles.',
    },
    {
      lineas: [{ n: 166, texto: '    delete r;' }],
      tipo: 'sentencia',
      corta: 'Después el nodo, que ya no tiene nada colgando.',
    },
    {
      lineas: [
        { n: 169, texto: 'void AVL::insertar(int x) {' },
        { n: 170, texto: '    raiz = insertar(raiz, x); // una rotacion en la raiz la cambia' },
        { n: 171, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Inserta desde la raíz y guarda lo que devuelve: una rotación en la raíz cambia la raíz del árbol.',
      mas: {
        como: 'Con 10 20 30, al insertar el 30 la raíz 10 queda con fe −2 y rota a la izquierda: la raíz nueva es 20. Sin `raiz =`, el árbol seguiría empezando en 10, que ahora es una hoja.',
      },
    },
    {
      lineas: [
        { n: 173, texto: 'bool AVL::buscar(int x) const {' },
        { n: 174, texto: '    return buscar(raiz, x);' },
        { n: 175, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Busca desde la raíz.',
    },
    {
      lineas: [
        { n: 177, texto: 'void AVL::eliminar(int x) {' },
        { n: 178, texto: '    raiz = eliminar(raiz, x);' },
        { n: 179, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Elimina desde la raíz y guarda la nueva: puede cambiar por el caso 1 o 2 o por una rotación.',
    },
    {
      lineas: [
        { n: 181, texto: 'void AVL::preorden() const {' },
        { n: 182, texto: '    preorden(raiz);' },
        { n: 183, texto: '    cout << endl;' },
        { n: 184, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Preorden de todo el árbol.',
    },
    {
      lineas: [
        { n: 186, texto: 'void AVL::inorden() const {' },
        { n: 187, texto: '    inorden(raiz);' },
        { n: 188, texto: '    cout << endl;' },
        { n: 189, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Inorden de todo el árbol: de menor a mayor.',
    },
    {
      lineas: [
        { n: 191, texto: 'void AVL::postorden() const {' },
        { n: 192, texto: '    postorden(raiz);' },
        { n: 193, texto: '    cout << endl;' },
        { n: 194, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Postorden de todo el árbol.',
    },
    {
      lineas: [
        { n: 196, texto: 'void AVL::porNiveles() const {' },
        { n: 201, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Por niveles: escribe el nivel 1, el 2, y así hasta la altura.',
    },
    {
      lineas: [{ n: 197, texto: '    int h = alt(raiz);' }],
      tipo: 'sentencia',
      corta: 'La altura guardada en la raíz dice cuántos niveles hay.',
    },
    {
      lineas: [
        { n: 198, texto: '    for (int nivel = 1; nivel <= h; nivel++)' },
        { n: 199, texto: '        imprimirNivel(raiz, nivel);' },
      ],
      tipo: 'sentencia',
      corta: 'Un nivel por vuelta, de arriba hacia abajo.',
    },
    {
      lineas: [{ n: 200, texto: '    cout << endl;' }],
      tipo: 'sentencia',
      corta: 'Termina el renglón.',
    },
    {
      lineas: [
        { n: 203, texto: 'int AVL::altura() const {' },
        { n: 204, texto: '    return alt(raiz);' },
        { n: 205, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Altura de todo el árbol: la que guarda la raíz. En un AVL de n nodos nunca pasa de 1,44 · log₂(n + 2): es O(log n).',
    },
    {
      lineas: [
        { n: 207, texto: 'void AVL::mostrar() const {' },
        { n: 212, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Dibuja todo el árbol o avisa que está vacío.',
    },
    {
      lineas: [
        { n: 208, texto: '    if (raiz == NULL)' },
        { n: 209, texto: '        cout << "(arbol vacio)" << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Sin raíz: lo dice.',
    },
    {
      lineas: [
        { n: 210, texto: '    else' },
        { n: 211, texto: '        mostrar(raiz, 0);' },
      ],
      tipo: 'sentencia',
      corta: 'Si no, dibuja desde la raíz.',
    },
  ],
};
