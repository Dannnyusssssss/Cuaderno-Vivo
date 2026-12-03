// Estudio de Nodo.h (ejercicio nodo-cadena). Prototipo del Hito 3.1 C (Parada
// C0): seis tramos que cubren todas las líneas de código del archivo. Cada línea
// guarda su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_NODO_H: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
  archivo: 'Nodo.h',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#ifndef NODO_H' },
        { n: 2, texto: '#define NODO_H' },
        { n: 23, texto: '#endif' },
      ],
      tipo: 'directiva',
      corta:
        'Guarda de inclusión: el contenido de `Nodo.h` se lee una sola vez en cada `.cpp`, aunque llegue a incluirse más de una vez.',
      mas: {
        porque:
          'Cada `.cpp` se compila por separado y puede traer `Nodo.h` por más de un camino: directamente y a través de otro `.h` que también lo incluye. La guarda hace que eso no importe.',
        como: 'La primera vez, `NODO_H` no existe: `#ifndef` deja pasar el archivo y `#define NODO_H` crea el nombre. Si el mismo `.cpp` vuelve a incluir `Nodo.h`, `NODO_H` ya existe y el preprocesador salta todo hasta `#endif`.',
        memoria:
          'Nada de esto llega al programa: lo resuelve el preprocesador antes de compilar. No ocupa memoria ni tiempo al ejecutar.',
        error:
          'Sin la guarda, incluir `Nodo.h` dos veces en el mismo `.cpp` declara la clase dos veces y el compilador se detiene con «redefinition of class Nodo».',
      },
    },
    {
      lineas: [
        { n: 5, texto: 'class Nodo {' },
        { n: 21, texto: '};' },
      ],
      tipo: 'clase',
      corta:
        'Declara la clase `Nodo`, el molde de cada nodo de la cadena. Lo que va entre las llaves es parte de la clase; el `;` después de `}` es obligatorio.',
      mas: {
        como: 'Una clase junta datos (atributos) y operaciones (métodos). En el `.h` solo se declara: qué tiene y qué sabe hacer. Los cuerpos de los métodos están en `Nodo.cpp`.',
        memoria:
          'Declarar la clase no reserva memoria. La memoria aparece al crear un objeto: `Nodo n(5);` lo pone en la pila y `new Nodo(5)`, en el heap. Cada objeto tiene su propio `dato` y su propio `sig`.',
        error:
          'Si falta el `;` después de `}`, el compilador marca un error confuso en la línea siguiente del archivo que incluye el `.h`, no en esta.',
      },
    },
    {
      lineas: [
        { n: 6, texto: 'private:' },
        { n: 7, texto: '    int dato;' },
      ],
      tipo: 'atributo',
      corta:
        '`private:` hace que lo que sigue solo lo usen los métodos de `Nodo`. `dato` es el entero que guarda cada nodo.',
      mas: {
        porque:
          'Si `dato` fuera público, cualquier parte del programa podría cambiarlo sin pasar por la clase. Privado, se lee con `getDato()` y se cambia con `setDato()`: la clase controla su propio estado.',
        memoria:
          'Cada objeto `Nodo` tiene su propio `dato` (un `int`, normalmente 4 bytes) dentro de su bloque de memoria.',
        error:
          'Escribir `n.dato` desde `main` no compila: el compilador avisa de que `dato` es privado. Desde afuera se usa `n.getDato()`.',
      },
    },
    {
      lineas: [{ n: 8, texto: '    Nodo* sig;' }],
      tipo: 'atributo',
      corta:
        '`sig` guarda la dirección del siguiente nodo, no un nodo entero. Vale `NULL` cuando este nodo es el último de la cadena.',
      mas: {
        porque:
          'Una clase no puede contener un objeto de sí misma (no tendría fin), pero sí un puntero a otro objeto de su tipo. Así se enlazan tantos nodos como haga falta sin saber cuántos serán.',
        como: 'Para pasar al siguiente se sigue la dirección: `aux = aux->getSig();`. Cuando `getSig()` devuelve `NULL`, ya no hay más nodos.',
        memoria:
          '`sig` ocupa lo que ocupa una dirección (8 bytes en un sistema de 64 bits) dentro de su nodo. El nodo al que apunta es otro bloque, creado con `new` en el heap.',
        error:
          'Un puntero sin valor inicial guarda basura: recorrer la cadena seguiría una dirección inválida y el programa fallaría. Por eso el constructor deja `sig` en `NULL`.',
      },
    },
    {
      lineas: [
        { n: 10, texto: 'public:' },
        { n: 12, texto: '    Nodo(int valor);' },
      ],
      tipo: 'constructor',
      corta:
        '`public:` abre lo que se usa desde afuera. Lo primero es el constructor `Nodo(int valor)`, que corre al crear cada nodo.',
      mas: {
        como: 'El constructor se llama como la clase y no devuelve nada. En `Nodo.cpp` copia `valor` en `dato` y deja `sig` en `NULL`.',
        memoria:
          '`new Nodo(12)` reserva en el heap el bloque de un `Nodo`, llama al constructor sobre ese bloque y devuelve su dirección.',
        error:
          'Como el único constructor pide un `int`, `Nodo n;` sin argumento no compila: la clase no tiene constructor sin parámetros.',
      },
    },
    {
      lineas: [
        { n: 14, texto: '    int getDato() const;' },
        { n: 16, texto: '    Nodo* getSig() const;' },
        { n: 18, texto: '    void setDato(int valor);' },
        { n: 20, texto: '    void setSig(Nodo* siguiente);' },
      ],
      tipo: 'metodos',
      corta:
        'Los `get` leen los atributos privados y los `set` los cambian. Los `get` llevan `const` porque no modifican el nodo.',
      mas: {
        porque:
          '`const` al final promete que el método no cambia el objeto, y el compilador lo comprueba. En `main.cpp`, `mostrarCadena` recibe un `const Nodo*` y llama a `getSig()`: sin ese `const`, no compilaría.',
        como: '`getDato()` devuelve una copia de `dato`; `getSig()`, la dirección guardada en `sig`. `setDato()` y `setSig()` reciben el valor nuevo y lo asignan.',
        error:
          'Cambiar `sig` con `setSig()` sin guardar antes la dirección anterior deja el resto de la cadena sin ningún puntero que llegue a él: esos nodos ya no se pueden liberar (fuga de memoria).',
      },
    },
  ],
};
