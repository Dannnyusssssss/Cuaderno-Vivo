// Estudio de ArbolB.cpp (ejercicio arbol-b, Unidad 2.4): el árbol B de orden m,
// con la división al insertar (sube la clave del medio) y, al eliminar, el
// préstamo que gira por el padre y la fusión que baja el separador. La teoría
// de 2.4.2 y 2.4.3 enlaza las líneas de cada receta. Cada línea guarda su
// texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_ARBOL_B_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-4-arboles/arbol-b',
  archivo: 'ArbolB.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "ArbolB.h"' }],
      tipo: 'directiva',
      corta: 'Trae la declaración de `ArbolB`, que incluye la de `NodoB`.',
    },
    {
      lineas: [
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta: '`<cstddef>` define `NULL`; `<iostream>` trae `cout` para `mostrar`.',
    },
    {
      lineas: [{ n: 5, texto: 'using namespace std;' }],
      tipo: 'declaracion',
      corta: 'Permite escribir `cout` y `endl` sin `std::`.',
    },
    {
      lineas: [
        { n: 7, texto: 'ArbolB::ArbolB(int orden) {' },
        { n: 8, texto: '    m = orden;' },
        { n: 9, texto: '    raiz = new NodoB(m, true);' },
        { n: 10, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'Guarda el orden `m` y crea la raíz: un nodo hoja sin claves. El árbol B nunca tiene `raiz` en `NULL`.',
      mas: {
        como: 'Con m = 3, cada nodo tiene a lo sumo 2 claves y 3 hijos; con m = 4, 3 claves y 4 hijos. `NodoB` reserva una clave y un hijo de sobra para el momento del desborde.',
      },
    },
    {
      lineas: [
        { n: 12, texto: 'ArbolB::~ArbolB() {' },
        { n: 13, texto: '    delete raiz;' },
        { n: 14, texto: '}' },
      ],
      tipo: 'destructor',
      corta:
        'Libera la raíz. El destructor de `NodoB` libera a sus hijos, y ellos a los suyos: cae el árbol entero.',
    },
    {
      lineas: [
        { n: 16, texto: 'bool ArbolB::insertar(NodoB* p, int x, int& subida, NodoB*& nuevoDer) {' },
        { n: 62, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Inserta `x` en el subárbol de `p`. Devuelve `true` si `p` se dividió: entonces deja en `subida` la clave que sube y en `nuevoDer` el nodo nuevo.',
      mas: {
        porque:
          'Quien llama es el padre de `p`, y solo él puede recibir la clave que sube. Por eso la división no se resuelve aquí: se avisa con `true` y los dos parámetros por referencia (`int&`, `NodoB*&`) llevan los datos hacia arriba.',
      },
    },
    {
      lineas: [
        { n: 17, texto: '    int i = 0;' },
        { n: 18, texto: '    while (i < p->getN() && p->getClave(i) < x)' },
        { n: 19, texto: '        i++; // al salir, i es el hueco de x' },
      ],
      tipo: 'sentencia',
      corta:
        'Avanza `i` mientras la clave `i` sea menor que `x`. Al salir, `i` es el hueco de `x` y el número del hijo por donde bajar.',
    },
    {
      lineas: [
        { n: 20, texto: '    if (i < p->getN() && p->getClave(i) == x)' },
        { n: 21, texto: '        return false; // ya esta: no se repite' },
      ],
      tipo: 'sentencia',
      corta: 'Si la clave `i` es `x`, ya está: no se repite y no hubo división.',
    },
    {
      lineas: [{ n: 23, texto: '    if (p->esHoja()) {' }],
      tipo: 'sentencia',
      corta: 'En un árbol B siempre se inserta en una hoja.',
      mas: {
        porque:
          'Una clave nueva en un nodo interno necesitaría un hijo más para separar, y no hay de dónde sacarlo. En la hoja no hay hijos que acomodar: solo se corren las mayores.',
      },
    },
    {
      lineas: [
        {
          n: 24,
          texto: '        for (int j = p->getN(); j > i; j--) // hace lugar corriendo las mayores',
        },
        { n: 25, texto: '            p->setClave(j, p->getClave(j - 1));' },
      ],
      tipo: 'sentencia',
      corta:
        'Corre una posición a la derecha las claves mayores que `x`, desde la última, para abrir el hueco `i`.',
    },
    {
      lineas: [
        { n: 26, texto: '        p->setClave(i, x);' },
        { n: 27, texto: '        p->setN(p->getN() + 1);' },
      ],
      tipo: 'sentencia',
      corta:
        'Pone `x` en el hueco y suma una clave. Puede quedar con `m`: el desborde se revisa abajo.',
    },
    {
      lineas: [{ n: 28, texto: '    } else {' }],
      tipo: 'sentencia',
      corta: 'Si `p` no es hoja, `x` tiene que bajar.',
    },
    {
      lineas: [
        { n: 29, texto: '        int s = 0;' },
        { n: 30, texto: '        NodoB* d = NULL;' },
      ],
      tipo: 'sentencia',
      corta: '`s` y `d` recibirán la clave que sube y el nodo nuevo, si el hijo se divide.',
    },
    {
      lineas: [
        {
          n: 31,
          texto:
            '        if (insertar(p->getHijo(i), x, s, d)) { // el hijo se dividio: s y d llegan aqui',
        },
      ],
      tipo: 'sentencia',
      corta:
        'Inserta en el hijo `i`. Si devuelve `true`, el hijo se dividió y su clave del medio llega en `s`.',
    },
    {
      lineas: [
        { n: 32, texto: '            for (int j = p->getN(); j > i; j--) {' },
        { n: 33, texto: '                p->setClave(j, p->getClave(j - 1));' },
        { n: 34, texto: '                p->setHijo(j + 1, p->getHijo(j));' },
        { n: 35, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta:
        'Corre una posición las claves y los hijos de la derecha para abrir lugar a `s` y a `d`.',
    },
    {
      lineas: [
        { n: 36, texto: '            p->setClave(i, s);' },
        { n: 37, texto: '            p->setHijo(i + 1, d);' },
        { n: 38, texto: '            p->setN(p->getN() + 1);' },
      ],
      tipo: 'sentencia',
      corta:
        '`s` queda como separador en la posición `i` y `d` como hijo `i + 1`: separa al hijo viejo (menores) del nuevo (mayores).',
    },
    {
      lineas: [
        { n: 39, texto: '        }' },
        { n: 40, texto: '    }' },
      ],
      tipo: 'cierre',
      corta: 'Cierra el `if` del hijo dividido y el `else` del nodo interno.',
    },
    {
      lineas: [
        { n: 42, texto: '    if (p->getN() < m)' },
        { n: 43, texto: '        return false; // no se desborda' },
      ],
      tipo: 'sentencia',
      corta: 'Si `p` tiene menos de `m` claves, cabe: no hay desborde y no sube nada.',
    },
    {
      lineas: [{ n: 47, texto: '    int medio = m / 2;' }],
      tipo: 'sentencia',
      corta:
        'Desborde: `p` tiene `m` claves. `medio` es la posición de la que sube: con m = 3, la 1; con m = 4, la 2.',
      mas: {
        porque:
          'La clave del medio deja la mitad de las claves a cada lado: los dos nodos que resultan tienen al menos el mínimo. Y separa bien: las de su izquierda son menores y las de su derecha, mayores.',
        como: 'Con m = 4 hay dos «del medio»; `m / 2` con división entera elige la de centro-derecha, la misma que el bloque vivo.',
      },
    },
    {
      lineas: [{ n: 48, texto: '    NodoB* der = new NodoB(m, p->esHoja());' }],
      tipo: 'sentencia',
      corta: 'Crea el nodo derecho, hoja si `p` es hoja.',
    },
    {
      lineas: [
        { n: 49, texto: '    for (int j = medio + 1; j < m; j++) {' },
        { n: 50, texto: '        der->setClave(der->getN(), p->getClave(j));' },
        { n: 51, texto: '        der->setN(der->getN() + 1);' },
        { n: 52, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Copia en `der` las claves de después del medio: las mayores.',
    },
    {
      lineas: [
        { n: 53, texto: '    if (!p->esHoja())' },
        { n: 54, texto: '        for (int j = medio + 1; j <= m; j++) {' },
        { n: 55, texto: '            der->setHijo(j - medio - 1, p->getHijo(j));' },
        { n: 56, texto: '            p->setHijo(j, NULL); // ese hijo ya no es de p' },
        { n: 57, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si `p` no es hoja, sus hijos de la derecha también se mudan a `der`, y `p` deja de apuntarlos.',
      mas: {
        memoria:
          'Poner `NULL` donde estaban importa: el destructor de `NodoB` libera los hijos que apunta, y así ningún hijo queda apuntado por dos nodos. Aquí es defensivo (el destructor solo mira los hijos hasta `n`), pero en `fusionar` sí es necesario.',
      },
    },
    {
      lineas: [{ n: 58, texto: '    subida = p->getClave(medio);' }],
      tipo: 'sentencia',
      corta: 'La clave del medio sale hacia el padre por `subida`.',
      mas: {
        porque:
          'En un árbol B cada clave está en un solo nodo. La del medio deja de estar en la hoja: sube al padre como separador. En un B+ pasa al revés con las hojas: la clave se copia y se queda abajo.',
      },
    },
    {
      lineas: [{ n: 59, texto: '    p->setN(medio);' }],
      tipo: 'sentencia',
      corta: '`p` se queda solo con las claves de antes del medio: las menores.',
    },
    {
      lineas: [
        { n: 60, texto: '    nuevoDer = der;' },
        { n: 61, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Entrega el nodo nuevo y avisa al padre con `true`.',
    },
    {
      lineas: [
        { n: 64, texto: 'bool ArbolB::buscar(NodoB* p, int x) const {' },
        { n: 73, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Busca `x` desde `p`: en cada nodo, mira sus claves y, si no está, baja por el hijo que corresponde.',
    },
    {
      lineas: [
        { n: 65, texto: '    int i = 0;' },
        { n: 66, texto: '    while (i < p->getN() && p->getClave(i) < x)' },
        { n: 67, texto: '        i++;' },
      ],
      tipo: 'sentencia',
      corta: 'Avanza hasta la primera clave que no es menor que `x`.',
    },
    {
      lineas: [
        { n: 68, texto: '    if (i < p->getN() && p->getClave(i) == x)' },
        { n: 69, texto: '        return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Si esa clave es `x`, la encontró, aunque `p` sea un nodo interno.',
    },
    {
      lineas: [
        { n: 70, texto: '    if (p->esHoja())' },
        { n: 71, texto: '        return false;' },
      ],
      tipo: 'sentencia',
      corta: 'En una hoja no hay más donde buscar: no está.',
    },
    {
      lineas: [{ n: 72, texto: '    return buscar(p->getHijo(i), x);' }],
      tipo: 'sentencia',
      corta: 'Baja por el hijo `i`: el que está entre la última clave menor y la primera mayor.',
    },
    {
      lineas: [
        { n: 75, texto: 'void ArbolB::eliminar(NodoB* p, int x) {' },
        { n: 101, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Elimina `x` del subárbol de `p`. Al volver de cada hijo, lo arregla si quedó con menos claves que el mínimo.',
    },
    {
      lineas: [
        { n: 76, texto: '    int i = 0;' },
        { n: 77, texto: '    while (i < p->getN() && p->getClave(i) < x)' },
        { n: 78, texto: '        i++;' },
      ],
      tipo: 'sentencia',
      corta: 'Busca el lugar de `x` en el nodo, como en buscar.',
    },
    {
      lineas: [{ n: 79, texto: '    if (i < p->getN() && p->getClave(i) == x) {' }],
      tipo: 'sentencia',
      corta: '`x` está en este nodo.',
    },
    {
      lineas: [
        { n: 80, texto: '        if (p->esHoja()) { // en una hoja se quita sin mas' },
        { n: 81, texto: '            for (int j = i; j < p->getN() - 1; j++)' },
        { n: 82, texto: '                p->setClave(j, p->getClave(j + 1));' },
        { n: 83, texto: '            p->setN(p->getN() - 1);' },
        { n: 84, texto: '            return;' },
      ],
      tipo: 'sentencia',
      corta:
        'En una hoja se quita sin más: corre las claves de la derecha una posición y resta una.',
    },
    {
      lineas: [{ n: 85, texto: '        }' }],
      tipo: 'cierre',
      corta: 'Cierra el caso hoja.',
    },
    {
      lineas: [
        { n: 88, texto: '        NodoB* suc = p->getHijo(i + 1);' },
        { n: 89, texto: '        while (!suc->esHoja())' },
        { n: 90, texto: '            suc = suc->getHijo(0);' },
      ],
      tipo: 'sentencia',
      corta:
        'En un nodo interno, busca el sucesor: un paso al hijo derecho de `x` y, desde ahí, siempre al primer hijo hasta una hoja.',
      mas: {
        porque:
          'Si se quita una clave de un nodo interno, quedan dos hijos sin una clave entre ellos que los separe. El sucesor, la menor clave del subárbol derecho, separa igual de bien, y vive en una hoja, donde quitarla es fácil.',
      },
    },
    {
      lineas: [
        { n: 91, texto: '        int vs = suc->getClave(0);' },
        { n: 92, texto: '        p->setClave(i, vs);' },
      ],
      tipo: 'sentencia',
      corta: 'Copia el sucesor en el lugar de `x`.',
    },
    {
      lineas: [{ n: 93, texto: '        eliminar(p->getHijo(i + 1), vs);' }],
      tipo: 'sentencia',
      corta: 'Borra el sucesor original, en la hoja, bajando por el hijo derecho.',
    },
    {
      lineas: [{ n: 94, texto: '        arreglar(p, i + 1);' }],
      tipo: 'sentencia',
      corta: 'Revisa si a ese hijo le faltan claves.',
    },
    {
      lineas: [{ n: 95, texto: '        return;' }],
      tipo: 'sentencia',
      corta: 'Listo: `x` ya no está.',
    },
    {
      lineas: [{ n: 96, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el caso «está en este nodo».',
    },
    {
      lineas: [
        { n: 97, texto: '    if (p->esHoja())' },
        { n: 98, texto: '        return; // no esta' },
      ],
      tipo: 'sentencia',
      corta: 'No está aquí y es hoja: `x` no está en el árbol.',
    },
    {
      lineas: [{ n: 99, texto: '    eliminar(p->getHijo(i), x);' }],
      tipo: 'sentencia',
      corta: 'Baja por el hijo `i` a seguir buscando.',
    },
    {
      lineas: [{ n: 100, texto: '    arreglar(p, i);' }],
      tipo: 'sentencia',
      corta: 'Al volver, ese hijo pudo quedar corto: lo arregla.',
      mas: {
        como: 'Se revisa de abajo hacia arriba: si el arreglo de un hijo deja corto a `p`, lo arregla el padre de `p` cuando vuelva su llamada.',
      },
    },
    {
      lineas: [
        { n: 103, texto: 'void ArbolB::arreglar(NodoB* p, int i) {' },
        { n: 117, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Si el hijo `i` de `p` quedó con menos claves que el mínimo (subdesborde), pide prestado o fusiona.',
    },
    {
      lineas: [{ n: 104, texto: '    int minimo = (m + 1) / 2 - 1; // ceil(m/2) - 1' }],
      tipo: 'sentencia',
      corta:
        'El mínimo de claves de un nodo que no es la raíz: ⌈m/2⌉ − 1. Con m = 3 y con m = 4, es 1.',
      mas: {
        como: '`(m + 1) / 2` con división entera es ⌈m/2⌉, el techo de m / 2.',
      },
    },
    {
      lineas: [
        { n: 105, texto: '    if (p->getHijo(i)->getN() >= minimo)' },
        { n: 106, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Si el hijo tiene el mínimo o más, no hay nada que arreglar.',
    },
    {
      lineas: [
        { n: 109, texto: '    if (i > 0 && p->getHijo(i - 1)->getN() > minimo)' },
        { n: 110, texto: '        prestarIzq(p, i);' },
      ],
      tipo: 'sentencia',
      corta:
        'Primero el hermano izquierdo: si tiene claves de sobra (más que el mínimo), presta una.',
      mas: {
        porque:
          'El préstamo no cambia la forma del árbol: un nodo pierde una clave que le sobra y otro gana la que le falta. Por eso se intenta antes que la fusión.',
      },
    },
    {
      lineas: [
        { n: 111, texto: '    else if (i < p->getN() && p->getHijo(i + 1)->getN() > minimo)' },
        { n: 112, texto: '        prestarDer(p, i);' },
      ],
      tipo: 'sentencia',
      corta: 'Si no, el derecho, si existe y tiene de sobra.',
    },
    {
      lineas: [
        { n: 113, texto: '    else if (i > 0)' },
        { n: 114, texto: '        fusionar(p, i - 1); // con el hermano izquierdo' },
      ],
      tipo: 'sentencia',
      corta: 'Ninguno puede prestar: se fusiona con el hermano izquierdo, si lo hay.',
    },
    {
      lineas: [
        { n: 115, texto: '    else' },
        { n: 116, texto: '        fusionar(p, i); // con el hermano derecho' },
      ],
      tipo: 'sentencia',
      corta: 'Si es el primer hijo, con el hermano derecho.',
    },
    {
      lineas: [
        { n: 119, texto: 'void ArbolB::prestarIzq(NodoB* p, int i) {' },
        { n: 134, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Préstamo del hermano izquierdo: la clave gira por el padre. El separador baja al hijo y la mayor del hermano sube a su lugar.',
      mas: {
        porque:
          'Pasar la clave directo del hermano al hijo rompería el orden: el separador del padre quedaría mayor que una clave de su derecha. Al girar, el separador baja (es mayor que todo el hermano y menor que todo el hijo) y la mayor del hermano lo reemplaza.',
      },
    },
    {
      lineas: [
        { n: 120, texto: '    NodoB* hijo = p->getHijo(i);' },
        { n: 121, texto: '    NodoB* izq = p->getHijo(i - 1);' },
      ],
      tipo: 'sentencia',
      corta: '`hijo` es el que quedó corto e `izq`, su hermano de la izquierda.',
    },
    {
      lineas: [
        {
          n: 122,
          texto: '    for (int j = hijo->getN(); j > 0; j--) // hace lugar al inicio del hijo',
        },
        { n: 123, texto: '        hijo->setClave(j, hijo->getClave(j - 1));' },
      ],
      tipo: 'sentencia',
      corta: 'Abre lugar al inicio del hijo corriendo sus claves una posición.',
    },
    {
      lineas: [
        { n: 124, texto: '    hijo->setClave(0, p->getClave(i - 1)); // el separador baja' },
      ],
      tipo: 'sentencia',
      corta: 'El separador del padre baja a la primera posición del hijo.',
    },
    {
      lineas: [
        { n: 125, texto: '    if (!hijo->esHoja()) {' },
        { n: 126, texto: '        for (int j = hijo->getN() + 1; j > 0; j--)' },
        { n: 127, texto: '            hijo->setHijo(j, hijo->getHijo(j - 1));' },
        {
          n: 128,
          texto:
            '        hijo->setHijo(0, izq->getHijo(izq->getN())); // y se lleva el ultimo hijo del hermano',
        },
        { n: 129, texto: '        izq->setHijo(izq->getN(), NULL);' },
        { n: 130, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si no son hojas, el último hijo del hermano pasa a ser el primero de `hijo`: cuelga junto a la clave que bajó.',
    },
    {
      lineas: [{ n: 131, texto: '    hijo->setN(hijo->getN() + 1);' }],
      tipo: 'sentencia',
      corta: 'El hijo tiene una clave más.',
    },
    {
      lineas: [
        {
          n: 132,
          texto:
            '    p->setClave(i - 1, izq->getClave(izq->getN() - 1)); // la mayor del hermano sube',
        },
      ],
      tipo: 'sentencia',
      corta: 'La mayor clave del hermano sube al lugar del separador.',
    },
    {
      lineas: [{ n: 133, texto: '    izq->setN(izq->getN() - 1);' }],
      tipo: 'sentencia',
      corta: 'El hermano pierde esa clave.',
    },
    {
      lineas: [
        { n: 136, texto: 'void ArbolB::prestarDer(NodoB* p, int i) {' },
        { n: 152, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Préstamo del hermano derecho: el espejo del anterior. El separador baja al final del hijo y la menor del hermano sube.',
    },
    {
      lineas: [
        { n: 137, texto: '    NodoB* hijo = p->getHijo(i);' },
        { n: 138, texto: '    NodoB* der = p->getHijo(i + 1);' },
      ],
      tipo: 'sentencia',
      corta: '`hijo` es el corto y `der`, su hermano de la derecha.',
    },
    {
      lineas: [
        {
          n: 139,
          texto: '    hijo->setClave(hijo->getN(), p->getClave(i)); // el separador baja al final',
        },
      ],
      tipo: 'sentencia',
      corta: 'El separador baja al final del hijo.',
    },
    {
      lineas: [
        { n: 140, texto: '    if (!hijo->esHoja())' },
        {
          n: 141,
          texto:
            '        hijo->setHijo(hijo->getN() + 1, der->getHijo(0)); // con el primer hijo del hermano',
        },
      ],
      tipo: 'sentencia',
      corta: 'Si no son hojas, el primer hijo del hermano pasa a ser el último de `hijo`.',
    },
    {
      lineas: [{ n: 142, texto: '    hijo->setN(hijo->getN() + 1);' }],
      tipo: 'sentencia',
      corta: 'El hijo tiene una clave más.',
    },
    {
      lineas: [
        { n: 143, texto: '    p->setClave(i, der->getClave(0)); // la menor del hermano sube' },
      ],
      tipo: 'sentencia',
      corta: 'La menor clave del hermano sube al lugar del separador.',
    },
    {
      lineas: [
        { n: 144, texto: '    for (int j = 0; j < der->getN() - 1; j++)' },
        { n: 145, texto: '        der->setClave(j, der->getClave(j + 1));' },
      ],
      tipo: 'sentencia',
      corta: 'El hermano corre sus claves una posición a la izquierda.',
    },
    {
      lineas: [
        { n: 146, texto: '    if (!der->esHoja()) {' },
        { n: 147, texto: '        for (int j = 0; j < der->getN(); j++)' },
        { n: 148, texto: '            der->setHijo(j, der->getHijo(j + 1));' },
        { n: 149, texto: '        der->setHijo(der->getN(), NULL);' },
        { n: 150, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Y también sus hijos, si los tiene; el último lugar queda en `NULL`.',
    },
    {
      lineas: [{ n: 151, texto: '    der->setN(der->getN() - 1);' }],
      tipo: 'sentencia',
      corta: 'El hermano pierde una clave.',
    },
    {
      lineas: [
        { n: 154, texto: 'void ArbolB::fusionar(NodoB* p, int i) {' },
        { n: 174, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Fusiona el hijo `i` con el `i + 1`: el separador del padre baja entre los dos y todo queda en `izq`.',
      mas: {
        porque:
          'Si ningún hermano puede prestar, los dos tienen el mínimo o menos. Juntos, más el separador, no pasan del máximo, así que caben en un nodo. El separador tiene que bajar: el padre pierde un hijo y ya no hay nada que separar.',
      },
    },
    {
      lineas: [
        { n: 155, texto: '    NodoB* izq = p->getHijo(i);' },
        { n: 156, texto: '    NodoB* der = p->getHijo(i + 1);' },
        { n: 157, texto: '    int base = izq->getN();' },
      ],
      tipo: 'sentencia',
      corta:
        '`izq` recibe todo; `der` desaparece. `base` es dónde empiezan las claves nuevas en `izq`.',
    },
    {
      lineas: [
        {
          n: 158,
          texto: '    izq->setClave(base, p->getClave(i)); // el separador baja entre los dos',
        },
      ],
      tipo: 'sentencia',
      corta: 'El separador baja al final de `izq`.',
    },
    {
      lineas: [
        { n: 159, texto: '    for (int j = 0; j < der->getN(); j++) {' },
        { n: 160, texto: '        izq->setClave(base + 1 + j, der->getClave(j));' },
        { n: 161, texto: '        izq->setHijo(base + 1 + j, der->getHijo(j));' },
        { n: 162, texto: '        der->setHijo(j, NULL);' },
        { n: 163, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Las claves y los hijos de `der` se copian detrás, y `der` deja de apuntar a sus hijos.',
    },
    {
      lineas: [
        { n: 164, texto: '    izq->setHijo(base + 1 + der->getN(), der->getHijo(der->getN()));' },
        { n: 165, texto: '    der->setHijo(der->getN(), NULL); // sus hijos ya son de izq' },
      ],
      tipo: 'sentencia',
      corta: 'El último hijo de `der` también se muda.',
    },
    {
      lineas: [{ n: 166, texto: '    izq->setN(base + 1 + der->getN());' }],
      tipo: 'sentencia',
      corta: '`izq` queda con sus claves, el separador y las de `der`.',
    },
    {
      lineas: [
        {
          n: 167,
          texto:
            '    for (int j = i; j < p->getN() - 1; j++) { // el padre pierde la clave y el hijo',
        },
        { n: 168, texto: '        p->setClave(j, p->getClave(j + 1));' },
        { n: 169, texto: '        p->setHijo(j + 1, p->getHijo(j + 2));' },
        { n: 170, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'El padre pierde el separador y el hijo `der`: corre a la izquierda lo que había después.',
    },
    {
      lineas: [
        { n: 171, texto: '    p->setHijo(p->getN(), NULL);' },
        { n: 172, texto: '    p->setN(p->getN() - 1);' },
      ],
      tipo: 'sentencia',
      corta:
        'El padre tiene una clave menos. Si queda corto, lo arregla su propio padre al volver.',
    },
    {
      lineas: [{ n: 173, texto: '    delete der;' }],
      tipo: 'sentencia',
      corta:
        'Libera `der`: sus hijos ya son de `izq` y están en `NULL` ahí, así que no se liberan con él.',
    },
    {
      lineas: [
        { n: 176, texto: 'void ArbolB::mostrar(NodoB* p, int nivel) const {' },
        { n: 189, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Dibuja el árbol de lado, en preorden: cada nodo entre corchetes y sus hijos debajo, con 4 espacios más.',
    },
    {
      lineas: [
        { n: 177, texto: '    for (int i = 0; i < nivel; i++)' },
        { n: 178, texto: '        cout << " ";' },
      ],
      tipo: 'sentencia',
      corta: '4 espacios por nivel.',
    },
    {
      lineas: [
        { n: 179, texto: '    cout << "[";' },
        { n: 180, texto: '    for (int i = 0; i < p->getN(); i++) {' },
        { n: 181, texto: '        if (i > 0)' },
        { n: 182, texto: '            cout << " ";' },
        { n: 183, texto: '        cout << p->getClave(i);' },
        { n: 184, texto: '    }' },
        { n: 185, texto: '    cout << "]" << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe las claves del nodo separadas por un espacio, entre corchetes.',
    },
    {
      lineas: [
        { n: 186, texto: '    if (!p->esHoja())' },
        { n: 187, texto: '        for (int i = 0; i <= p->getN(); i++)' },
        { n: 188, texto: '            mostrar(p->getHijo(i), nivel + 1);' },
      ],
      tipo: 'sentencia',
      corta: 'Si no es hoja, dibuja sus `n + 1` hijos, de izquierda a derecha.',
    },
    {
      lineas: [
        { n: 191, texto: 'void ArbolB::insertar(int x) {' },
        { n: 202, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Inserta desde la raíz. Si la raíz se dividió, crea una raíz nueva con la clave que subió: el árbol crece por arriba.',
      mas: {
        porque:
          'Un árbol B crece por la raíz y no por las hojas: así todas las hojas siguen al mismo nivel. Por eso su altura es O(log n) sin rotar nada.',
      },
    },
    {
      lineas: [
        { n: 192, texto: '    int s = 0;' },
        { n: 193, texto: '    NodoB* d = NULL;' },
      ],
      tipo: 'sentencia',
      corta: '`s` y `d` recibirán la clave que sube y el nodo nuevo.',
    },
    {
      lineas: [
        {
          n: 194,
          texto: '    if (insertar(raiz, x, s, d)) { // la raiz se dividio: el arbol crece',
        },
      ],
      tipo: 'sentencia',
      corta: 'Si la raíz se dividió…',
    },
    {
      lineas: [
        { n: 195, texto: '        NodoB* nueva = new NodoB(m, false);' },
        { n: 196, texto: '        nueva->setClave(0, s);' },
        { n: 197, texto: '        nueva->setHijo(0, raiz);' },
        { n: 198, texto: '        nueva->setHijo(1, d);' },
        { n: 199, texto: '        nueva->setN(1);' },
      ],
      tipo: 'sentencia',
      corta:
        '…la raíz nueva tiene una clave, `s`, con la raíz vieja a la izquierda y `d` a la derecha.',
    },
    {
      lineas: [{ n: 200, texto: '        raiz = nueva;' }],
      tipo: 'sentencia',
      corta: 'La raíz nueva pasa a ser la del árbol.',
    },
    {
      lineas: [{ n: 201, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el caso de la raíz dividida.',
    },
    {
      lineas: [
        { n: 204, texto: 'bool ArbolB::buscar(int x) const {' },
        { n: 205, texto: '    return buscar(raiz, x);' },
        { n: 206, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Busca desde la raíz.',
    },
    {
      lineas: [
        { n: 208, texto: 'void ArbolB::eliminar(int x) {' },
        { n: 216, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Elimina desde la raíz. Si la raíz quedó sin claves y tiene un hijo, ese hijo es la raíz nueva: el árbol baja un nivel.',
    },
    {
      lineas: [{ n: 209, texto: '    eliminar(raiz, x);' }],
      tipo: 'sentencia',
      corta: 'Elimina desde la raíz.',
    },
    {
      lineas: [
        {
          n: 210,
          texto:
            '    if (raiz->getN() == 0 && !raiz->esHoja()) { // la raiz quedo vacia: el arbol baja',
        },
        { n: 211, texto: '        NodoB* vieja = raiz;' },
        { n: 212, texto: '        raiz = vieja->getHijo(0);' },
        { n: 213, texto: '        vieja->setHijo(0, NULL);' },
        { n: 214, texto: '        delete vieja;' },
        { n: 215, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'La raíz quedó vacía por una fusión: su único hijo pasa a ser la raíz y la vieja se libera, sin sus hijos.',
      mas: {
        porque:
          'La raíz es el único nodo que puede tener menos del mínimo. Si se queda en 0 claves, solo le cuelga un hijo y no separa nada: se quita y todas las hojas suben un nivel juntas.',
      },
    },
    {
      lineas: [
        { n: 218, texto: 'void ArbolB::mostrar() const {' },
        { n: 219, texto: '    mostrar(raiz, 0);' },
        { n: 220, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Dibuja todo el árbol desde la raíz.',
    },
  ],
};
