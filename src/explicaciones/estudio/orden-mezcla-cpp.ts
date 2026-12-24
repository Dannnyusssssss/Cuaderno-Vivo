// Estudio de OrdenMezcla.cpp (ejercicio orden-mezcla, Unidad 3.1): divide y
// vencerás en tres funciones. La teoría de 3.1.3 enlaza sus líneas. Cada línea
// guarda su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_ORDEN_MEZCLA_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/3-1-metodologias/orden-mezcla',
  archivo: 'OrdenMezcla.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "OrdenMezcla.h"' }],
      tipo: 'directiva',
      corta: 'Trae las declaraciones de las tres funciones, que así se pueden llamar entre sí.',
    },
    {
      lineas: [
        { n: 3, texto: 'int ordenarPorMezcla(int* a, int n) {' },
        { n: 10, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'La función que se llama desde fuera: ordena los `n` valores de `a` y devuelve cuántos elementos pasaron por la mezcla.',
    },
    {
      lineas: [
        { n: 5, texto: '    int* aux = new int[n];' },
        { n: 6, texto: '    int mezclados = 0;' },
      ],
      tipo: 'sentencia',
      corta: 'Un solo arreglo auxiliar, del largo de `a`, para todas las mezclas; y el contador.',
      mas: {
        memoria:
          'La memoria extra es Θ(n), por `aux`, más un marco por nivel en la pila: con `n = 8`, 4 marcos de `ordenarTramo` como mucho.',
      },
    },
    {
      lineas: [{ n: 7, texto: '    ordenarTramo(a, aux, 0, n - 1, mezclados);' }],
      tipo: 'sentencia',
      corta: 'El primer tramo es el arreglo entero: de la posición 0 a la `n - 1`.',
    },
    {
      lineas: [
        { n: 8, texto: '    delete[] aux;' },
        { n: 9, texto: '    return mezclados;' },
      ],
      tipo: 'sentencia',
      corta: 'Libera el auxiliar donde lo creó y devuelve la cuenta: 24 con 8 valores.',
    },
    {
      lineas: [
        {
          n: 12,
          texto: 'void ordenarTramo(int* a, int* aux, int inicio, int fin, int& mezclados) {',
        },
        { n: 21, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Divide y vencerás: parte el tramo, ordena cada mitad con la misma función y las une. Los dos límites están incluidos.',
    },
    {
      lineas: [
        { n: 14, texto: '    if (inicio >= fin) {' },
        { n: 15, texto: '        return;' },
        { n: 16, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El caso base: un tramo de un solo elemento ya está ordenado.',
    },
    {
      lineas: [{ n: 17, texto: '    int medio = (inicio + fin) / 2;' }],
      tipo: 'sentencia',
      corta: 'Dividir: la posición del medio, con división entera. No compara ni mueve nada.',
    },
    {
      lineas: [
        { n: 18, texto: '    ordenarTramo(a, aux, inicio, medio, mezclados);' },
        { n: 19, texto: '    ordenarTramo(a, aux, medio + 1, fin, mezclados);' },
      ],
      tipo: 'sentencia',
      corta: 'Vencer: ordena la primera mitad y después la segunda, cada una con su llamada.',
      mas: {
        como: 'La segunda llamada no empieza hasta que la primera terminó del todo, con sus propias mitades. Por eso nunca hay más marcos a la vez que niveles.',
      },
    },
    {
      lineas: [{ n: 20, texto: '    mezclar(a, aux, inicio, medio, fin, mezclados);' }],
      tipo: 'sentencia',
      corta: 'Combinar: une las dos mitades, ya ordenadas. Aquí está todo el trabajo del método.',
    },
    {
      lineas: [
        {
          n: 23,
          texto: 'void mezclar(int* a, int* aux, int inicio, int medio, int fin, int& mezclados) {',
        },
        { n: 39, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'Une en orden dos tramos vecinos de `a`, con ayuda de `aux`.',
      mas: {
        como: 'Cuesta Θ(n) con un tramo de n elementos: un ciclo llena `aux` y otro copia de vuelta.',
      },
    },
    {
      lineas: [
        { n: 24, texto: '    int i = inicio;' },
        { n: 25, texto: '    int j = medio + 1;' },
      ],
      tipo: 'sentencia',
      corta: 'Dos índices para leer el tramo mientras se mezcla: `i` y `j`.',
    },
    {
      lineas: [
        { n: 26, texto: '    for (int k = inicio; k <= fin; k++) {' },
        { n: 35, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: '`k` es la próxima celda libre de `aux`: una vuelta por cada elemento del tramo.',
    },
    {
      lineas: [
        {
          n: 27,
          texto: '        if (j > fin || (i <= medio && *(a + i) <= *(a + j))) { // a[i] <= a[j]',
        },
      ],
      tipo: 'sentencia',
      corta:
        'Toma de la primera mitad si la segunda ya se acabó, o si a la primera le quedan valores y el suyo no es mayor.',
      mas: {
        porque:
          'Con `<=`, si hay empate sale primero el de la izquierda: los iguales conservan su orden. El método es estable.',
      },
    },
    {
      lineas: [
        { n: 28, texto: '            *(aux + k) = *(a + i); // aux[k] = a[i];' },
        { n: 29, texto: '            i++;' },
      ],
      tipo: 'sentencia',
      corta: 'Copia el valor de la primera mitad y avanza en ella.',
    },
    {
      lineas: [
        { n: 30, texto: '        } else {' },
        { n: 31, texto: '            *(aux + k) = *(a + j); // aux[k] = a[j];' },
        { n: 32, texto: '            j++;' },
        { n: 33, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Si no, copia el de la segunda mitad y avanza en ella.',
    },
    {
      lineas: [{ n: 34, texto: '        mezclados++;' }],
      tipo: 'sentencia',
      corta: 'Cuenta un elemento más que pasó por la mezcla, venga de la mitad que venga.',
    },
    {
      lineas: [
        { n: 36, texto: '    for (int k = inicio; k <= fin; k++) {' },
        { n: 37, texto: '        *(a + k) = *(aux + k); // a[k] = aux[k];' },
        { n: 38, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Copia el tramo ya ordenado de vuelta en `a`: la mezcla de arriba lo va a leer ahí.',
    },
  ],
};
