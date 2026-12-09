// Estudio de ColaCircular.cpp (ejercicio cola-estatica, Unidad 1.5.1): encolar y
// desencolar avanzan con (indice + 1) % MAX_CIRCULAR, y cantidad decide si la
// cola está vacía o llena. Cada línea guarda su texto: si el archivo cambia, el
// build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_COLA_CIRCULAR_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-5-colas/cola-estatica',
  archivo: 'ColaCircular.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include "ColaCircular.h"' },
        { n: 4, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta: '`cout` para `mostrar` y la declaración de la clase.',
    },
    {
      lineas: [
        { n: 6, texto: 'ColaCircular::ColaCircular() {' },
        { n: 7, texto: '    frente = 0;' },
        { n: 8, texto: '    fin = -1;' },
        { n: 9, texto: '    cantidad = 0;' },
        { n: 10, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'La cola vacía: el primero que entre irá a la celda 0, que es la de `frente`. No hace falta limpiar el arreglo.',
    },
    {
      lineas: [
        { n: 12, texto: 'bool ColaCircular::estaVacia() const {' },
        { n: 13, texto: '    return cantidad == 0;' },
        { n: 14, texto: '}' },
        { n: 16, texto: 'bool ColaCircular::estaLlena() const {' },
        { n: 17, texto: '    return cantidad == MAX_CIRCULAR;' },
        { n: 18, texto: '}' },
      ],
      tipo: 'metodos',
      corta:
        'Vacía con 0 datos, llena con 5. Las dos preguntas miran `cantidad`, nunca los índices.',
      mas: {
        error:
          'Comparar `frente` con `fin` no sirve: con la cola vacía y con la llena, `fin` queda justo detrás de `frente` y la pregunta daría lo mismo en los dos casos.',
      },
    },
    {
      lineas: [
        { n: 20, texto: 'int ColaCircular::getCantidad() const {' },
        { n: 21, texto: '    return cantidad;' },
        { n: 22, texto: '}' },
        { n: 24, texto: 'int ColaCircular::getFrente() const {' },
        { n: 25, texto: '    return frente;' },
        { n: 26, texto: '}' },
        { n: 28, texto: 'int ColaCircular::getFin() const {' },
        { n: 29, texto: '    return fin;' },
        { n: 30, texto: '}' },
      ],
      tipo: 'metodos',
      corta: 'Getters `const`: devuelven el atributo sin cambiar nada.',
    },
    {
      lineas: [
        { n: 32, texto: 'bool ColaCircular::encolar(int valor) {' },
        { n: 41, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Mira si hay lugar, avanza `fin` dando la vuelta, escribe y cuenta uno más.',
    },
    {
      lineas: [
        { n: 33, texto: '    if (estaLlena()) {' },
        { n: 34, texto: '        return false;' },
        { n: 35, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Con las 5 celdas ocupadas no entra: `false` antes de tocar `fin`.',
    },
    {
      lineas: [{ n: 37, texto: '    fin = (fin + 1) % MAX_CIRCULAR;' }],
      tipo: 'sentencia',
      corta:
        '`fin` pasa a la celda siguiente; el resto de dividir entre 5 hace que después de la 4 venga la 0. Desde -1 da 0.',
      mas: {
        como: 'Con `fin` en 4: (4 + 1) % 5 = 5 % 5 = 0. Con `fin` en 2: 3 % 5 = 3. El módulo solo cambia algo al pasar de la última celda.',
        error:
          'Con `fin++` en vez del módulo, después de la 4 `fin` vale 5 y la línea siguiente escribe fuera del arreglo. Lo ves en «¿Y si avanzo fin sin el módulo?».',
      },
    },
    {
      lineas: [{ n: 38, texto: '    *(datos + fin) = valor; // datos[fin] = valor;' }],
      tipo: 'sentencia',
      corta: 'El dato va a la celda de `fin`, que puede ser una que quedó libre adelante.',
    },
    {
      lineas: [
        { n: 39, texto: '    cantidad++;' },
        { n: 40, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Un dato más, y entró.',
    },
    {
      lineas: [
        { n: 43, texto: 'bool ColaCircular::desencolar(int& valor) {' },
        { n: 51, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Da el dato del frente, avanza `frente` dando la vuelta y cuenta uno menos.',
    },
    {
      lineas: [
        { n: 44, texto: '    if (estaVacia()) {' },
        { n: 45, texto: '        return false;' },
        { n: 46, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Sin datos no hay nada que dar: `false` y nada cambia.',
    },
    {
      lineas: [{ n: 47, texto: '    valor = *(datos + frente); // valor = datos[frente];' }],
      tipo: 'sentencia',
      corta: 'El primero que entró pasa a `valor`, la variable de quien llamó.',
    },
    {
      lineas: [{ n: 48, texto: '    frente = (frente + 1) % MAX_CIRCULAR;' }],
      tipo: 'sentencia',
      corta:
        '`frente` avanza con el mismo módulo que `fin`. La celda que deja no se borra: queda fuera de la cola y el próximo `encolar` que llegue ahí la pisa.',
    },
    {
      lineas: [
        { n: 49, texto: '    cantidad--;' },
        { n: 50, texto: '    return true;' },
      ],
      tipo: 'sentencia',
      corta: 'Un dato menos, y salió bien.',
    },
    {
      lineas: [
        { n: 53, texto: 'bool ColaCircular::verFrente(int& valor) const {' },
        { n: 54, texto: '    if (estaVacia()) {' },
        { n: 55, texto: '        return false;' },
        { n: 56, texto: '    }' },
        { n: 57, texto: '    valor = *(datos + frente); // valor = datos[frente];' },
        { n: 58, texto: '    return true;' },
        { n: 59, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Mira el primero sin quitarlo: lee la celda de `frente` y no mueve nada.',
    },
    {
      lineas: [
        { n: 61, texto: 'void ColaCircular::mostrar() const {' },
        { n: 62, texto: '    if (estaVacia()) {' },
        { n: 63, texto: '        cout << "(vacia)" << endl;' },
        { n: 64, texto: '        return;' },
        { n: 65, texto: '    }' },
        { n: 75, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Escribe del frente al fin; con la cola vacía lo dice y termina.',
    },
    {
      lineas: [
        { n: 66, texto: '    int i = frente;' },
        { n: 67, texto: '    for (int k = 0; k < cantidad; k++) {' },
        { n: 68, texto: '        cout << *(datos + i); // datos[i]' },
        { n: 69, texto: '        if (k < cantidad - 1) {' },
        { n: 70, texto: '            cout << " ";' },
        { n: 71, texto: '        }' },
        { n: 72, texto: '        i = (i + 1) % MAX_CIRCULAR;' },
        { n: 73, texto: '    }' },
        { n: 74, texto: '    cout << endl;' },
      ],
      tipo: 'sentencia',
      corta:
        'Dos variables: `i` recorre las celdas desde `frente` y da la vuelta con el módulo; el `for` da una vuelta por dato de la cola.',
      mas: {
        porque:
          'No se puede recorrer de `frente` a `fin` con `i <= fin`: si la cola dio la vuelta, `fin` es menor que `frente` (por ejemplo, `frente` 3 y `fin` 1) y ese `for` no escribiría nada.',
      },
    },
  ],
};
