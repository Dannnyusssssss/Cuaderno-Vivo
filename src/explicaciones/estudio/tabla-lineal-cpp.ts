// Estudio de TablaLineal.cpp (ejercicio tabla-hash, Unidad 2.3): la tabla hash
// con sondeo lineal, partida en los pasos de su receta. La teoría de 2.3.3
// enlaza sus líneas. Cada línea guarda su texto: si el archivo cambia, el build
// se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_TABLA_LINEAL_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/2-3-busqueda/tabla-hash',
  archivo: 'TablaLineal.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "TablaLineal.h"' },
        { n: 2, texto: '#include <iostream>' },
      ],
      tipo: 'directiva',
      corta: 'La declaración de la clase y `<iostream>` para `cout` en `mostrar`.',
    },
    {
      lineas: [{ n: 4, texto: 'using namespace std;' }],
      tipo: 'directiva',
      corta: 'Permite escribir `cout` y `endl` sin `std::` delante.',
    },
    {
      lineas: [
        { n: 6, texto: 'TablaLineal::TablaLineal(int tam) {' },
        { n: 11, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'Constructor: recibe el tamaño de la tabla y deja todas las casillas libres.',
    },
    {
      lineas: [{ n: 7, texto: '    m = tam;' }],
      tipo: 'sentencia',
      corta: 'Guarda el tamaño.',
    },
    {
      lineas: [{ n: 8, texto: '    tabla = new int[m];' }],
      tipo: 'sentencia',
      corta:
        'Reserva `m` enteros en el heap: las claves van directamente en el arreglo, sin nodos.',
    },
    {
      lineas: [
        { n: 9, texto: '    for (int i = 0; i < m; i++)' },
        { n: 10, texto: '        *(tabla + i) = -1; // tabla[i] = -1;' },
      ],
      tipo: 'sentencia',
      corta: 'Marca cada casilla como vacía con -1 (por eso solo sirve para claves no negativas).',
      mas: {
        porque:
          'Un `int` siempre tiene algún valor: hace falta uno que ninguna clave pueda tener para decir «libre». Como las claves son >= 0, -1 sirve.',
      },
    },
    {
      lineas: [
        { n: 13, texto: 'TablaLineal::~TablaLineal() {' },
        { n: 15, texto: '}' },
      ],
      tipo: 'destructor',
      corta: 'Destructor: libera el arreglo.',
    },
    {
      lineas: [{ n: 14, texto: '    delete[] tabla;' }],
      tipo: 'sentencia',
      corta: 'Con `delete[]`, porque se creó con `new[]`. No hay nodos que recorrer.',
    },
    {
      lineas: [
        { n: 17, texto: 'int TablaLineal::hash(int x) const {' },
        { n: 19, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Función hash privada, la misma que la de `TablaHash`.',
    },
    {
      lineas: [{ n: 18, texto: '    return x % m;' }],
      tipo: 'sentencia',
      corta: 'El residuo de dividir la clave entre `m`: una casilla entre 0 y `m - 1`.',
    },
    {
      lineas: [
        { n: 21, texto: 'bool TablaLineal::insertar(int x) {' },
        { n: 31, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Guarda `x` en su casilla o en la siguiente libre. Devuelve `false` si la tabla está llena.',
      mas: {
        como: 'Como en el encadenamiento, no revisa si la clave ya estaba: una repetida ocupa otra casilla.',
      },
    },
    {
      lineas: [{ n: 22, texto: '    int pos = hash(x);' }],
      tipo: 'sentencia',
      corta: 'Calcula la casilla que le corresponde a `x`: la primera que se prueba.',
    },
    {
      lineas: [
        { n: 23, texto: '    for (int k = 0; k < m; k++) {' },
        { n: 29, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Como máximo se prueban `m` casillas. Así, con la tabla llena, el ciclo termina en vez de repetirse para siempre.',
      mas: {
        error:
          'Con `while (*(tabla + pos) != -1)` sin tope, la tabla llena nunca deja de dar vueltas: con 0 5 10 15 20 25 y m = 5, el 25 no encuentra casilla y el programa no termina.',
      },
    },
    {
      lineas: [
        { n: 24, texto: '        if (*(tabla + pos) == -1) { // tabla[pos] == -1' },
        { n: 25, texto: '            *(tabla + pos) = x; // tabla[pos] = x;' },
        { n: 26, texto: '            return true;' },
        { n: 27, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Si la casilla está vacía, guarda la clave ahí y devuelve `true`: se logró guardar.',
    },
    {
      lineas: [{ n: 28, texto: '        pos = (pos + 1) % m;' }],
      tipo: 'sentencia',
      corta:
        'Si estaba ocupada, pasa a la casilla siguiente. El `% m` hace que después de la última se vuelva a la casilla 0.',
      mas: {
        error:
          'Con `pos = pos + 1`, después de la casilla `m - 1` se prueba `tabla[m]`, una celda fuera del arreglo.',
      },
    },
    {
      lineas: [{ n: 30, texto: '    return false;' }],
      tipo: 'sentencia',
      corta:
        'Probó las `m` casillas y todas estaban ocupadas: la tabla está llena, devuelve `false`.',
    },
    {
      lineas: [
        { n: 33, texto: 'int TablaLineal::buscar(int x) const {' },
        { n: 43, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Devuelve la posición donde está `x`, o -1 si no está. Sigue la misma ruta que siguió al insertarla.',
    },
    {
      lineas: [{ n: 34, texto: '    int pos = hash(x);' }],
      tipo: 'sentencia',
      corta: 'Empieza en la misma casilla que usó `insertar`.',
    },
    {
      lineas: [
        { n: 35, texto: '    for (int k = 0; k < m; k++) {' },
        { n: 41, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Como al insertar, a lo sumo `m` pruebas.',
    },
    {
      lineas: [
        { n: 36, texto: '        if (*(tabla + pos) == -1) // tabla[pos] == -1' },
        { n: 37, texto: '            return -1;' },
      ],
      tipo: 'sentencia',
      corta:
        'Si llega a una casilla vacía, la ruta terminó: `x` no está (si estuviera, se habría guardado antes de esta casilla vacía).',
    },
    {
      lineas: [
        { n: 38, texto: '        if (*(tabla + pos) == x) // tabla[pos] == x' },
        { n: 39, texto: '            return pos;' },
      ],
      tipo: 'sentencia',
      corta: 'Si la casilla tiene la clave buscada, devuelve su posición.',
      mas: {
        error:
          'Buscar solo en `hash(x)` no basta: una clave que chocó quedó más adelante. En el «Ejemplo de clase» con m = 7, el 22 da 1, pero está en la casilla 3.',
      },
    },
    {
      lineas: [{ n: 40, texto: '        pos = (pos + 1) % m;' }],
      tipo: 'sentencia',
      corta: 'Ocupada por otra clave: prueba la siguiente, dando la vuelta con `% m`.',
    },
    {
      lineas: [{ n: 42, texto: '    return -1;' }],
      tipo: 'sentencia',
      corta: 'Recorrió toda la tabla (llena) sin encontrarla: devuelve -1.',
    },
    {
      lineas: [
        { n: 45, texto: 'void TablaLineal::mostrar() const {' },
        { n: 54, texto: '}' },
      ],
      tipo: 'metodo',
      corta: 'Muestra cada casilla con su clave, o un guion si está libre.',
    },
    {
      lineas: [
        { n: 46, texto: '    for (int i = 0; i < m; i++) {' },
        { n: 53, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Una línea por casilla, de la 0 a la `m - 1`.',
    },
    {
      lineas: [{ n: 47, texto: '        cout << i << ": ";' }],
      tipo: 'sentencia',
      corta: 'Muestra el número de casilla.',
    },
    {
      lineas: [
        { n: 48, texto: '        if (*(tabla + i) == -1) // tabla[i] == -1' },
        { n: 49, texto: '            cout << "-";' },
        { n: 50, texto: '        else' },
        { n: 51, texto: '            cout << *(tabla + i); // tabla[i]' },
      ],
      tipo: 'sentencia',
      corta: 'Si la casilla está vacía, muestra un guion; si no, la clave que contiene.',
    },
    {
      lineas: [{ n: 52, texto: '        cout << endl;' }],
      tipo: 'sentencia',
      corta: 'Termina la línea de esa casilla.',
    },
  ],
};
