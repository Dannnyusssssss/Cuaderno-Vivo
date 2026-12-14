// Estudio de ABB.cpp (ejercicio abb, Unidad 2.4): el árbol binario de búsqueda,
// con insertar, buscar, eliminar en tres casos, los cuatro recorridos y las
// cuentas recursivas. La teoría de 2.4.1, 2.4.2 y 2.4.3 enlaza las líneas de
// cada receta. Cada línea guarda su texto: si el archivo cambia, el build se
// detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_ABB_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-4-arboles/abb',
  archivo: 'ABB.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "ABB.h"' }],
      tipo: 'directiva',
      corta: 'Trae la declaración de la clase `ABB`, que a su vez incluye la de `NodoArbol`.',
    },
    {
      lineas: [
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta:
        '`<cstddef>` define `NULL`; `<iostream>` trae `cout`, que usan los recorridos y `mostrar`.',
    },
    {
      lineas: [{ n: 5, texto: 'using namespace std;' }],
      tipo: 'declaracion',
      corta: 'Permite escribir `cout` y `endl` sin el prefijo `std::`.',
    },
    {
      lineas: [
        { n: 7, texto: 'ABB::ABB() {' },
        { n: 8, texto: '    raiz = NULL;' },
        { n: 9, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'Crea el árbol vacío: la raíz apunta a `NULL`, todavía no hay ningún nodo.',
      mas: {
        memoria:
          'El objeto `ABB` solo guarda un puntero, `raiz`. Los nodos se crean con `new` en el heap a medida que se insertan, y desde la raíz se llega a todos.',
      },
    },
    {
      lineas: [
        { n: 11, texto: 'ABB::~ABB() {' },
        { n: 12, texto: '    liberar(raiz);' },
        { n: 13, texto: '}' },
      ],
      tipo: 'destructor',
      corta:
        'Al destruir el árbol, libera todos sus nodos con `liberar`, que los recorre en postorden.',
    },
    {
      lineas: [
        { n: 15, texto: 'NodoArbol* ABB::insertar(NodoArbol* r, int x) {' },
        { n: 23, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Inserta `x` en el subárbol que empieza en `r` y devuelve la raíz de ese subárbol, que puede ser un nodo nuevo.',
      mas: {
        porque:
          'Devolver la raíz es lo que permite enganchar el nodo nuevo: quien llama hace `r->setIzq(insertar(…))` y así el padre queda apuntando al hijo creado. Sin el valor devuelto, el nodo se crearía y nadie lo apuntaría.',
        como: 'Es la misma idea de la búsqueda: bajar por la izquierda o por la derecha. La diferencia es que, al llegar a `NULL`, en vez de decir «no está», crea el nodo ahí.',
      },
    },
    {
      lineas: [
        { n: 16, texto: '    if (r == NULL)' },
        { n: 17, texto: '        return new NodoArbol(x); // un hueco: aqui va el nodo nuevo' },
      ],
      tipo: 'sentencia',
      corta:
        'Caso base: llegó a un hueco (`NULL`). Ese es el lugar de `x`: crea el nodo y lo devuelve para que su padre lo enganche.',
      mas: {
        porque:
          'Todo nodo nuevo entra como hoja. Nunca hace falta mover a otro nodo: el camino de comparaciones lleva justo al único hueco donde `x` respeta la regla con todos sus antecesores.',
      },
    },
    {
      lineas: [
        { n: 18, texto: '    if (x < r->getDato())' },
        { n: 19, texto: '        r->setIzq(insertar(r->getIzq(), x));' },
      ],
      tipo: 'sentencia',
      corta:
        'Si `x` es menor que el dato del nodo, va en el subárbol izquierdo: inserta ahí y guarda en `izq` lo que devuelve.',
    },
    {
      lineas: [
        { n: 20, texto: '    else if (x > r->getDato())' },
        { n: 21, texto: '        r->setDer(insertar(r->getDer(), x));' },
      ],
      tipo: 'sentencia',
      corta: 'Si es mayor, lo mismo por la derecha.',
    },
    {
      lineas: [{ n: 22, texto: '    return r; // si x ya estaba, no se repite' }],
      tipo: 'sentencia',
      corta:
        'Devuelve `r` sin cambios: el subárbol sigue empezando en el mismo nodo. Si `x` era igual, no entró en ninguna rama y no se repite.',
    },
    {
      lineas: [
        { n: 25, texto: 'bool ABB::buscar(NodoArbol* r, int x) const {' },
        { n: 33, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Busca `x` en el subárbol de `r`: devuelve `true` si está y `false` si no.',
      mas: {
        porque:
          'La regla del ABB dice dónde puede estar `x`: si es menor que el nodo, solo a la izquierda; si es mayor, solo a la derecha. Cada comparación descarta un subárbol entero, como la binaria de la 2.3 descarta media lista.',
      },
    },
    {
      lineas: [
        { n: 26, texto: '    if (r == NULL)' },
        { n: 27, texto: '        return false;' },
      ],
      tipo: 'sentencia',
      corta:
        'Caso base: llegó a `NULL` sin encontrarlo. Si estuviera, tendría que estar aquí: no está.',
    },
    {
      lineas: [
        { n: 28, texto: '    if (x == r->getDato())' },
        { n: 29, texto: '        return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Caso base: el dato del nodo es `x`. Lo encontró.',
    },
    {
      lineas: [
        { n: 30, texto: '    if (x < r->getDato())' },
        { n: 31, texto: '        return buscar(r->getIzq(), x);' },
      ],
      tipo: 'sentencia',
      corta: 'Si `x` es menor, sigue solo por la izquierda y devuelve lo que diga esa llamada.',
    },
    {
      lineas: [{ n: 32, texto: '    return buscar(r->getDer(), x);' }],
      tipo: 'sentencia',
      corta: 'Si no, es mayor: sigue por la derecha.',
      mas: {
        error:
          'Sin `return` delante de la llamada recursiva, lo que encuentra la llamada se pierde y el método llega al final sin devolver nada: comportamiento indefinido.',
      },
    },
    {
      lineas: [
        { n: 35, texto: 'NodoArbol* ABB::minimo(NodoArbol* r) const {' },
        { n: 39, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Devuelve el nodo con el menor dato del subárbol de `r`. Se usa para el caso 3 de eliminar.',
    },
    {
      lineas: [
        { n: 36, texto: '    while (r->getIzq() != NULL)' },
        { n: 37, texto: '        r = r->getIzq();' },
      ],
      tipo: 'sentencia',
      corta: 'Baja siempre por la izquierda mientras pueda: los menores están a la izquierda.',
      mas: {
        porque:
          'Por la regla del ABB, todo lo que está a la izquierda de un nodo es menor que él. El que ya no tiene hijo izquierdo no tiene a nadie menor en su subárbol: es el mínimo.',
      },
    },
    {
      lineas: [{ n: 38, texto: '    return r;' }],
      tipo: 'sentencia',
      corta: 'Devuelve el último nodo: el que no tiene hijo izquierdo.',
    },
    {
      lineas: [
        { n: 41, texto: 'NodoArbol* ABB::eliminar(NodoArbol* r, int x) {' },
        { n: 68, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Elimina `x` del subárbol de `r` y devuelve su raíz, que cambia si el nodo eliminado era justo `r`.',
      mas: {
        porque:
          'Como en insertar, devolver la raíz del subárbol deja que el padre se enganche solo: `r->setIzq(eliminar(…))` recibe el nodo que ahora ocupa ese lugar (el mismo, un hijo que sube, o `NULL`).',
      },
    },
    {
      lineas: [
        { n: 42, texto: '    if (r == NULL)' },
        { n: 43, texto: '        return NULL;' },
      ],
      tipo: 'sentencia',
      corta: 'Llegó a `NULL`: `x` no está. No hay nada que quitar y el subárbol sigue vacío.',
    },
    {
      lineas: [
        { n: 44, texto: '    if (x < r->getDato()) {' },
        { n: 45, texto: '        r->setIzq(eliminar(r->getIzq(), x));' },
      ],
      tipo: 'sentencia',
      corta: 'Si `x` es menor, está a la izquierda: elimina ahí y engancha lo que devuelve.',
    },
    {
      lineas: [
        { n: 46, texto: '    } else if (x > r->getDato()) {' },
        { n: 47, texto: '        r->setDer(eliminar(r->getDer(), x));' },
      ],
      tipo: 'sentencia',
      corta: 'Si es mayor, lo mismo por la derecha.',
    },
    {
      lineas: [{ n: 48, texto: '    } else {' }],
      tipo: 'sentencia',
      corta: 'Si no es menor ni mayor, es igual: `r` es el nodo que hay que quitar.',
    },
    {
      lineas: [
        { n: 51, texto: '        if (r->getIzq() == NULL) {' },
        { n: 52, texto: '            NodoArbol* hijo = r->getDer();' },
        { n: 53, texto: '            delete r;' },
        { n: 54, texto: '            return hijo;' },
        { n: 55, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Casos 1 y 2: no tiene hijo izquierdo. Guarda el derecho (o `NULL`, si es hoja), libera el nodo y devuelve ese hijo.',
      mas: {
        porque:
          'El hijo que queda ya estaba del mismo lado que `r` respecto de todos los antecesores, así que puede subir a su lugar sin romper la regla. Si es hoja, el hijo es `NULL` y el padre queda apuntando a `NULL`.',
        memoria:
          'Primero se guarda el hijo en `hijo` y después se hace `delete r`: tras liberar el nodo ya no se puede leer `r->getDer()`.',
      },
    },
    {
      lineas: [
        { n: 56, texto: '        if (r->getDer() == NULL) {' },
        { n: 57, texto: '            NodoArbol* hijo = r->getIzq();' },
        { n: 58, texto: '            delete r;' },
        { n: 59, texto: '            return hijo;' },
        { n: 60, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Caso 2 al revés: no tiene hijo derecho. Sube el izquierdo, con todo su subárbol.',
    },
    {
      lineas: [{ n: 63, texto: '        NodoArbol* suc = minimo(r->getDer());' }],
      tipo: 'sentencia',
      corta: 'Caso 3, dos hijos: busca el sucesor inorden, el menor del subárbol derecho.',
      mas: {
        porque:
          'El sucesor es mayor que todo el subárbol izquierdo (está a la derecha de `r`) y menor que todo lo demás del derecho (es su mínimo). Por eso puede ocupar el lugar de `r` sin romper la regla con nadie.',
      },
    },
    {
      lineas: [{ n: 64, texto: '        r->setDato(suc->getDato());' }],
      tipo: 'sentencia',
      corta:
        'Copia el dato del sucesor en `r`. El nodo `r` se queda donde estaba: solo cambia su dato.',
      mas: {
        como: 'No se mueven punteros: el árbol conserva su forma y `r` sigue teniendo sus dos hijos. Ahora hay dos nodos con ese dato, `r` y el sucesor original.',
      },
    },
    {
      lineas: [{ n: 65, texto: '        r->setDer(eliminar(r->getDer(), suc->getDato()));' }],
      tipo: 'sentencia',
      corta: 'Elimina del subárbol derecho el nodo original del sucesor, que quedó repetido.',
      mas: {
        como: 'Esa eliminación siempre es fácil: el mínimo no tiene hijo izquierdo, así que cae en el caso 1 o en el 2.',
      },
    },
    {
      lineas: [
        { n: 66, texto: '    }' },
        { n: 67, texto: '    return r;' },
      ],
      tipo: 'sentencia',
      corta:
        'Cierra el caso 3 y devuelve `r`: en las bajadas y en el caso 3 el subárbol sigue empezando en el mismo nodo.',
    },
    {
      lineas: [
        { n: 70, texto: 'void ABB::preorden(NodoArbol* r) const {' },
        { n: 76, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Preorden: escribe la raíz, después todo el subárbol izquierdo y después todo el derecho.',
    },
    {
      lineas: [
        { n: 71, texto: '    if (r == NULL)' },
        { n: 72, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Caso base de todos los recorridos: un subárbol vacío no escribe nada.',
    },
    {
      lineas: [{ n: 73, texto: '    cout << r->getDato() << " ";' }],
      tipo: 'sentencia',
      corta: 'Escribe el dato del nodo antes de visitar a sus hijos: por eso se llama «pre».',
    },
    {
      lineas: [
        { n: 74, texto: '    preorden(r->getIzq());' },
        { n: 75, texto: '    preorden(r->getDer());' },
      ],
      tipo: 'sentencia',
      corta: 'Recorre el subárbol izquierdo completo y luego el derecho, cada uno en preorden.',
    },
    {
      lineas: [
        { n: 78, texto: 'void ABB::inorden(NodoArbol* r) const {' },
        { n: 84, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Inorden: subárbol izquierdo, raíz, subárbol derecho. En un ABB escribe los datos de menor a mayor.',
      mas: {
        porque:
          'En cada nodo, todo lo de la izquierda es menor y todo lo de la derecha es mayor. Escribir primero la izquierda, luego el nodo y luego la derecha deja cada dato entre sus menores y sus mayores: la lista sale ordenada.',
      },
    },
    {
      lineas: [
        { n: 79, texto: '    if (r == NULL)' },
        { n: 80, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Caso base: un subárbol vacío no escribe nada.',
    },
    {
      lineas: [
        { n: 81, texto: '    inorden(r->getIzq());' },
        { n: 82, texto: '    cout << r->getDato() << " ";' },
        { n: 83, texto: '    inorden(r->getDer());' },
      ],
      tipo: 'sentencia',
      corta: 'El nodo se escribe entre sus dos subárboles: «in» significa «en medio».',
    },
    {
      lineas: [
        { n: 86, texto: 'void ABB::postorden(NodoArbol* r) const {' },
        { n: 92, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Postorden: subárbol izquierdo, subárbol derecho y, al final, la raíz.',
    },
    {
      lineas: [
        { n: 87, texto: '    if (r == NULL)' },
        { n: 88, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Caso base: un subárbol vacío no escribe nada.',
    },
    {
      lineas: [
        { n: 89, texto: '    postorden(r->getIzq());' },
        { n: 90, texto: '    postorden(r->getDer());' },
        { n: 91, texto: '    cout << r->getDato() << " ";' },
      ],
      tipo: 'sentencia',
      corta: 'El nodo se escribe después de sus dos hijos: «post» significa «después».',
      mas: {
        porque:
          'Es el orden que necesita `liberar`: un nodo se puede borrar solo cuando ya se procesaron sus hijos, porque después de `delete` no se podrían leer sus punteros.',
      },
    },
    {
      lineas: [
        { n: 94, texto: 'void ABB::imprimirNivel(NodoArbol* r, int nivel) const {' },
        { n: 101, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Escribe solo los nodos de un nivel: baja restando 1 a `nivel` y escribe cuando llega a 1.',
    },
    {
      lineas: [
        { n: 95, texto: '    if (r == NULL)' },
        { n: 96, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Si el subárbol está vacío, en ese nivel no hay nada que escribir.',
    },
    {
      lineas: [
        { n: 97, texto: '    if (nivel == 1)' },
        { n: 98, texto: '        cout << r->getDato() << " ";' },
      ],
      tipo: 'sentencia',
      corta: 'Si `nivel` es 1, este nodo es del nivel pedido: lo escribe.',
    },
    {
      lineas: [
        { n: 99, texto: '    imprimirNivel(r->getIzq(), nivel - 1);' },
        { n: 100, texto: '    imprimirNivel(r->getDer(), nivel - 1);' },
      ],
      tipo: 'sentencia',
      corta:
        'Baja a los dos hijos con un nivel menos. Por debajo del nivel pedido, `nivel` es 0 o negativo y no escribe nada.',
      mas: {
        como: 'Los hijos de un nodo del nivel 1 están, para el árbol entero, un nivel más abajo. Por eso cada llamada resta 1: cuando la cuenta llega a 1, se está justo en el nivel buscado.',
      },
    },
    {
      lineas: [
        { n: 103, texto: 'int ABB::altura(NodoArbol* r) const {' },
        { n: 109, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Altura: cuántos niveles tiene el subárbol más largo desde `r`. Un árbol vacío mide 0 y una hoja, 1.',
    },
    {
      lineas: [
        { n: 104, texto: '    if (r == NULL)' },
        { n: 105, texto: '        return 0;' },
      ],
      tipo: 'sentencia',
      corta: 'Caso base: el árbol vacío no tiene niveles.',
    },
    {
      lineas: [
        { n: 106, texto: '    int a = altura(r->getIzq());' },
        { n: 107, texto: '    int b = altura(r->getDer());' },
      ],
      tipo: 'sentencia',
      corta: 'Pide la altura de cada subárbol: cada hijo es la raíz de un árbol más chico.',
    },
    {
      lineas: [{ n: 108, texto: '    return 1 + (a > b ? a : b);' }],
      tipo: 'sentencia',
      corta: 'Se queda con la mayor de las dos y suma 1 por el nivel del propio nodo.',
      mas: {
        como: 'El operador `?:` elige entre dos valores: `a > b ? a : b` vale `a` si `a > b` y `b` si no. Es el máximo de los dos.',
      },
    },
    {
      lineas: [
        { n: 111, texto: 'int ABB::contar(NodoArbol* r) const {' },
        { n: 115, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Cuenta los nodos del subárbol de `r`.',
    },
    {
      lineas: [
        { n: 112, texto: '    if (r == NULL)' },
        { n: 113, texto: '        return 0;' },
      ],
      tipo: 'sentencia',
      corta: 'Un árbol vacío tiene 0 nodos.',
    },
    {
      lineas: [{ n: 114, texto: '    return 1 + contar(r->getIzq()) + contar(r->getDer());' }],
      tipo: 'sentencia',
      corta: 'Este nodo cuenta 1, más los que tenga cada subárbol.',
    },
    {
      lineas: [
        { n: 117, texto: 'int ABB::hojas(NodoArbol* r) const {' },
        { n: 123, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Cuenta las hojas: los nodos sin ningún hijo.',
    },
    {
      lineas: [
        { n: 118, texto: '    if (r == NULL)' },
        { n: 119, texto: '        return 0;' },
      ],
      tipo: 'sentencia',
      corta: 'Un árbol vacío no tiene hojas.',
    },
    {
      lineas: [
        { n: 120, texto: '    if (r->getIzq() == NULL && r->getDer() == NULL)' },
        { n: 121, texto: '        return 1;' },
      ],
      tipo: 'sentencia',
      corta: 'Si los dos hijos son `NULL`, este nodo es una hoja: cuenta 1 y no sigue bajando.',
    },
    {
      lineas: [{ n: 122, texto: '    return hojas(r->getIzq()) + hojas(r->getDer());' }],
      tipo: 'sentencia',
      corta: 'Si tiene algún hijo, no es hoja: suma las hojas de sus dos subárboles.',
    },
    {
      lineas: [
        { n: 125, texto: 'void ABB::mostrar(NodoArbol* r, int nivel) const {' },
        { n: 133, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Dibuja el árbol acostado, con la raíz a la izquierda: cada nivel lleva 4 espacios más de sangría.',
    },
    {
      lineas: [
        { n: 126, texto: '    if (r == NULL)' },
        { n: 127, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Un subárbol vacío no dibuja nada.',
    },
    {
      lineas: [
        { n: 128, texto: '    mostrar(r->getDer(), nivel + 1); // los mayores quedan arriba' },
      ],
      tipo: 'sentencia',
      corta:
        'Primero dibuja el subárbol derecho, un nivel más adentro: así los mayores quedan arriba.',
      mas: {
        como: 'Es un inorden al revés (derecha, nodo, izquierda). Si giras la salida 90° a la derecha, ves el árbol con la raíz arriba.',
      },
    },
    {
      lineas: [
        { n: 129, texto: '    for (int i = 0; i < nivel; i++)' },
        { n: 130, texto: '        cout << " ";' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe 4 espacios por cada nivel de profundidad.',
    },
    {
      lineas: [{ n: 131, texto: '    cout << r->getDato() << endl;' }],
      tipo: 'sentencia',
      corta: 'Escribe el dato del nodo en su renglón.',
    },
    {
      lineas: [{ n: 132, texto: '    mostrar(r->getIzq(), nivel + 1);' }],
      tipo: 'sentencia',
      corta: 'Al final, el subárbol izquierdo: los menores quedan debajo.',
    },
    {
      lineas: [
        { n: 135, texto: 'void ABB::liberar(NodoArbol* r) {' },
        { n: 141, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Libera todos los nodos del subárbol de `r`, en postorden.',
    },
    {
      lineas: [
        { n: 136, texto: '    if (r == NULL)' },
        { n: 137, texto: '        return;' },
      ],
      tipo: 'sentencia',
      corta: 'Un subárbol vacío no tiene nada que liberar.',
    },
    {
      lineas: [
        { n: 138, texto: '    liberar(r->getIzq());' },
        { n: 139, texto: '    liberar(r->getDer());' },
      ],
      tipo: 'sentencia',
      corta: 'Primero libera los dos subárboles.',
    },
    {
      lineas: [{ n: 140, texto: '    delete r; // al final: antes se perderian sus hijos' }],
      tipo: 'sentencia',
      corta: 'Después, el nodo: sus hijos ya no existen y no queda nada colgando de él.',
      mas: {
        error:
          'Con `delete r` al principio, la línea siguiente leería `r->getIzq()` de un nodo ya liberado: comportamiento indefinido. Y sin recorrer, los nodos quedarían perdidos en el heap.',
      },
    },
    {
      lineas: [
        { n: 143, texto: 'void ABB::insertar(int x) {' },
        {
          n: 144,
          texto: '    raiz = insertar(raiz, x); // la raiz cambia si el arbol estaba vacio',
        },
        { n: 145, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Versión pública de insertar: empieza en la raíz y guarda en `raiz` lo que devuelve la privada.',
      mas: {
        porque:
          'Con el árbol vacío, `raiz` es `NULL` y la privada devuelve el nodo nuevo: si no se guardara, el árbol seguiría vacío. Es la razón de que la privada devuelva un puntero.',
        como: 'Quien usa el árbol no ve los nodos: llama `a.insertar(50)` y la clase se encarga de empezar en la raíz.',
      },
    },
    {
      lineas: [
        { n: 147, texto: 'bool ABB::buscar(int x) const {' },
        { n: 148, texto: '    return buscar(raiz, x);' },
        { n: 149, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Versión pública de buscar: empieza en la raíz.',
    },
    {
      lineas: [
        { n: 151, texto: 'void ABB::eliminar(int x) {' },
        { n: 152, texto: '    raiz = eliminar(raiz, x); // la raiz cambia si se elimina la raiz' },
        { n: 153, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Versión pública de eliminar. La raíz cambia si se elimina el nodo de la raíz con 0 o 1 hijo.',
    },
    {
      lineas: [
        { n: 155, texto: 'void ABB::preorden() const {' },
        { n: 156, texto: '    preorden(raiz);' },
        { n: 157, texto: '    cout << endl;' },
        { n: 158, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe el preorden de todo el árbol y termina el renglón.',
    },
    {
      lineas: [
        { n: 160, texto: 'void ABB::inorden() const {' },
        { n: 161, texto: '    inorden(raiz);' },
        { n: 162, texto: '    cout << endl;' },
        { n: 163, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe el inorden de todo el árbol: las claves de menor a mayor.',
    },
    {
      lineas: [
        { n: 165, texto: 'void ABB::postorden() const {' },
        { n: 166, texto: '    postorden(raiz);' },
        { n: 167, texto: '    cout << endl;' },
        { n: 168, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe el postorden de todo el árbol.',
    },
    {
      lineas: [
        { n: 170, texto: 'void ABB::porNiveles() const {' },
        { n: 175, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Recorrido por niveles: de arriba hacia abajo y, en cada nivel, de izquierda a derecha.',
    },
    {
      lineas: [{ n: 171, texto: '    int h = altura(raiz);' }],
      tipo: 'sentencia',
      corta: 'La altura dice cuántos niveles hay que escribir.',
    },
    {
      lineas: [
        { n: 172, texto: '    for (int nivel = 1; nivel <= h; nivel++)' },
        { n: 173, texto: '        imprimirNivel(raiz, nivel);' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe el nivel 1 (la raíz), después el 2, y así hasta el último.',
      mas: {
        como: 'Cada nivel vuelve a bajar desde la raíz: es simple, pero repite trabajo. Con una cola (1.5) se hace en una sola pasada; aquí se usa la recursión para no mezclar estructuras.',
      },
    },
    {
      lineas: [{ n: 174, texto: '    cout << endl;' }],
      tipo: 'sentencia',
      corta: 'Termina el renglón.',
    },
    {
      lineas: [
        { n: 177, texto: 'int ABB::altura() const {' },
        { n: 178, texto: '    return altura(raiz);' },
        { n: 179, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Altura de todo el árbol.',
    },
    {
      lineas: [
        { n: 181, texto: 'int ABB::contar() const {' },
        { n: 182, texto: '    return contar(raiz);' },
        { n: 183, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Cantidad de nodos de todo el árbol.',
    },
    {
      lineas: [
        { n: 185, texto: 'int ABB::hojas() const {' },
        { n: 186, texto: '    return hojas(raiz);' },
        { n: 187, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Cantidad de hojas de todo el árbol.',
    },
    {
      lineas: [
        { n: 189, texto: 'void ABB::mostrar() const {' },
        { n: 194, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Dibuja todo el árbol, o avisa que está vacío.',
    },
    {
      lineas: [
        { n: 190, texto: '    if (raiz == NULL)' },
        { n: 191, texto: '        cout << "(arbol vacio)" << endl;' },
      ],
      tipo: 'sentencia',
      corta: 'Si no hay raíz, no hay nada que dibujar: lo dice.',
    },
    {
      lineas: [
        { n: 192, texto: '    else' },
        { n: 193, texto: '        mostrar(raiz, 0);' },
      ],
      tipo: 'sentencia',
      corta: 'Si no, dibuja desde la raíz, con sangría 0.',
    },
  ],
};
