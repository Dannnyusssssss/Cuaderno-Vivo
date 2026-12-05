// Estudio de Nodo.cpp (ejercicio nodo-cadena). Hito 3.2 B: cada llave de cierre
// va con su apertura y cada método de una sola sentencia es una entrada; aparte,
// solo las líneas con trampa (`sig = NULL`). Cada línea guarda su texto: si el
// archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_NODO_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
  archivo: 'Nodo.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include "Nodo.h"' },
        { n: 2, texto: '#include <cstddef>' },
      ],
      tipo: 'directiva',
      corta:
        'Trae la declaración de la clase (`Nodo.h`) y la definición de `NULL` (`<cstddef>`). Aquí se escriben los cuerpos que `Nodo.h` prometió.',
      mas: {
        porque:
          '`Nodo.cpp` se compila por separado, como su propia unidad de traducción. Sin `#include "Nodo.h"`, el compilador no sabría que existe la clase ni qué atributos tiene, y cada `Nodo::` sería un error.',
        como: '`"Nodo.h"`, con comillas, se busca primero junto a este archivo; `<cstddef>`, con ángulos, en las carpetas del compilador. El preprocesador pega el texto de los dos antes de compilar.',
        error:
          "Sin `#include <cstddef>`, `NULL` queda sin declarar en este archivo y g++ da «'NULL' was not declared in this scope». En otros archivos puede compilar por casualidad, si otra cabecera lo trae: incluye lo que usas.",
      },
    },
    {
      lineas: [
        { n: 4, texto: 'Nodo::Nodo(int valor) {' },
        { n: 7, texto: '}' },
      ],
      tipo: 'constructor',
      corta:
        'Cuerpo del constructor. `Nodo::` dice que pertenece a la clase `Nodo`; no lleva tipo de retorno, igual que en el `.h`.',
      mas: {
        como: '`Nodo::Nodo` se lee «el constructor `Nodo` de la clase `Nodo`»: el primer `Nodo` es la clase y el segundo, el método. El cuerpo va de la llave de la línea 4 a la de la línea 7.',
        memoria:
          'Cuando el cuerpo empieza, el bloque del objeto ya existe: en la pila (`Nodo n(5);`) o en el heap (`new Nodo(5)`). El constructor no reserva memoria: solo llena `dato` y `sig`.',
        error:
          'Sin `Nodo::`, el compilador no lo toma como el constructor de la clase y da error. Un cuerpo escrito fuera de la clase siempre dice a qué clase pertenece.',
      },
    },
    {
      lineas: [{ n: 5, texto: '    dato = valor;' }],
      tipo: 'sentencia',
      corta: 'Guarda en el atributo `dato` el número recibido en `valor`.',
      mas: {
        porque:
          'El parámetro se llama `valor` y no `dato` para no tapar al atributo. Con el mismo nombre, `dato = dato;` asignaría el parámetro a sí mismo y el atributo quedaría con basura.',
        memoria:
          '`valor` es un parámetro: vive en la pila mientras corre el constructor y desaparece al terminar. Por eso su número se copia en `dato`, que vive dentro del objeto.',
      },
    },
    {
      lineas: [{ n: 6, texto: '    sig = NULL;' }],
      tipo: 'sentencia',
      corta:
        'El nodo nace solo: sin siguiente. Sin esta línea, `sig` tendría basura y seguirlo sería un error.',
      mas: {
        porque:
          'Un nodo recién creado no está enlazado con nadie. `NULL` dice «no hay siguiente», y es lo que buscan los recorridos para saber dónde parar (`while (aux != NULL)`).',
        memoria:
          'Un atributo puntero no empieza en `NULL` por sí solo: un nodo creado con `new` trae en `sig` lo que hubiera en esos bytes. Esta línea guarda ahí la dirección nula.',
        error:
          'Sin esta línea, el último nodo de la cadena tendría en `sig` una dirección basura. `mostrarCadena` la seguiría como si fuera un nodo y leería memoria que no es suya (comportamiento indefinido).',
      },
    },
    {
      lineas: [
        { n: 9, texto: 'int Nodo::getDato() const {' },
        { n: 10, texto: '    return dato;' },
        { n: 11, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`getDato` devuelve una copia del número guardado. Repite el `const` de la declaración: promete no cambiar el nodo.',
      mas: {
        como: '`return dato;` copia el `int` y se lo entrega a quien llamó. El `dato` del nodo sigue igual.',
        error:
          'Si el `const` está en el `.h` y falta aquí, o al revés, para el compilador son dos métodos distintos: el cuerpo no coincide con ninguna declaración y da error.',
      },
    },
    {
      lineas: [
        { n: 13, texto: 'Nodo* Nodo::getSig() const {' },
        { n: 14, texto: '    return sig;' },
        { n: 15, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        '`getSig` devuelve la dirección guardada en `sig`, o `NULL` si este nodo es el último. Devuelve un `Nodo*`: una dirección, no un nodo.',
      mas: {
        memoria:
          'Se copia la dirección, no el nodo: quien la recibe llega al mismo bloque del heap. Por eso `aux = aux->getSig();` avanza por la cadena sin copiar ningún nodo.',
        error:
          'Usar el resultado sin compararlo con `NULL`: en el último nodo, `getSig()->getDato()` desreferencia un puntero nulo y el programa falla.',
      },
    },
    {
      lineas: [
        { n: 17, texto: 'void Nodo::setDato(int valor) {' },
        { n: 18, texto: '    dato = valor;' },
        { n: 19, texto: '}' },
        { n: 21, texto: 'void Nodo::setSig(Nodo* siguiente) {' },
        { n: 22, texto: '    sig = siguiente;' },
        { n: 23, texto: '}' },
      ],
      tipo: 'metodos',
      corta:
        'Los dos `set`: `setDato` reemplaza el número y `setSig` guarda la dirección del nodo que irá después. No llevan `const`, porque cambian el nodo.',
      mas: {
        porque:
          'Los atributos son privados: cambiarlos pasa por un método de la clase. Así, cada cambio de enlace se ve en el código como una llamada a `setSig`.',
        como: '`primero->setSig(segundo)` copia en el `sig` de `primero` la dirección que guarda `segundo`. Desde ahora, seguir `sig` desde ese nodo lleva al otro bloque del heap.',
        memoria:
          '`setSig` no crea, copia ni libera nodos: solo cambia una dirección dentro de este nodo. El nodo apuntado sigue en su sitio, y liberarlo sigue siendo tarea de quien lo creó con `new`.',
        error:
          'Si `sig` era la única dirección del resto de la cadena, pisarla con `setSig` deja esos nodos sin nadie que llegue a ellos: ya no se pueden liberar (fuga). Guarda antes la dirección vieja.',
      },
    },
  ],
};
