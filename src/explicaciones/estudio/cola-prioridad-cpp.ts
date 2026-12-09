// Estudio de ColaPrioridad.cpp (ejercicio cola-prioridad, Unidad 1.5.4): la
// cola se mantiene ordenada al insertar (el número menor es el más urgente: 0
// sale primero) y es estable entre iguales. Cada línea guarda su texto: si el
// archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_COLA_PRIORIDAD_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-5-colas/cola-prioridad',
  archivo: 'ColaPrioridad.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include "ColaPrioridad.h"' },
        { n: 5, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta:
        '`cout`, `NULL` y la declaración de la clase, con `PRIORIDAD_MAX` (9) y `NodoPrioridad`.',
    },
    {
      lineas: [
        { n: 7, texto: 'ColaPrioridad::ColaPrioridad() {' },
        { n: 8, texto: '    frente = NULL;' },
        { n: 9, texto: '    cantidad = 0;' },
        { n: 10, texto: '}' },
        { n: 12, texto: 'ColaPrioridad::~ColaPrioridad() {' },
        { n: 13, texto: '    vaciar();' },
        { n: 14, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'Vacía, con `frente` en `NULL`. No hay `fin`: el nuevo no siempre va al final, así que no sirve de atajo.',
      mas: {
        porque:
          'En una cola simple, `fin` evita recorrer para encolar. Aquí `encolar` recorre igual, para buscar el lugar de su prioridad.',
      },
    },
    {
      lineas: [
        { n: 16, texto: 'bool ColaPrioridad::estaVacia() const {' },
        { n: 17, texto: '    return frente == NULL;' },
        { n: 18, texto: '}' },
        { n: 20, texto: 'int ColaPrioridad::getCantidad() const {' },
        { n: 21, texto: '    return cantidad;' },
        { n: 22, texto: '}' },
      ],
      tipo: 'metodos',
      corta: 'Vacía si no hay primero; la cantidad, en un atributo.',
    },
    {
      lineas: [
        { n: 24, texto: 'bool ColaPrioridad::encolar(int valor, int prioridad) {' },
        { n: 45, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Es el `insertarOrdenado` de la lista de 1.3, con la prioridad como clave: la cola queda siempre en el orden en que van a salir.',
    },
    {
      lineas: [
        { n: 25, texto: '    if (prioridad < 0 || prioridad > PRIORIDAD_MAX) {' },
        { n: 26, texto: '        return false;' },
        { n: 27, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'La prioridad va de 0 (la más urgente) a 9 (la menos urgente). Fuera de ese rango, `false` y no se crea nada.',
    },
    {
      lineas: [{ n: 28, texto: '    NodoPrioridad* nuevo = new NodoPrioridad(valor, prioridad);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo, con su dato, su prioridad y `sig` en `NULL`.',
    },
    {
      lineas: [{ n: 29, texto: '    if (estaVacia() || prioridad < frente->getPrioridad()) {' }],
      tipo: 'sentencia',
      corta:
        '¿Pasa delante de todos? Sí, si no hay nadie o si su número es menor que el del primero: el número menor es el más urgente.',
      mas: {
        como: 'El `||` corta: con la cola vacía no se evalúa `frente->getPrioridad()`, que desreferenciaría `NULL`.',
        porque:
          'Con `<` estricto, uno que llega con la misma prioridad que el primero no lo adelanta: entre iguales, sale antes el que llegó antes.',
      },
    },
    {
      lineas: [
        { n: 31, texto: '        nuevo->setSig(frente);' },
        { n: 32, texto: '        frente = nuevo;' },
      ],
      tipo: 'sentencia',
      corta:
        'Insertar al inicio, como siempre: primero el nuevo apunta al primero y después pasa a ser el frente.',
      mas: {
        error:
          'Sin `frente = nuevo;`, el nuevo apunta a la cola pero nadie lo apunta a él: queda en fuga y la cola no cambia. Lo ves en «¿Y si inserto delante sin mover frente?».',
      },
    },
    {
      lineas: [
        { n: 33, texto: '    } else {' },
        { n: 36, texto: '        NodoPrioridad* aux = frente;' },
      ],
      tipo: 'sentencia',
      corta:
        'Si no pasa delante de todos, `aux` busca el nodo detrás del cual va el nuevo, empezando por el primero.',
    },
    {
      lineas: [
        {
          n: 37,
          texto:
            '        while (aux->getSig() != NULL && aux->getSig()->getPrioridad() <= prioridad) {',
        },
        { n: 38, texto: '            aux = aux->getSig();' },
        { n: 39, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        '`aux` avanza mientras el siguiente sea igual de urgente o más (número menor o igual). Se detiene antes del primero menos urgente o al final.',
      mas: {
        porque:
          'Con `<=`, el nuevo queda detrás de todos los de su misma prioridad: la cola es estable, y entre iguales se respeta el orden de llegada.',
        error:
          'Con `<`, el nuevo se metería delante de los de su misma prioridad: entre iguales saldría primero el último que llegó.',
      },
    },
    {
      lineas: [
        { n: 40, texto: '        nuevo->setSig(aux->getSig());' },
        { n: 41, texto: '        aux->setSig(nuevo);' },
        { n: 42, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Insertar después de `aux`, en el orden de 1.3: primero el nuevo apunta al siguiente, después `aux` apunta al nuevo.',
    },
    {
      lineas: [
        { n: 43, texto: '    cantidad++;' },
        { n: 44, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Un nodo más, y entró.',
    },
    {
      lineas: [
        { n: 47, texto: 'bool ColaPrioridad::desencolar(int& valor, int& prioridad) {' },
        { n: 48, texto: '    if (estaVacia()) {' },
        { n: 49, texto: '        return false;' },
        { n: 50, texto: '    }' },
        { n: 51, texto: '    NodoPrioridad* aux = frente;' },
        { n: 52, texto: '    valor = aux->getDato();' },
        { n: 53, texto: '    prioridad = aux->getPrioridad();' },
        { n: 54, texto: '    frente = frente->getSig();' },
        { n: 55, texto: '    delete aux;' },
        { n: 56, texto: '    cantidad--;' },
        { n: 57, texto: '    return true;' },
        { n: 58, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Sale siempre el primero, porque la cola ya está ordenada: el más urgente. Da su dato y su prioridad; O(1).',
      mas: {
        porque:
          'El trabajo de ordenar se hizo al encolar. Así, atender no busca: toma el frente y lo libera, como cualquier cola.',
      },
    },
    {
      lineas: [
        { n: 60, texto: 'bool ColaPrioridad::verFrente(int& valor, int& prioridad) const {' },
        { n: 61, texto: '    if (estaVacia()) {' },
        { n: 62, texto: '        return false;' },
        { n: 63, texto: '    }' },
        { n: 64, texto: '    valor = frente->getDato();' },
        { n: 65, texto: '    prioridad = frente->getPrioridad();' },
        { n: 66, texto: '    return true;' },
        { n: 67, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Mira el más urgente sin quitarlo.',
    },
    {
      lineas: [
        { n: 69, texto: 'void ColaPrioridad::vaciar() {' },
        { n: 70, texto: '    while (frente != NULL) {' },
        { n: 71, texto: '        NodoPrioridad* aux = frente;' },
        { n: 72, texto: '        frente = frente->getSig();' },
        { n: 73, texto: '        delete aux;' },
        { n: 74, texto: '    }' },
        { n: 75, texto: '    cantidad = 0;' },
        { n: 76, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Libera desde el frente hasta que no queda ninguno.',
    },
    {
      lineas: [
        { n: 78, texto: 'void ColaPrioridad::mostrar() const {' },
        { n: 79, texto: '    if (estaVacia()) {' },
        { n: 80, texto: '        cout << "(vacia)" << endl;' },
        { n: 81, texto: '        return;' },
        { n: 82, texto: '    }' },
        { n: 83, texto: '    NodoPrioridad* aux = frente;' },
        { n: 84, texto: '    while (aux != NULL) {' },
        { n: 85, texto: '        cout << aux->getDato() << "(p" << aux->getPrioridad() << ")";' },
        { n: 86, texto: '        if (aux->getSig() != NULL) {' },
        { n: 87, texto: '            cout << " ";' },
        { n: 88, texto: '        }' },
        { n: 89, texto: '        aux = aux->getSig();' },
        { n: 90, texto: '    }' },
        { n: 91, texto: '    cout << endl;' },
        { n: 92, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe cada dato con su prioridad, en el orden en que saldrán: 8(p0) 4(p0) 9(p1).',
    },
  ],
};
