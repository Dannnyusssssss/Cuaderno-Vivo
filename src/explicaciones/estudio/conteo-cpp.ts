// Estudio de Conteo.cpp (ejercicio conteo, Unidad 3.2): cinco funciones libres
// que cuentan en `ops` cuántas veces corre el cuerpo de su ciclo. La teoría de
// 3.2.2 enlaza el ciclo de cada una. Cada línea guarda su texto: si el archivo
// cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_CONTEO_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/3-2-analisis/conteo',
  archivo: 'Conteo.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "Conteo.h"' }],
      tipo: 'directiva',
      corta:
        'Trae las declaraciones de las cinco funciones. No hace falta `<iostream>`: ninguna muestra nada, solo devuelven su cuenta.',
    },
    {
      lineas: [
        { n: 3, texto: 'int lineal(int n) {' },
        { n: 9, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Una función libre, sin clase: recibe el tamaño `n` y devuelve cuántas veces corrió el cuerpo de su ciclo.',
      mas: {
        porque:
          'Contar a mano y contar con el programa tienen que dar lo mismo. Si tu T(n) dice n y el programa dice otra cosa, uno de los dos está mal.',
      },
    },
    {
      lineas: [{ n: 4, texto: '    int ops = 0;' }],
      tipo: 'sentencia',
      corta: 'El contador empieza en 0: todavía no corrió ninguna vuelta.',
    },
    {
      lineas: [
        { n: 5, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 7, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        '`i` toma los valores 0, 1, …, `n - 1`: son `n` vueltas. La comparación `i < n` se evalúa `n + 1` veces: la última da falso y sale.',
      mas: {
        como: 'Con la convención del cuaderno, este `for` cuesta 1 asignación (`i = 0`), `n + 1` comparaciones y `n` incrementos: 2n + 2 operaciones, sin contar el cuerpo.',
      },
    },
    {
      lineas: [{ n: 6, texto: '        ops++;' }],
      tipo: 'sentencia',
      corta:
        'El cuerpo: suma 1 en cada vuelta. Es la operación que más se repite, y la que cuenta el programa.',
    },
    {
      lineas: [{ n: 8, texto: '    return ops;' }],
      tipo: 'sentencia',
      corta: 'Devuelve la cuenta: con `n = 8`, 8.',
    },
    {
      lineas: [
        { n: 11, texto: 'int cuadratica(int n) {' },
        { n: 19, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'Dos ciclos anidados de `n` vueltas cada uno: el cuerpo corre `n · n` veces.',
    },
    {
      lineas: [
        { n: 12, texto: '    int ops = 0;' },
        { n: 18, texto: '    return ops;' },
      ],
      tipo: 'sentencia',
      corta: 'Como en `lineal`: el contador empieza en 0 y se devuelve al final.',
    },
    {
      lineas: [
        { n: 13, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 17, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El ciclo de fuera da `n` vueltas. En cada una, el de dentro empieza de nuevo.',
    },
    {
      lineas: [
        { n: 14, texto: '        for (int j = 0; j < n; j++) {' },
        { n: 16, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'El de dentro da `n` vueltas por cada vuelta de fuera: `n` veces `n`. Es la regla del producto.',
      mas: {
        error:
          'Si el de dentro empezara en `j = i` o terminara en `j < i`, ya no serían `n · n` vueltas sino `n(n − 1)/2` o parecido. Cambian las constantes, pero sigue siendo Θ(n²).',
      },
    },
    {
      lineas: [{ n: 15, texto: '            ops++;' }],
      tipo: 'sentencia',
      corta: 'Corre una vez por cada pareja (`i`, `j`): con `n = 8`, 64 veces.',
    },
    {
      lineas: [
        { n: 21, texto: 'int mitades(int n) {' },
        { n: 27, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Un ciclo que parte `k` a la mitad en cada vuelta, como la binaria con su tramo. Da unas log₂ n vueltas.',
    },
    {
      lineas: [
        { n: 22, texto: '    int ops = 0;' },
        { n: 26, texto: '    return ops;' },
      ],
      tipo: 'sentencia',
      corta: 'El contador, como en las demás.',
    },
    {
      lineas: [
        { n: 23, texto: '    for (int k = n; k > 1; k = k / 2) {' },
        { n: 25, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        '`k` empieza en `n` y se divide entre 2 (división entera) mientras sea mayor que 1. Con `n = 16`: 16, 8, 4, 2, y en 1 sale: 4 vueltas.',
      mas: {
        como: 'Las vueltas son las veces que se puede partir `n` a la mitad antes de llegar a 1: ⌊log₂ n⌋. Duplicar `n` agrega una sola vuelta.',
      },
    },
    {
      lineas: [{ n: 24, texto: '        ops++;' }],
      tipo: 'sentencia',
      corta: 'Una vez por mitad: con `n = 8`, 3 veces; con un millón, 19.',
    },
    {
      lineas: [
        { n: 29, texto: 'int nLogN(int n) {' },
        { n: 38, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'El ciclo de `mitades` dentro de uno de `n` vueltas: `n` veces ⌊log₂ n⌋. Es la forma de la ordenación por mezcla.',
    },
    {
      lineas: [
        { n: 30, texto: '    int ops = 0;' },
        { n: 37, texto: '    return ops;' },
      ],
      tipo: 'sentencia',
      corta: 'El contador, como en las demás.',
    },
    {
      lineas: [
        { n: 31, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 36, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El de fuera: `n` vueltas.',
    },
    {
      lineas: [
        { n: 33, texto: '        for (int k = n; k > 1; k = k / 2) {' },
        { n: 35, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'El de dentro parte `n` a la mitad, no `i`: da siempre las mismas ⌊log₂ n⌋ vueltas, sea cual sea la vuelta de fuera.',
    },
    {
      lineas: [{ n: 34, texto: '            ops++;' }],
      tipo: 'sentencia',
      corta: 'Con `n = 8`: 8 · 3 = 24 veces.',
    },
    {
      lineas: [
        { n: 40, texto: 'int cubica(int n) {' },
        { n: 50, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'Tres ciclos anidados de `n` vueltas: el cuerpo corre `n · n · n` veces.',
    },
    {
      lineas: [
        { n: 41, texto: '    int ops = 0;' },
        { n: 49, texto: '    return ops;' },
      ],
      tipo: 'sentencia',
      corta: 'El contador, como en las demás.',
    },
    {
      lineas: [
        { n: 42, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 43, texto: '        for (int j = 0; j < n; j++) {' },
        { n: 44, texto: '            for (int k = 0; k < n; k++) {' },
        { n: 46, texto: '            }' },
        { n: 47, texto: '        }' },
        { n: 48, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Tres ciclos de `n` vueltas, uno dentro del otro. La regla del producto, dos veces: n · n · n.',
      mas: {
        porque:
          'Por eso `main.cpp` limita `cubica` a `n = 200`: 8 000 000 de vueltas. Con 2000, como `cuadratica`, serían 8 · 10⁹, que no caben en un `int`.',
      },
    },
    {
      lineas: [{ n: 45, texto: '                ops++;' }],
      tipo: 'sentencia',
      corta: 'Con `n = 8`: 512 veces.',
    },
  ],
};
