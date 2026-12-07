// Estudio de ListaSimple.cpp (ejercicio lista-simple, Unidad 1.3.2): las
// operaciones básicas de la lista simple. Cada método es una entrada (cabecera y
// llave de cierre) y, dentro, cada paso con sentido propio; los re-enlaces van
// línea por línea. Cada línea guarda su texto: si el archivo cambia, el build se
// detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_LISTA_SIMPLE_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-3-listas/lista-simple',
  archivo: 'ListaSimple.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "ListaSimple.h"' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta:
        'La declaración de la clase, `NULL` (`<cstddef>`) y `cout` (`<iostream>`): lo que usa este archivo.',
    },
    {
      lineas: [{ n: 5, texto: 'using namespace std;' }],
      tipo: 'directiva',
      corta:
        'Permite escribir `cout` en vez de `std::cout`. En un `.cpp` se permite; en un `.h`, nunca.',
    },
    {
      lineas: [
        { n: 7, texto: 'ListaSimple::ListaSimple() {' },
        { n: 8, texto: '    primero = NULL;' },
        { n: 9, texto: '    cantidad = 0;' },
        { n: 10, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'La lista nace vacía: sin primer nodo y con 0 nodos. Toda operación parte de que `primero` es una dirección válida o `NULL`.',
      mas: {
        error:
          'Sin `primero = NULL;`, el puntero guarda basura: `estaVacia` diría que no está vacía y `mostrar` seguiría una dirección inventada.',
      },
    },
    {
      lineas: [
        { n: 12, texto: 'ListaSimple::~ListaSimple() {' },
        { n: 13, texto: '    vaciar();' },
        { n: 14, texto: '}' },
      ],
      tipo: 'destructor',
      corta:
        'El destructor llama a `vaciar`: el código que libera los nodos se escribe una sola vez.',
      mas: {
        memoria:
          'Corre solo cuando la lista sale de su ámbito (al terminar `main`, si es una variable local). Sin él, cada nodo que quedara sería una fuga.',
      },
    },
    {
      lineas: [
        { n: 16, texto: 'bool ListaSimple::estaVacia() const {' },
        { n: 17, texto: '    return primero == NULL;' },
        { n: 18, texto: '}' },
        { n: 20, texto: 'int ListaSimple::getCantidad() const {' },
        { n: 21, texto: '    return cantidad;' },
        { n: 22, texto: '}' },
      ],
      tipo: 'metodos',
      corta:
        'Las dos consultas. La lista está vacía cuando `primero` es `NULL`: no hace falta contar.',
    },
    {
      lineas: [
        { n: 24, texto: 'void ListaSimple::insertarInicio(int valor) {' },
        { n: 30, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`insertarInicio`: el nodo nuevo pasa a ser el primero. Es O(1): no recorre, haya 3 nodos o 3000.',
    },
    {
      lineas: [{ n: 25, texto: '    Nodo* nuevo = new Nodo(valor);' }],
      tipo: 'sentencia',
      corta:
        'Crea el nodo en el heap con el número y `sig` en `NULL`. `nuevo`, en la pila, guarda su dirección.',
      mas: {
        memoria:
          '`nuevo` es una variable local: desaparece al terminar el método. El nodo no: sigue en el heap, y por eso tiene que quedar enganchado en la lista antes de que `nuevo` se pierda.',
      },
    },
    {
      lineas: [{ n: 27, texto: '    nuevo->setSig(primero);' }],
      tipo: 'sentencia',
      corta:
        'Primero se engancha lo nuevo: el nodo nuevo apunta al que era el primero. La lista todavía no cambió.',
      mas: {
        porque:
          'Mientras `primero` siga apuntando al viejo primero, la dirección del resto de la lista está a salvo. Se copia en el `sig` del nuevo antes de tocar `primero`.',
        como: 'Si la lista estaba vacía, `primero` es `NULL` y el nuevo queda con `sig` en `NULL`: el mismo código sirve para la vacía.',
      },
    },
    {
      lineas: [{ n: 28, texto: '    primero = nuevo;' }],
      tipo: 'sentencia',
      corta:
        'Después se suelta lo viejo: `primero` pasa al nuevo. Dentro del método es `this->primero`, el atributo de esta lista.',
      mas: {
        error:
          'Con estas dos líneas al revés, `primero = nuevo;` pierde la única dirección del resto, y `nuevo->setSig(primero);` hace que el nuevo se apunte a sí mismo. La lista queda de un nodo y el resto es una fuga.',
      },
    },
    {
      lineas: [{ n: 29, texto: '    cantidad++;' }],
      tipo: 'sentencia',
      corta: 'Un nodo más. Cada método que agrega o quita un nodo actualiza la cuenta.',
    },
    {
      lineas: [
        { n: 32, texto: 'void ListaSimple::insertarFinal(int valor) {' },
        { n: 45, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`insertarFinal`: el nodo nuevo va después del último. Sin un puntero al final, hay que recorrer: O(n).',
    },
    {
      lineas: [{ n: 33, texto: '    Nodo* nuevo = new Nodo(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo, con `sig` en `NULL`: como va al final, ese `NULL` ya es el correcto.',
    },
    {
      lineas: [
        { n: 34, texto: '    if (primero == NULL) {' },
        { n: 35, texto: '        primero = nuevo;' },
        { n: 36, texto: '    } else {' },
        { n: 43, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'En la lista vacía no hay último: el nuevo es también el primero. Si no, se busca el último (el `else`).',
      mas: {
        error:
          'Sin este caso, con la lista vacía `aux` empezaría en `NULL` y `aux->getSig()` desreferenciaría un puntero nulo: el programa se cae.',
      },
    },
    {
      lineas: [
        { n: 38, texto: '        Nodo* aux = primero;' },
        { n: 39, texto: '        while (aux->getSig() != NULL) {' },
        { n: 40, texto: '            aux = aux->getSig();' },
        { n: 41, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        '`aux` avanza hasta el nodo cuyo `sig` es `NULL`: el último. Se pregunta por `aux->getSig()`, no por `aux`, para pararse en él.',
      mas: {
        porque:
          'Se recorre con una copia, `aux`, y no con `primero`: si `primero` avanzara, la lista perdería su cabeza.',
        como: 'Con `5 -> 8 -> 3`, `aux` pasa por el 5 y el 8 y se detiene en el 3, porque el `sig` del 3 es `NULL`.',
        error:
          'Con `while (aux != NULL)`, el ciclo terminaría con `aux` en `NULL`, un paso tarde: ya no hay nodo donde enganchar al nuevo.',
      },
    },
    {
      lineas: [{ n: 42, texto: '        aux->setSig(nuevo);' }],
      tipo: 'sentencia',
      corta: 'El último apunta al nuevo. Aquí no se pierde nada: el `sig` que se pisa era `NULL`.',
    },
    {
      lineas: [{ n: 44, texto: '    cantidad++;' }],
      tipo: 'sentencia',
      corta: 'Fuera del `if`: un nodo más en los dos casos.',
    },
    {
      lineas: [
        { n: 47, texto: 'void ListaSimple::insertarOrdenado(int valor) {' },
        { n: 61, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`insertarOrdenado` mantiene la lista de menor a mayor: el nuevo va antes del primer nodo mayor que él.',
    },
    {
      lineas: [
        { n: 48, texto: '    if (primero == NULL || valor < primero->getDato()) {' },
        { n: 49, texto: '        insertarInicio(valor);' },
        { n: 50, texto: '        return;' },
        { n: 51, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Si la lista está vacía o el valor es menor que el primero, va al principio: eso ya lo hace `insertarInicio`.',
      mas: {
        como: 'El `||` corta en cuanto la primera parte es verdadera: con la lista vacía, nunca se evalúa `primero->getDato()`, que desreferenciaría `NULL`.',
      },
    },
    {
      lineas: [
        { n: 53, texto: '    Nodo* aux = primero;' },
        {
          n: 54,
          texto: '    while (aux->getSig() != NULL && aux->getSig()->getDato() <= valor) {',
        },
        { n: 55, texto: '        aux = aux->getSig();' },
        { n: 56, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        '`aux` avanza mientras el siguiente sea menor o igual: se detiene en el último que no es mayor. El nuevo irá justo después.',
      mas: {
        como: 'Con `2 -> 5 -> 9` y el valor 5, `aux` pasa al 5 (el siguiente, 5, es igual) y se detiene: el 9 es mayor. El nuevo 5 queda después del otro 5.',
        error:
          'Preguntar por `aux->getDato()` en vez de por el siguiente deja a `aux` un nodo tarde, y para insertar delante de él haría falta el anterior.',
      },
    },
    {
      lineas: [
        { n: 57, texto: '    Nodo* nuevo = new Nodo(valor);' },
        { n: 58, texto: '    nuevo->setSig(aux->getSig());' },
        { n: 59, texto: '    aux->setSig(nuevo);' },
        { n: 60, texto: '    cantidad++;' },
      ],
      tipo: 'sentencia',
      corta:
        'El nuevo se mete entre `aux` y su siguiente, en el orden de siempre: primero se engancha lo nuevo, después se suelta lo viejo.',
    },
    {
      lineas: [
        { n: 63, texto: 'bool ListaSimple::insertarEnPosicion(int posicion, int valor) {' },
        { n: 82, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`insertarEnPosicion`: el nuevo queda en la posición pedida (0 = el primero). Devuelve `false` si la posición no existe.',
    },
    {
      lineas: [
        { n: 64, texto: '    if (posicion < 0 || posicion > cantidad) {' },
        { n: 65, texto: '        return false;' },
        { n: 66, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Valida antes de recorrer: con `cantidad` nodos, las posiciones válidas van de 0 a `cantidad` (la última es después del final).',
      mas: {
        error:
          'Sin esta comprobación, con una posición demasiado grande `aux` llegaría a `NULL` en el `for` y `aux->getSig()` haría caer el programa.',
      },
    },
    {
      lineas: [
        { n: 67, texto: '    if (posicion == 0) {' },
        { n: 68, texto: '        insertarInicio(valor);' },
        { n: 69, texto: '        return true;' },
        { n: 70, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'La posición 0 no tiene nodo anterior: cambia `primero`, y eso lo hace `insertarInicio`.',
    },
    {
      lineas: [
        { n: 72, texto: '    Nodo* aux = primero;' },
        { n: 73, texto: '    for (int i = 0; i < posicion - 1; i++) {' },
        { n: 74, texto: '        aux = aux->getSig();' },
        { n: 75, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        '`aux` avanza `posicion - 1` veces: se detiene en el nodo de antes, el que va a apuntar al nuevo.',
      mas: {
        como: 'Con `5 -> 8 -> 3` y la posición 2, `aux` avanza una vez: del 5 al 8. El nuevo irá entre el 8 y el 3.',
        error:
          'Avanzar `posicion` veces deja a `aux` en el nodo que estaba en esa posición: el nuevo quedaría una posición más adelante.',
      },
    },
    {
      lineas: [{ n: 76, texto: '    Nodo* nuevo = new Nodo(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo, todavía suelto: solo `nuevo` sabe dónde está.',
    },
    {
      lineas: [{ n: 78, texto: '    nuevo->setSig(aux->getSig());' }],
      tipo: 'sentencia',
      corta:
        'Paso 1: el nuevo apunta al siguiente de `aux`. Ahora la dirección del resto está guardada en dos lugares.',
      mas: {
        porque:
          'Hasta aquí, la dirección del resto de la lista solo la tenía `aux->sig`. Al copiarla en el nuevo, el paso 2 puede pisar `aux->sig` sin perder nada.',
        memoria:
          'Por un momento, dos nodos apuntan al mismo siguiente: `aux` y el nuevo. Es correcto y dura una línea.',
      },
    },
    {
      lineas: [{ n: 79, texto: '    aux->setSig(nuevo);' }],
      tipo: 'sentencia',
      corta: 'Paso 2: `aux` apunta al nuevo. El nuevo queda dentro de la cadena.',
      mas: {
        error:
          'Si este paso va primero, `aux->sig` pasa al nuevo y la línea siguiente copia esa dirección: el nuevo se apunta a sí mismo y el resto de la lista queda sin nadie que llegue a él (fuga).',
      },
    },
    {
      lineas: [
        { n: 80, texto: '    cantidad++;' },
        { n: 81, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Un nodo más y la respuesta: se pudo insertar.',
    },
    {
      lineas: [
        { n: 84, texto: 'bool ListaSimple::eliminarInicio() {' },
        { n: 93, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`eliminarInicio` quita el primer nodo. O(1), como insertar al inicio.',
    },
    {
      lineas: [
        { n: 85, texto: '    if (primero == NULL) {' },
        { n: 86, texto: '        return false;' },
        { n: 87, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'En la lista vacía no hay nada que quitar: `false`.',
    },
    {
      lineas: [
        { n: 88, texto: '    Nodo* aux = primero;' },
        { n: 89, texto: '    primero = primero->getSig();' },
        { n: 90, texto: '    delete aux;' },
      ],
      tipo: 'sentencia',
      corta:
        '`aux` guarda el nodo que sale, `primero` avanza al segundo y recién entonces se libera el viejo.',
      mas: {
        porque:
          'Hacen falta dos direcciones a la vez: la del nodo que se libera (`aux`) y la del que pasa a ser el primero (`primero->getSig()`). Por eso el puntero auxiliar.',
        error:
          'Con `delete primero;` antes de avanzar, `primero->getSig()` lee un bloque ya liberado (comportamiento indefinido). Y sin `delete`, el nodo queda en el heap: fuga.',
      },
    },
    {
      lineas: [
        { n: 91, texto: '    cantidad--;' },
        { n: 92, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Un nodo menos y la respuesta: se quitó.',
    },
    {
      lineas: [
        { n: 95, texto: 'bool ListaSimple::eliminarFinal() {' },
        { n: 113, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`eliminarFinal` quita el último. Hay que llegar al penúltimo, que pasa a ser el último: O(n).',
    },
    {
      lineas: [
        { n: 96, texto: '    if (primero == NULL) {' },
        { n: 97, texto: '        return false;' },
        { n: 98, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'En la lista vacía no hay último: `false`.',
    },
    {
      lineas: [
        { n: 99, texto: '    if (primero->getSig() == NULL) {' },
        { n: 100, texto: '        delete primero;' },
        { n: 101, texto: '        primero = NULL;' },
        { n: 102, texto: '    } else {' },
        { n: 110, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Con un solo nodo no hay penúltimo: se libera el único y la lista queda vacía. Con más, se busca el penúltimo (el `else`).',
      mas: {
        error:
          'Sin `primero = NULL;`, `primero` seguiría con la dirección del nodo liberado: un puntero colgante, y el siguiente `mostrar` leería memoria que ya no es de la lista.',
      },
    },
    {
      lineas: [
        { n: 104, texto: '        Nodo* aux = primero;' },
        { n: 105, texto: '        while (aux->getSig()->getSig() != NULL) {' },
        { n: 106, texto: '            aux = aux->getSig();' },
        { n: 107, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        '`aux` se detiene en el penúltimo: el nodo cuyo siguiente ya no tiene siguiente. Mira dos nodos adelante.',
      mas: {
        como: 'Con `5 -> 8 -> 3`, desde el 5 el siguiente del siguiente es el 3, que no es `NULL`: avanza al 8. Desde el 8 es `NULL`: se detiene en el 8.',
        porque:
          'En una lista simple no hay forma de volver: el último no sabe quién lo precede. Hay que pararse un nodo antes.',
      },
    },
    {
      lineas: [
        { n: 108, texto: '        delete aux->getSig();' },
        { n: 109, texto: '        aux->setSig(NULL);' },
      ],
      tipo: 'sentencia',
      corta: 'Se libera el último y el penúltimo pasa a apuntar a `NULL`: ahora es el último.',
      mas: {
        error:
          'Sin `aux->setSig(NULL);`, el nuevo último apunta al bloque liberado: el próximo recorrido lo seguiría (puntero colgante).',
      },
    },
    {
      lineas: [
        { n: 111, texto: '    cantidad--;' },
        { n: 112, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Un nodo menos en los dos casos y la respuesta.',
    },
    {
      lineas: [
        { n: 115, texto: 'bool ListaSimple::eliminar(int valor) {' },
        { n: 134, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`eliminar` quita el primer nodo con ese valor. Busca con dos punteros: el nodo y el de antes.',
    },
    {
      lineas: [
        { n: 116, texto: '    Nodo* anterior = NULL;' },
        { n: 117, texto: '    Nodo* aux = primero;' },
      ],
      tipo: 'sentencia',
      corta:
        '`aux` recorre y `anterior` lo sigue un paso atrás. Al empezar no hay anterior: `NULL`.',
      mas: {
        porque:
          'Para sacar `aux` de la cadena hay que cambiar el `sig` del nodo de antes, y en una lista simple no se puede volver a él: hay que traerlo consigo.',
      },
    },
    {
      lineas: [
        { n: 118, texto: '    while (aux != NULL && aux->getDato() != valor) {' },
        { n: 119, texto: '        anterior = aux;' },
        { n: 120, texto: '        aux = aux->getSig();' },
        { n: 121, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Avanzan juntos hasta encontrar el valor o salirse de la lista. Primero `anterior` toma a `aux` y después `aux` avanza.',
      mas: {
        como: 'El `&&` corta: si `aux` es `NULL`, no se evalúa `aux->getDato()`. Por eso `aux != NULL` va primero.',
      },
    },
    {
      lineas: [
        { n: 122, texto: '    if (aux == NULL) {' },
        { n: 123, texto: '        return false;' },
        { n: 124, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Si `aux` llegó a `NULL`, el valor no está: no se toca nada y se devuelve `false`.',
    },
    {
      lineas: [
        { n: 126, texto: '    if (anterior == NULL) {' },
        { n: 127, texto: '        primero = aux->getSig();' },
        { n: 128, texto: '    } else {' },
        { n: 129, texto: '        anterior->setSig(aux->getSig());' },
        { n: 130, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Se puentea a `aux`: quien lo apuntaba pasa a apuntar a su siguiente. Si era el primero, quien lo apuntaba es `primero`.',
      mas: {
        como: 'Con `5 -> 8 -> 3` y el 8: `anterior` es el 5 y el 5 pasa a apuntar al 3. El 8 queda fuera de la cadena, pero `aux` todavía sabe dónde está.',
        error:
          'Olvidar el caso `anterior == NULL`: al eliminar el primero, `anterior->setSig` desreferencia `NULL` y el programa se cae.',
      },
    },
    {
      lineas: [
        { n: 131, texto: '    delete aux;' },
        { n: 132, texto: '    cantidad--;' },
        { n: 133, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta:
        'Recién ahora, fuera de la cadena, se libera el nodo. Un nodo menos, y `true`: se encontró y se quitó.',
      mas: {
        error:
          'Liberar antes de puentear obliga a leer `aux->getSig()` de un bloque liberado. Primero se re-enlaza, después se libera.',
      },
    },
    {
      lineas: [
        { n: 136, texto: 'int ListaSimple::buscar(int valor) const {' },
        { n: 147, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`buscar` devuelve la posición del primer nodo con ese valor, o -1. Búsqueda secuencial: O(n).',
    },
    {
      lineas: [
        { n: 137, texto: '    Nodo* aux = primero;' },
        { n: 138, texto: '    int posicion = 0;' },
      ],
      tipo: 'sentencia',
      corta: '`aux` empieza en el primero, que está en la posición 0.',
    },
    {
      lineas: [
        { n: 139, texto: '    while (aux != NULL) {' },
        { n: 140, texto: '        if (aux->getDato() == valor) {' },
        { n: 141, texto: '            return posicion;' },
        { n: 142, texto: '        }' },
        { n: 143, texto: '        aux = aux->getSig();' },
        { n: 144, texto: '        posicion++;' },
        { n: 145, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'El recorrido de siempre: mientras haya nodo, compara; si coincide, devuelve dónde está; si no, avanza y cuenta.',
      mas: {
        porque:
          'En una lista no se puede saltar a la mitad como en un arreglo (`*(a + i)`): para llegar al nodo i hay que pasar por los i anteriores. Por eso la búsqueda binaria no tiene sentido en una lista enlazada: llegar a la mitad ya cuesta O(n).',
      },
    },
    {
      lineas: [{ n: 146, texto: '    return -1;' }],
      tipo: 'sentencia',
      corta: 'Se recorrió toda la lista sin encontrarlo: -1, que no es una posición válida.',
    },
    {
      lineas: [
        { n: 149, texto: 'void ListaSimple::mostrar() const {' },
        { n: 156, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`mostrar` escribe la lista como en el dibujo: `5 -> 8 -> 3 -> NULL`.',
    },
    {
      lineas: [
        { n: 150, texto: '    Nodo* aux = primero;' },
        { n: 151, texto: '    while (aux != NULL) {' },
        { n: 152, texto: '        cout << aux->getDato() << " -> ";' },
        { n: 153, texto: '        aux = aux->getSig();' },
        { n: 154, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'El recorrido básico: `aux` arranca en `primero` y salta por `sig` hasta `NULL`. Es el esqueleto de toda operación que visita los nodos.',
      mas: {
        error:
          'Recorrer con `primero = primero->getSig();` en vez de con `aux`: al terminar, la lista perdió su cabeza y todos los nodos quedan sin nadie que llegue a ellos. El `const` lo impide: el compilador no deja cambiar `primero`.',
      },
    },
    {
      lineas: [{ n: 155, texto: '    cout << "NULL" << endl;' }],
      tipo: 'sentencia',
      corta: 'Al final, el `NULL` del último nodo. Con la lista vacía se ve solo `NULL`.',
    },
    {
      lineas: [
        { n: 158, texto: 'void ListaSimple::vaciar() {' },
        { n: 165, texto: '}' },
      ],
      tipo: 'metodo',
      corta: '`vaciar` libera todos los nodos, de adelante hacia atrás, y deja la lista vacía.',
    },
    {
      lineas: [
        { n: 159, texto: '    while (primero != NULL) {' },
        { n: 160, texto: '        Nodo* aux = primero;' },
        { n: 161, texto: '        primero = primero->getSig();' },
        { n: 162, texto: '        delete aux;' },
        { n: 163, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Es `eliminarInicio` repetido hasta vaciar: guardar el primero, avanzar y liberar el guardado.',
      mas: {
        error:
          'El error clásico: `delete aux;` y después `aux = aux->getSig();`. Lee el `sig` de un bloque ya liberado. Siempre se toma la dirección del siguiente antes del `delete`.',
      },
    },
    {
      lineas: [{ n: 164, texto: '    cantidad = 0;' }],
      tipo: 'sentencia',
      corta: 'Al salir del ciclo, `primero` ya es `NULL`; falta poner la cuenta en 0.',
    },
  ],
};
