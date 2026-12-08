// Estudio de PilaEstatica.cpp (ejercicio pila-estatica, Unidad 1.4.1): apilar
// sube tope y escribe; desapilar lee y baja tope, y el dato queda escrito fuera
// de la pila. Cada línea guarda su texto: si el archivo cambia, el build se
// detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_PILA_ESTATICA_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-4-pilas/pila-estatica',
  archivo: 'PilaEstatica.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include "PilaEstatica.h"' },
        { n: 4, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta:
        '`cout` para mostrar y la declaración de la clase. `using namespace std;` solo en el `.cpp`.',
    },
    {
      lineas: [
        { n: 6, texto: 'PilaEstatica::PilaEstatica() {' },
        { n: 7, texto: '    tope = -1;' },
        { n: 8, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'La pila vacía: `tope` en -1, por debajo de la celda 0. El arreglo se queda como está.',
    },
    {
      lineas: [
        { n: 10, texto: 'bool PilaEstatica::estaVacia() const {' },
        { n: 11, texto: '    return tope == -1;' },
        { n: 12, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Vacía si `tope` volvió a -1.',
    },
    {
      lineas: [
        { n: 14, texto: 'bool PilaEstatica::estaLlena() const {' },
        { n: 15, texto: '    return tope == MAX_PILA - 1;' },
        { n: 16, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Llena si la cima está en la última celda, la 4 (`MAX_PILA - 1`), no en la 5: la 5 ya no es del arreglo.',
      mas: {
        error:
          'Con `tope == MAX_PILA` la pila se daría por llena un dato tarde: el sexto `apilar` escribiría en `datos[5]`, fuera del arreglo.',
      },
    },
    {
      lineas: [
        { n: 18, texto: 'int PilaEstatica::getCantidad() const {' },
        { n: 19, texto: '    return tope + 1;' },
        { n: 20, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'No hace falta un contador: con la cima en la celda `tope`, hay `tope + 1` datos.',
    },
    {
      lineas: [
        { n: 22, texto: 'bool PilaEstatica::apilar(int valor) {' },
        { n: 29, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Apilar en dos pasos: subir `tope` y escribir en esa celda. Antes, mirar si cabe.',
    },
    {
      lineas: [
        { n: 23, texto: '    if (estaLlena()) {' },
        { n: 24, texto: '        return false;' },
        { n: 25, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Si no cabe, no se toca nada y se avisa con `false`.',
      mas: {
        error:
          'Sin esta pregunta, con la pila llena `tope` pasa a 5 y se escribe en `datos[5]`, que no existe: lo ves en «¿Y si apilo sin mirar si está llena?».',
      },
    },
    {
      lineas: [{ n: 26, texto: '    tope++;' }],
      tipo: 'sentencia',
      corta: 'La cima sube una celda: de -1 a 0 en la pila vacía.',
    },
    {
      lineas: [{ n: 27, texto: '    *(datos + tope) = valor; // datos[tope] = valor;' }],
      tipo: 'sentencia',
      corta:
        'Escribe el dato en la celda nueva de la cima. `*(datos + tope)` y `datos[tope]` son lo mismo.',
      mas: {
        como: 'El orden importa: primero se sube `tope` y después se escribe. Al revés, el dato pisaría la cima que ya estaba.',
      },
    },
    {
      lineas: [{ n: 28, texto: '    return true;' }],
      tipo: 'sentencia',
      corta: 'El dato entró.',
    },
    {
      lineas: [
        { n: 31, texto: 'bool PilaEstatica::desapilar(int& valor) {' },
        { n: 39, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Desapilar: leer la cima y bajar `tope`. Nada se borra ni se libera.',
    },
    {
      lineas: [
        { n: 32, texto: '    if (estaVacia()) {' },
        { n: 33, texto: '        return false;' },
        { n: 34, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Con la pila vacía no hay dato que dar: `false` y `valor` queda como estaba.',
    },
    {
      lineas: [{ n: 35, texto: '    valor = *(datos + tope); // valor = datos[tope];' }],
      tipo: 'sentencia',
      corta:
        'Copia la cima en `valor`. Como `valor` es una referencia, la variable de quien llamó recibe el dato.',
    },
    {
      lineas: [{ n: 37, texto: '    tope--;' }],
      tipo: 'sentencia',
      corta:
        'La cima baja una celda. El dato sigue escrito en la celda de arriba, pero ya no cuenta.',
      mas: {
        memoria:
          'En una pila estática desapilar no borra: la celda queda fuera de la pila y el próximo `apilar` la pisa. Por eso el simulador la dibuja con borde discontinuo.',
      },
    },
    {
      lineas: [{ n: 38, texto: '    return true;' }],
      tipo: 'sentencia',
      corta: 'Salió bien: `valor` tiene el dato.',
    },
    {
      lineas: [
        { n: 41, texto: 'bool PilaEstatica::cima(int& valor) const {' },
        { n: 42, texto: '    if (estaVacia()) {' },
        { n: 43, texto: '        return false;' },
        { n: 44, texto: '    }' },
        { n: 45, texto: '    valor = *(datos + tope); // valor = datos[tope];' },
        { n: 46, texto: '    return true;' },
        { n: 47, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Como `desapilar`, pero sin bajar `tope`: mira la cima y la deja donde está.',
    },
    {
      lineas: [
        { n: 49, texto: 'void PilaEstatica::mostrar() const {' },
        { n: 50, texto: '    if (estaVacia()) {' },
        { n: 51, texto: '        cout << "(vacia)" << endl;' },
        { n: 52, texto: '        return;' },
        { n: 53, texto: '    }' },
        { n: 61, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Muestra la pila de la cima al fondo. Con la pila vacía lo dice y termina.',
    },
    {
      lineas: [
        { n: 54, texto: '    for (int i = tope; i >= 0; i--) {' },
        { n: 55, texto: '        cout << *(datos + i); // datos[i]' },
        { n: 56, texto: '        if (i > 0) {' },
        { n: 57, texto: '            cout << " ";' },
        { n: 58, texto: '        }' },
        { n: 59, texto: '    }' },
        { n: 60, texto: '    cout << endl;' },
      ],
      tipo: 'sentencia',
      corta:
        'Recorre de `tope` a 0: la cima primero. Las celdas de más arriba no se muestran, aunque guarden un número.',
    },
  ],
};
