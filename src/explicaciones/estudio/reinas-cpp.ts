// Estudio de Reinas.cpp (ejercicio reinas, Unidad 3.1): vuelta atrás con una reina
// por fila. La teoría de 3.1.5 enlaza sus líneas. Cada línea guarda su texto: si el
// archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_REINAS_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/3-1-metodologias/reinas',
  archivo: 'Reinas.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <cstdlib>' },
        { n: 2, texto: '#include "Reinas.h"' },
        { n: 4, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta:
        'La biblioteca `<cstdlib>`, las declaraciones del ejercicio y el permiso para escribir los nombres de `std` sin `std::`.',
    },
    {
      lineas: [
        { n: 6, texto: 'int contarSoluciones(int n, int* primera, int& llamadas) {' },
        { n: 12, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Prepara la búsqueda, la empieza en la fila 0 y devuelve cuántas soluciones hay. La primera queda en `primera`.',
    },
    {
      lineas: [
        { n: 7, texto: '    int* columna = new int[n];' },
        { n: 8, texto: '    int soluciones = 0;' },
      ],
      tipo: 'sentencia',
      corta:
        'El tablero entero cabe en un arreglo: en la posición `i` va la columna de la reina de la fila `i`. La cuenta empieza en 0.',
      mas: {
        porque:
          'Va una reina por fila, así que no hace falta una tabla de n por n, y dos reinas en la misma fila no se pueden ni escribir.',
      },
    },
    {
      lineas: [
        { n: 9, texto: '    colocar(columna, n, 0, primera, soluciones, llamadas);' },
        { n: 10, texto: '    delete[] columna;' },
        { n: 11, texto: '    return soluciones;' },
      ],
      tipo: 'sentencia',
      corta: 'Busca desde la fila 0. Al terminar, libera el arreglo y devuelve la cuenta.',
    },
    {
      lineas: [
        {
          n: 14,
          texto:
            'void colocar(int* columna, int n, int fila, int* primera, int& soluciones, int& llamadas) {',
        },
        { n: 15, texto: '    llamadas++;' },
        { n: 32, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Un nodo del árbol: las filas de arriba ya tienen su reina y toca poner la de `fila`. Con `n = 4` se llama 17 veces.',
      mas: {
        memoria:
          'Hay un solo arreglo `columna` para toda la búsqueda; cada marco tiene su propia `fila` y su propia `c`, y por eso al volver sigue donde estaba. La pila llega como mucho a `n + 1` marcos de `colocar`.',
      },
    },
    {
      lineas: [
        { n: 16, texto: '    if (fila == n) {' },
        { n: 17, texto: '        soluciones++;' },
        { n: 23, texto: '        return;' },
        { n: 24, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Ya no quedan filas: las n reinas están puestas. Es una solución, se cuenta y se vuelve.',
    },
    {
      lineas: [
        { n: 18, texto: '        if (soluciones == 1) {' },
        { n: 19, texto: '            for (int i = 0; i < n; i++) {' },
        {
          n: 20,
          texto: '                *(primera + i) = *(columna + i); // primera[i] = columna[i];',
        },
        { n: 21, texto: '            }' },
        { n: 22, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'La primera solución se copia aparte, porque `columna` se va a seguir cambiando.',
    },
    {
      lineas: [
        { n: 25, texto: '    for (int c = 0; c < n; c++) {' },
        { n: 31, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Elegir: prueba cada columna para la reina de esta fila.',
    },
    {
      lineas: [
        { n: 26, texto: '        if (esSegura(columna, fila, c)) {' },
        { n: 30, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'La poda: si la atacan, no se baja por ahí. Nada de lo que se ponga en las filas de abajo la salvaría.',
    },
    {
      lineas: [
        { n: 27, texto: '            *(columna + fila) = c; // columna[fila] = c;' },
        {
          n: 28,
          texto: '            colocar(columna, n, fila + 1, primera, soluciones, llamadas);',
        },
      ],
      tipo: 'sentencia',
      corta:
        'Pone la reina y sigue con la fila siguiente. Al volver, la próxima `c` se escribe en la misma celda: así se quita la reina.',
      mas: {
        como: 'Escribir encima deshace la elección porque cada fila tiene su propia celda. Si lo que se cambia no se escribe encima (una marca de columna ocupada, una suma compartida), hay que deshacerlo a mano después de la llamada. `soluciones` y `llamadas` no se deshacen: cuentan todo el recorrido.',
      },
    },
    {
      lineas: [
        { n: 34, texto: 'bool esSegura(int* columna, int fila, int c) {' },
        { n: 44, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        '¿Puede ir la reina de `fila` en la columna `c` sin que la ataque ninguna de las puestas?',
    },
    {
      lineas: [
        { n: 35, texto: '    for (int i = 0; i < fila; i++) {' },
        { n: 42, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Solo mira las filas de arriba: las de abajo todavía no tienen reina.',
    },
    {
      lineas: [
        { n: 36, texto: '        if (*(columna + i) == c) { // columna[i] == c' },
        { n: 37, texto: '            return false;' },
        { n: 38, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Ya hay una reina en esa columna: no puede ir ahí.',
    },
    {
      lineas: [
        {
          n: 39,
          texto:
            '        if (abs(c - *(columna + i)) == fila - i) { // abs(c - columna[i]) == fila - i',
        },
        { n: 40, texto: '            return false;' },
        { n: 41, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Comprueba si la reina de la fila `i` comparte una diagonal con la casilla que se prueba. Si la comparte, no puede ir ahí.',
    },
    {
      lineas: [{ n: 43, texto: '    return true;' }],
      tipo: 'sentencia',
      corta: 'Ninguna de las reinas puestas la ataca.',
    },
  ],
};
