// Estudio de ListaSimple.h (ejercicio lista-simple, Unidad 1.3). La lista solo
// guarda la dirección del primer nodo y cuántos hay: todo lo demás está en los
// nodos del heap. Cada línea guarda su texto: si el archivo cambia, el build se
// detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_LISTA_SIMPLE_H: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-3-listas/lista-simple',
  archivo: 'ListaSimple.h',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#ifndef LISTASIMPLE_H' },
        { n: 2, texto: '#define LISTASIMPLE_H' },
        { n: 43, texto: '#endif' },
      ],
      tipo: 'directiva',
      corta:
        'La guarda de inclusión: si `ListaSimple.h` se incluye dos veces, la segunda se salta y la clase no se declara dos veces.',
      mas: {
        como: 'La primera vez, `LISTASIMPLE_H` no existe: se define y se lee todo hasta `#endif`. La segunda vez ya existe y el preprocesador salta todo el bloque.',
      },
    },
    {
      lineas: [{ n: 4, texto: '#include "Nodo.h"' }],
      tipo: 'directiva',
      corta:
        'La lista usa `Nodo*`: para nombrarlo, el compilador necesita conocer la clase `Nodo` antes. Es el mismo `Nodo` de la Unidad 0.',
      mas: {
        porque:
          'Una lista enlazada es una clase que administra nodos. El nodo (un dato y `sig`) y la lista (dónde empieza y cuántos hay) son dos clases distintas, cada una con su `.h` y su `.cpp`.',
      },
    },
    {
      lineas: [
        { n: 7, texto: 'class ListaSimple {' },
        { n: 41, texto: '};' },
      ],
      tipo: 'clase',
      corta:
        'La clase de la lista simple. Fíjate en el punto y coma después de la llave: cierra la declaración.',
      mas: {
        memoria:
          'Un objeto `ListaSimple` es chico: un puntero y un `int`. Los nodos no están dentro del objeto: viven en el heap y el objeto solo sabe dónde empieza la cadena.',
      },
    },
    {
      lineas: [{ n: 8, texto: 'private:' }],
      tipo: 'visibilidad',
      corta:
        'Los atributos son privados: nadie de afuera puede cambiar `primero` a mano y romper la cadena. Solo los métodos de la lista re-enlazan.',
    },
    {
      lineas: [{ n: 9, texto: '    Nodo* primero;' }],
      tipo: 'atributo',
      corta:
        '`primero` guarda la dirección del primer nodo, o `NULL` si la lista está vacía. Es la única puerta de entrada a la cadena.',
      mas: {
        porque:
          'Cada nodo sabe dónde está el siguiente, pero nadie sabe dónde está el primero salvo este puntero. Por eso se lo llama la cabeza de la lista.',
        memoria:
          '`primero` vive dentro del objeto lista (en la pila, si la lista es una variable de `main`); los nodos, en el heap. La flecha va de la pila al heap.',
        error:
          'Pisar `primero` sin guardar antes su dirección: el primer nodo y todos los que siguen quedan sin nadie que llegue a ellos. Es una fuga de toda la lista.',
      },
    },
    {
      lineas: [{ n: 10, texto: '    int cantidad;' }],
      tipo: 'atributo',
      corta:
        '`cantidad` cuenta los nodos. Con ella, `insertarEnPosicion` sabe si una posición existe sin recorrer la lista.',
      mas: {
        error:
          'Cada método que agrega un nodo suma 1 y cada uno que lo quita resta 1. Si uno se olvida, `cantidad` deja de coincidir con la cadena y las posiciones válidas quedan mal.',
      },
    },
    {
      lineas: [{ n: 12, texto: 'public:' }],
      tipo: 'visibilidad',
      corta:
        'Desde aquí, la interfaz: lo que `main` puede pedirle a la lista. Insertar, eliminar, buscar y mostrar, sin tocar un puntero.',
    },
    {
      lineas: [{ n: 14, texto: '    ListaSimple();' }],
      tipo: 'constructor',
      corta: 'El constructor deja la lista vacía: `primero` en `NULL` y `cantidad` en 0.',
    },
    {
      lineas: [{ n: 16, texto: '    ~ListaSimple();' }],
      tipo: 'destructor',
      corta:
        'El destructor libera todos los nodos. Sin él, al salir de `main` el objeto desaparece pero los nodos quedan en el heap.',
      mas: {
        memoria:
          'El objeto lista sale de la pila solo; los nodos se crearon con `new` y no se van solos. El destructor recorre la cadena y hace un `delete` por nodo.',
      },
    },
    {
      lineas: [
        { n: 18, texto: '    bool estaVacia() const;' },
        { n: 20, texto: '    int getCantidad() const;' },
      ],
      tipo: 'metodos',
      corta:
        'Dos consultas: si la lista está vacía y cuántos nodos tiene. Llevan `const` porque no cambian nada.',
    },
    {
      lineas: [
        { n: 22, texto: '    void insertarInicio(int valor);' },
        { n: 24, texto: '    void insertarFinal(int valor);' },
        { n: 26, texto: '    void insertarOrdenado(int valor);' },
        { n: 28, texto: '    bool insertarEnPosicion(int posicion, int valor);' },
      ],
      tipo: 'metodos',
      corta:
        'Las cuatro formas de insertar. Reciben el número, no un nodo: la lista crea el nodo con `new` y es dueña de él.',
      mas: {
        porque:
          '`insertarEnPosicion` devuelve `bool` porque puede fallar (una posición que no existe). Las otras tres siempre pueden insertar.',
        como: 'Posición 0 es el primero. Con 3 nodos, las posiciones válidas para insertar son de 0 a 3: la 3 es después del último.',
      },
    },
    {
      lineas: [
        { n: 30, texto: '    bool eliminarInicio();' },
        { n: 32, texto: '    bool eliminarFinal();' },
        { n: 34, texto: '    bool eliminar(int valor);' },
      ],
      tipo: 'metodos',
      corta:
        'Las tres formas de eliminar. Devuelven `false` si no había qué quitar: la lista vacía o un valor que no está.',
    },
    {
      lineas: [
        { n: 36, texto: '    int buscar(int valor) const;' },
        { n: 38, texto: '    void mostrar() const;' },
      ],
      tipo: 'metodos',
      corta:
        'Recorren sin cambiar nada (`const`): `buscar` devuelve la posición o -1 y `mostrar` escribe `5 -> 8 -> 3 -> NULL`.',
    },
    {
      lineas: [{ n: 40, texto: '    void vaciar();' }],
      tipo: 'metodo',
      corta:
        '`vaciar` libera todos los nodos y deja la lista como recién creada. El destructor lo reutiliza.',
    },
  ],
};
