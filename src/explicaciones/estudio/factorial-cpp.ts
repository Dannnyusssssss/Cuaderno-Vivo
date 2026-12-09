// Estudio de Factorial.cpp (ejercicio factorial-pila, Unidad 1.4.4): la misma
// cuenta con la pila de llamadas y con una pila explícita. Cada línea guarda su
// texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_FACTORIAL_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-4-pilas/factorial-pila',
  archivo: 'Factorial.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "Factorial.h"' },
        { n: 2, texto: '#include "PilaEstatica.h"' },
      ],
      tipo: 'directiva',
      corta: 'Las dos funciones y la `PilaEstatica` de 1.4.1, que `factorialConPila` usa.',
    },
    {
      lineas: [
        { n: 4, texto: 'int factorialRecursivo(int n) {' },
        { n: 14, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'El factorial de 1.2: se llama a sí misma con `n - 1` hasta el caso base.',
    },
    {
      lineas: [
        { n: 5, texto: '    if (n < 0 || n > MAX_N) {' },
        { n: 6, texto: '        return -1;' },
        { n: 7, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Fuera de 0 a 6, -1. El tope es el mismo en las dos funciones para poder comparar sus resultados.',
    },
    {
      lineas: [
        { n: 9, texto: '    if (n <= 1) {' },
        { n: 10, texto: '        return 1;' },
        { n: 11, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El caso base: 0! y 1! valen 1. Aquí la pila de llamadas deja de crecer.',
    },
    {
      lineas: [{ n: 13, texto: '    return n * factorialRecursivo(n - 1);' }],
      tipo: 'sentencia',
      corta:
        'La llamada espera con su `n` guardado en su marco. Al volver la de `n - 1`, multiplica: la cuenta se hace en la subida.',
      mas: {
        memoria:
          'Cada llamada apila un marco con su propio `n`: con n = 3 hay tres marcos a la vez. Esa pila la maneja el programa sin que la escribas; `factorialConPila` la escribe a mano.',
      },
    },
    {
      lineas: [
        { n: 16, texto: 'int factorialConPila(int n) {' },
        { n: 34, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'El mismo factorial sin recursión: lo que guardaba cada marco (su `n`) va a una pila explícita.',
    },
    {
      lineas: [
        { n: 17, texto: '    if (n < 0 || n > MAX_N) {' },
        { n: 18, texto: '        return -1;' },
        { n: 19, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'El mismo rango. `MAX_N` es `MAX_PILA + 1`: se apilan n, n - 1, …, 2, a lo sumo 5 números.',
    },
    {
      lineas: [{ n: 20, texto: '    PilaEstatica pila;' }],
      tipo: 'sentencia',
      corta:
        'La pila explícita, un objeto local: su arreglo de 5 enteros está en el marco de `factorialConPila`.',
    },
    {
      lineas: [
        { n: 23, texto: '    while (n > 1) {' },
        { n: 24, texto: '        pila.apilar(n);' },
        { n: 25, texto: '        n--;' },
        { n: 26, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'La bajada: apila n, n - 1, …, 2, como cada llamada recursiva apilaba su marco. El caso base es la condición del `while`.',
      mas: {
        como: 'El 1 no se apila: multiplicar por 1 no cambia nada. Por eso con n = 6 se apilan 6, 5, 4, 3 y 2 y caben justo en los 5 lugares.',
      },
    },
    {
      lineas: [
        { n: 28, texto: '    int resultado = 1;' },
        { n: 29, texto: '    int valor = 0;' },
      ],
      tipo: 'sentencia',
      corta:
        '`resultado` empieza en 1, el valor del caso base; `valor` recibe cada número que sale de la pila.',
    },
    {
      lineas: [
        { n: 30, texto: '    while (pila.desapilar(valor)) {' },
        { n: 31, texto: '        resultado = resultado * valor;' },
        { n: 32, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'La subida: sale primero el último que entró y se multiplica en `resultado`, en orden inverso a la bajada, como los marcos al volver.',
      mas: {
        como: '`desapilar` devuelve `false` con la pila vacía: el `while` termina solo. Con n = 0 o 1 no se apiló nada y `resultado` queda en 1.',
      },
    },
    {
      lineas: [{ n: 33, texto: '    return resultado;' }],
      tipo: 'sentencia',
      corta:
        'El factorial. La pila local se destruye al salir; como es estática, no hay nada que liberar.',
    },
  ],
};
