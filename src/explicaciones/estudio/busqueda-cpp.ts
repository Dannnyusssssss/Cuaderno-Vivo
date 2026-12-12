// Estudio de Busqueda.cpp (ejercicio busqueda, Unidad 2.3): la secuencial, la
// binaria iterativa y la recursiva, cada una partida en los pasos de su receta.
// La teoría de 2.3.1 y 2.3.2 enlaza las líneas de su método. Cada línea guarda
// su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_BUSQUEDA_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-3-busqueda/busqueda',
  archivo: 'Busqueda.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "Busqueda.h"' }],
      tipo: 'directiva',
      corta:
        'Trae la declaración de la clase. No hace falta `<iostream>`: los métodos no muestran nada, solo devuelven una posición.',
    },
    {
      lineas: [
        { n: 3, texto: 'int Busqueda::secuencial(const int* a, int n, int x) const {' },
        { n: 8, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Busca `x` en el arreglo `a` de `n` elementos. Devuelve la posición donde lo encuentra o `-1` si no está.',
      mas: {
        porque:
          'Como `Ordenamiento` en la 2.1, la clase no guarda datos: trabaja sobre el arreglo que le pasen. Por eso el método es `const` y recibe `const int* a`: mira las celdas sin cambiarlas.',
        memoria:
          '`a` es la dirección de la primera celda del arreglo de quien llama: no se copia nada. Solo viven en la pila del método `n`, `x` e `i`.',
      },
    },
    {
      lineas: [{ n: 4, texto: '    for (int i = 0; i < n; i++)' }],
      tipo: 'sentencia',
      corta: 'Recorre las posiciones de la 0 a la `n - 1`, una por una, de izquierda a derecha.',
    },
    {
      lineas: [
        { n: 5, texto: '        if (*(a + i) == x) // a[i] == x' },
        { n: 6, texto: '            return i;' },
      ],
      tipo: 'sentencia',
      corta:
        'Compara el elemento de la posición `i` con el valor buscado. Si son iguales, lo encontró y sale devolviendo `i`.',
      mas: {
        como: '`return` termina el método en ese momento: las celdas que quedan a la derecha ni se miran. Por eso, con repetidos, devuelve la primera aparición.',
      },
    },
    {
      lineas: [{ n: 7, texto: '    return -1;' }],
      tipo: 'sentencia',
      corta:
        'Devuelve `-1`: por convención significa «no está» (no existe la posición -1). Va después del ciclo: solo se llega aquí si ningún elemento coincidió.',
      mas: {
        error:
          'Dentro del ciclo, en un `else`, la función se rinde en el primer elemento distinto: con 4 9 2 7 1 y x = 7 devuelve -1 al mirar el 4.',
      },
    },
    {
      lineas: [
        { n: 10, texto: 'int Busqueda::binaria(const int* a, int n, int x) const {' },
        { n: 22, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Búsqueda binaria iterativa (con ciclo). El arreglo `a` debe estar ordenado de menor a mayor.',
      mas: {
        porque:
          'Con el arreglo ordenado, una sola comparación con el del medio dice en qué mitad puede estar `x`: la otra se descarta entera. Sin orden, esa conclusión es falsa y puede devolver -1 aunque `x` esté.',
      },
    },
    {
      lineas: [{ n: 11, texto: '    int izq = 0, der = n - 1;' }],
      tipo: 'sentencia',
      corta:
        '`izq` y `der` marcan el tramo donde todavía puede estar `x`. Al inicio es todo el arreglo: de 0 a `n - 1`.',
    },
    {
      lineas: [
        { n: 12, texto: '    while (izq <= der) {' },
        { n: 20, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Repite mientras quede tramo donde buscar, de `izq` a `der`.',
      mas: {
        como: 'Cada vuelta compara una vez con el del medio y deja el tramo en la mitad o menos. Con 7 elementos hace a lo sumo 3 vueltas; con 1.000.000, unas 20.',
      },
    },
    {
      lineas: [{ n: 13, texto: '        int med = (izq + der) / 2;' }],
      tipo: 'sentencia',
      corta:
        'Posición del medio del tramo actual, con división entera: (0 + 6) / 2 = 3 y (4 + 5) / 2 = 4.',
      mas: {
        error:
          'Calculado una sola vez, antes del ciclo, `med` no cambia: se compara siempre la misma celda. Va como primera línea dentro del ciclo, porque cada vuelta tiene su tramo.',
      },
    },
    {
      lineas: [
        { n: 14, texto: '        if (*(a + med) == x) // a[med] == x' },
        { n: 15, texto: '            return med;' },
      ],
      tipo: 'sentencia',
      corta:
        'Compara el elemento del medio con lo que se busca. Si es igual, lo encontró: devuelve `med`.',
    },
    {
      lineas: [
        { n: 16, texto: '        if (*(a + med) < x) // a[med] < x' },
        { n: 17, texto: '            izq = med + 1;' },
      ],
      tipo: 'sentencia',
      corta:
        'Si el del medio es menor que `x`, `x` solo puede estar a la derecha: descarta la mitad izquierda y el propio `med`, que ya se comparó.',
      mas: {
        error:
          'Sin el `+ 1`, el ciclo puede no terminar: con 2 5 y x = 9, `izq` = 0, `der` = 1, `med` = 0 e `izq = med` vuelve a dejar 0. El tramo nunca se achica.',
      },
    },
    {
      lineas: [
        { n: 18, texto: '        else' },
        { n: 19, texto: '            der = med - 1;' },
      ],
      tipo: 'sentencia',
      corta:
        'Si no fue igual ni menor, es mayor: `x` solo puede estar a la izquierda. Descarta la mitad derecha y el propio `med`.',
      mas: {
        error:
          'El `- 1` también es obligatorio: sin él, `der` puede quedarse en `med` y el tramo no se achica.',
      },
    },
    {
      lineas: [{ n: 21, texto: '    return -1;' }],
      tipo: 'sentencia',
      corta: 'El ciclo terminó: el tramo se vació sin encontrarlo. Devuelve `-1`, «no está».',
    },
    {
      lineas: [
        { n: 24, texto: 'int Busqueda::binariaRec(const int* a, int izq, int der, int x) const {' },
        { n: 33, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'La misma búsqueda pero recursiva: en vez de ciclo, el método se llama a sí mismo con el tramo más pequeño.',
      mas: {
        como: 'Recibe el tramo como parámetros, `izq` y `der`: la primera llamada, desde `main`, es `b.binariaRec(a, 0, n - 1, x)`, con todo el arreglo. Cada llamada hace lo que haría una vuelta del ciclo.',
        memoria:
          'Cada llamada ocupa su propio marco en la pila, con sus `izq`, `der` y `med`: a lo sumo unas log₂ n a la vez, O(log n). La iterativa usa O(1).',
      },
    },
    {
      lineas: [
        { n: 25, texto: '    if (izq > der)' },
        { n: 26, texto: '        return -1;' },
      ],
      tipo: 'sentencia',
      corta:
        'Caso base: el tramo está vacío, `x` no está. Sin caso base la recursión nunca terminaría.',
    },
    {
      lineas: [{ n: 27, texto: '    int med = (izq + der) / 2;' }],
      tipo: 'sentencia',
      corta: 'Posición del medio del tramo que recibió esta llamada.',
    },
    {
      lineas: [
        { n: 28, texto: '    if (*(a + med) == x) // a[med] == x' },
        { n: 29, texto: '        return med;' },
      ],
      tipo: 'sentencia',
      corta: 'Otro caso base: lo encontró y devuelve la posición.',
    },
    {
      lineas: [
        { n: 30, texto: '    if (*(a + med) < x) // a[med] < x' },
        { n: 31, texto: '        return binariaRec(a, med + 1, der, x);' },
      ],
      tipo: 'sentencia',
      corta:
        'Si el del medio es menor, sigue buscando solo en la mitad derecha (de `med + 1` a `der`) y devuelve lo que encuentre.',
      mas: {
        error:
          'Sin el `return` delante, el resultado de la llamada se descarta y el método sigue con la línea 32: busca también en la mitad izquierda y devuelve lo de ahí. Con 2 5 8 12 16 23 38 y x = 23 devuelve -1.',
      },
    },
    {
      lineas: [{ n: 32, texto: '    return binariaRec(a, izq, med - 1, x);' }],
      tipo: 'sentencia',
      corta:
        'Si no, sigue buscando solo en la mitad izquierda (de `izq` a `med - 1`) y devuelve lo que encuentre.',
      mas: {
        como: 'Lo que devuelve la última llamada (una posición o -1) sube sin cambios por todas las anteriores hasta `main`.',
      },
    },
  ],
};
