// Estudio de PilaDinamica.cpp (ejercicio pila-dinamica, Unidad 1.4.2): la pila
// con nodos es una lista en la que solo se toca el primero (la cima). Cada
// línea guarda su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_PILA_DINAMICA_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-4-pilas/pila-dinamica',
  archivo: 'PilaDinamica.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include "PilaDinamica.h"' },
        { n: 5, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta: '`cout`, `NULL` y la declaración de la clase (que ya incluye `Nodo.h`).',
    },
    {
      lineas: [
        { n: 7, texto: 'PilaDinamica::PilaDinamica() {' },
        { n: 8, texto: '    tope = NULL;' },
        { n: 9, texto: '    cantidad = 0;' },
        { n: 10, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'La pila vacía: `tope` en `NULL`, sin nodos. Aquí no hay arreglo ni capacidad.',
    },
    {
      lineas: [
        { n: 12, texto: 'PilaDinamica::~PilaDinamica() {' },
        { n: 13, texto: '    vaciar();' },
        { n: 14, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Los nodos están en el heap: al destruir la pila, `vaciar` los libera todos.',
    },
    {
      lineas: [
        { n: 16, texto: 'bool PilaDinamica::estaVacia() const {' },
        { n: 17, texto: '    return tope == NULL;' },
        { n: 18, texto: '}' },
        { n: 20, texto: 'int PilaDinamica::getCantidad() const {' },
        { n: 21, texto: '    return cantidad;' },
        { n: 22, texto: '}' },
      ],
      tipo: 'metodos',
      corta:
        'Vacía si no hay cima; la cantidad se lleva en un atributo. No hay `estaLlena`: la dinámica crece mientras haya heap.',
    },
    {
      lineas: [
        { n: 24, texto: 'void PilaDinamica::apilar(int valor) {' },
        { n: 30, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Es `insertarInicio` de la lista simple con otro nombre: la cima es el primer nodo. No devuelve `bool`: entra mientras haya heap.',
    },
    {
      lineas: [{ n: 25, texto: '    Nodo* nuevo = new Nodo(valor);' }],
      tipo: 'sentencia',
      corta: 'El nodo nuevo en el heap, con su dato y `sig` en `NULL`.',
    },
    {
      lineas: [{ n: 27, texto: '    nuevo->setSig(tope);' }],
      tipo: 'sentencia',
      corta: 'El nuevo se engancha sobre la cima: apunta al nodo que estaba arriba (o a `NULL`).',
      mas: {
        error:
          'Es la regla de re-enlazar de 1.3: primero se engancha lo nuevo. Con `tope = nuevo;` antes, el nuevo se apuntaría a sí mismo y el resto de la pila quedaría perdida.',
      },
    },
    {
      lineas: [{ n: 28, texto: '    tope = nuevo;' }],
      tipo: 'sentencia',
      corta: 'Después, el nuevo pasa a ser la cima.',
    },
    {
      lineas: [{ n: 29, texto: '    cantidad++;' }],
      tipo: 'sentencia',
      corta: 'Un nodo más.',
    },
    {
      lineas: [
        { n: 32, texto: 'bool PilaDinamica::desapilar(int& valor) {' },
        { n: 43, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Es `eliminarInicio` de la lista: guardar la cima, dar su dato, bajar `tope` y liberar el nodo viejo.',
    },
    {
      lineas: [
        { n: 33, texto: '    if (estaVacia()) {' },
        { n: 34, texto: '        return false;' },
        { n: 35, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin cima no hay nada que dar ni que liberar: `false`.',
    },
    {
      lineas: [{ n: 37, texto: '    Nodo* aux = tope;' }],
      tipo: 'sentencia',
      corta:
        '`aux` guarda la dirección de la cima antes de mover `tope`: es la única forma de liberarla después.',
      mas: {
        error:
          'Si `tope` baja primero, nadie guarda la dirección del nodo de arriba: queda una fuga. Lo ves en «¿Y si muevo tope antes de guardar aux?».',
      },
    },
    {
      lineas: [{ n: 38, texto: '    valor = aux->getDato();' }],
      tipo: 'sentencia',
      corta: 'El dato de la cima pasa a `valor`, la variable de quien llamó (por referencia).',
    },
    {
      lineas: [{ n: 39, texto: '    tope = tope->getSig();' }],
      tipo: 'sentencia',
      corta: 'La cima baja al nodo de abajo; con un solo nodo, `tope` queda en `NULL`.',
    },
    {
      lineas: [{ n: 40, texto: '    delete aux;' }],
      tipo: 'sentencia',
      corta:
        'Se libera el nodo viejo. A diferencia de la estática, el nodo ya no existe: el dato solo queda en `valor`.',
      mas: {
        memoria:
          'Después del `delete`, `aux` sigue con la dirección pero el bloque ya no es tuyo. No importa: `aux` es local y desaparece al terminar el método.',
      },
    },
    {
      lineas: [
        { n: 41, texto: '    cantidad--;' },
        { n: 42, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Un nodo menos, y salió bien.',
    },
    {
      lineas: [
        { n: 45, texto: 'bool PilaDinamica::cima(int& valor) const {' },
        { n: 46, texto: '    if (estaVacia()) {' },
        { n: 47, texto: '        return false;' },
        { n: 48, texto: '    }' },
        { n: 49, texto: '    valor = tope->getDato();' },
        { n: 50, texto: '    return true;' },
        { n: 51, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Mira el dato del nodo de arriba sin quitarlo.',
    },
    {
      lineas: [
        { n: 53, texto: 'void PilaDinamica::vaciar() {' },
        { n: 54, texto: '    while (tope != NULL) {' },
        { n: 55, texto: '        Nodo* aux = tope;' },
        { n: 56, texto: '        tope = tope->getSig();' },
        { n: 57, texto: '        delete aux;' },
        { n: 58, texto: '    }' },
        { n: 59, texto: '    cantidad = 0;' },
        { n: 60, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Desapila y libera hasta que no queda nada: el mismo trío `aux`, bajar `tope`, `delete aux`, en un `while`.',
    },
    {
      lineas: [
        { n: 62, texto: 'void PilaDinamica::mostrar() const {' },
        { n: 63, texto: '    if (estaVacia()) {' },
        { n: 64, texto: '        cout << "(vacia)" << endl;' },
        { n: 65, texto: '        return;' },
        { n: 66, texto: '    }' },
        { n: 76, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Muestra de la cima al fondo; con la pila vacía lo dice y termina.',
    },
    {
      lineas: [
        { n: 67, texto: '    Nodo* aux = tope;' },
        { n: 68, texto: '    while (aux != NULL) {' },
        { n: 69, texto: '        cout << aux->getDato();' },
        { n: 70, texto: '        if (aux->getSig() != NULL) {' },
        { n: 71, texto: '            cout << " ";' },
        { n: 72, texto: '        }' },
        { n: 73, texto: '        aux = aux->getSig();' },
        { n: 74, texto: '    }' },
        { n: 75, texto: '    cout << endl;' },
      ],
      tipo: 'sentencia',
      corta:
        'El recorrido de siempre, con un `aux` y no con `tope`: el método es `const` y la pila no cambia al mirarla.',
    },
  ],
};
