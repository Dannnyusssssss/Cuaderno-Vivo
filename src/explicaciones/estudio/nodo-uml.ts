// Estudio del diagrama de clases de Nodo (ejercicio nodo-cadena): las nueve
// partes del diagrama en siete entradas (los get y los set van agrupados). Cada entrada se ancla al texto de su parte y a
// sus líneas de Nodo.h: si cambian, el build se detiene hasta revisarla.

import type { DefinicionEstudioUml } from '../../lib/estudio-uml.ts';

export const ESTUDIO_NODO_UML: DefinicionEstudioUml = {
  artefacto: 'uml',
  ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
  archivo: 'Nodo.h',
  tramos: [
    {
      partes: ['clase Nodo'],
      h: [{ n: 5, texto: 'class Nodo {' }],
      corta:
        'La caja entera es la clase `Nodo`: arriba su nombre, en medio sus atributos y abajo sus operaciones. En `Nodo.h` es `class Nodo { … };`.',
      mas: {
        porque:
          'El diagrama muestra la clase de un vistazo, sin cuerpos de métodos ni detalles de C++: qué guarda y qué sabe hacer. Por eso conviene dibujarlo antes de escribir el `.h`.',
        como: 'Los tres compartimentos se leen de arriba abajo y cada renglón se convierte en una línea del `.h`. La implementación no aparece en el diagrama: va en `Nodo.cpp`.',
        memoria:
          'La clase no ocupa memoria por sí sola: es el molde. Cada objeto `Nodo` que se crea ocupa al menos el espacio de sus atributos (`dato` y `sig`), en la pila o en el heap según cómo se cree.',
        error:
          'Confundir la caja con un objeto: describe a todos los nodos, no a uno en particular. Los valores concretos (10, 20, 30) no van en un diagrama de clases.',
      },
    },
    {
      partes: ['Nodo | - dato : int'],
      h: [
        { n: 6, texto: 'private:' },
        { n: 7, texto: '    int dato;' },
      ],
      corta:
        'Atributo privado `dato` de tipo `int`: el valor que guarda cada nodo. El `-` del diagrama es `private:` en el `.h`.',
      mas: {
        porque:
          'Es privado para que solo los métodos de `Nodo` lo toquen: desde fuera se lee con `getDato()` y se cambia con `setDato()`.',
        como: 'En el diagrama va primero el nombre y el tipo después de los dos puntos (`dato : int`); en el `.h`, al revés: `int dato;`.',
        memoria:
          'Cada objeto `Nodo` tiene su propio `dato` dentro del bloque que ocupa el objeto: un `int` (4 bytes en una computadora de 64 bits típica).',
        error:
          'Escribir `n.dato` fuera de la clase (en `main`, por ejemplo) no compila: `dato` es privado. Hay que pasar por `getDato()` o `setDato()`.',
      },
    },
    {
      partes: ['Nodo | - sig : Nodo*'],
      h: [
        { n: 6, texto: 'private:' },
        { n: 8, texto: '    Nodo* sig;' },
      ],
      corta:
        'Atributo privado `sig` de tipo `Nodo*`: guarda la dirección del siguiente nodo, o `NULL` si no hay siguiente.',
      mas: {
        porque:
          'Es lo que permite enlazar nodos: cada uno guarda dónde está el siguiente, y así una cadena puede crecer sin saber de antemano cuántos nodos tendrá.',
        como: 'El `*` del tipo dice que `sig` no es un nodo, sino un puntero a uno. En el `.h` el tipo va delante del nombre: `Nodo* sig;`.',
        memoria:
          'Dentro de cada objeto, `sig` ocupa lo que una dirección (8 bytes en una computadora de 64 bits típica), no lo que un nodo entero. Por eso una clase puede tener un puntero a su propio tipo.',
        error:
          'Declarar `Nodo sig;` (sin `*`) no compila: cada nodo tendría que contener otro nodo completo, que a su vez contendría otro, sin fin. El compilador avisa de que el tipo está incompleto.',
      },
    },
    {
      partes: ['Nodo | + Nodo(valor : int)'],
      h: [
        { n: 10, texto: 'public:' },
        { n: 12, texto: '    Nodo(int valor);' },
      ],
      corta:
        'Constructor público: crea un nodo con el `valor` dado. Se llama como la clase y no tiene tipo de retorno, ni en el diagrama ni en el `.h`.',
      mas: {
        porque:
          'Así ningún nodo nace con basura: el constructor deja `dato` con el valor recibido y `sig` en `NULL` (lo hace `Nodo.cpp`).',
        como: 'El `+` es `public:` en el `.h`. El parámetro se escribe `valor : int` en el diagrama e `int valor` en el `.h`.',
        memoria:
          'El constructor no reserva la memoria del objeto: la reserva quien lo crea (la pila, o el heap con `new Nodo(10)`). El constructor solo llena sus atributos.',
        error:
          'Escribir `void Nodo(int valor);` no declara un constructor: el compilador lo rechaza, porque un constructor no lleva tipo de retorno.',
      },
    },
    {
      partes: ['Nodo | + getDato() : int', 'Nodo | + getSig() : Nodo*'],
      h: [
        { n: 14, texto: '    int getDato() const;' },
        { n: 16, texto: '    Nodo* getSig() const;' },
      ],
      corta:
        'Los dos `get`, públicos y sin parámetros: `getDato()` devuelve el dato y `getSig()`, el puntero al siguiente nodo.',
      mas: {
        porque:
          'Los atributos son privados (`-`): los `get` públicos (`+`) son la forma de leerlos desde fuera sin poder cambiarlos.',
        como: 'Lo que va después de los dos puntos es lo que devuelve: `getDato() : int` es `int getDato() const;` en el `.h`. El `const` final no aparece en este diagrama: dice que el método no cambia el objeto.',
        memoria:
          '`getDato()` devuelve una copia del `int`. `getSig()` devuelve una copia de la dirección: el nodo siguiente no se copia, sigue en el mismo lugar del heap.',
        error:
          'Sin el `const` final, no se puede llamar a `getDato()` con un `const Nodo*`, como el de `mostrarCadena`: el compilador avisa de que se descartan calificadores.',
      },
    },
    {
      partes: ['Nodo | + setDato(valor : int) : void', 'Nodo | + setSig(siguiente : Nodo*) : void'],
      h: [
        { n: 18, texto: '    void setDato(int valor);' },
        { n: 20, texto: '    void setSig(Nodo* siguiente);' },
      ],
      corta:
        'Los dos `set`, públicos: `setDato` cambia el dato y `setSig` enlaza este nodo con otro. Devuelven `void`, es decir, nada.',
      mas: {
        porque:
          'Cambiar un atributo privado pasa por un método público de la clase: así la clase decide cómo se cambia, y cada cambio de enlace se ve en el código como una llamada a `setSig`.',
        como: '`setSig(siguiente : Nodo*) : void` en el diagrama es `void setSig(Nodo* siguiente);` en el `.h`: el tipo de retorno pasa al principio y cada parámetro lleva el tipo antes del nombre.',
        memoria:
          '`setSig` no crea ni copia nodos: solo guarda una dirección en `sig`. El nodo apuntado sigue donde estaba, y quien lo creó con `new` sigue siendo responsable de liberarlo.',
        error:
          'Pasar un nodo en vez de su dirección (`a.setSig(b)` con `b` de tipo `Nodo`) no compila: hace falta `&b` o un puntero devuelto por `new`.',
      },
    },
    {
      partes: ['asociacion Nodo -> Nodo sig'],
      h: [{ n: 8, texto: '    Nodo* sig;' }],
      corta:
        'La flecha que sale de `Nodo` y vuelve a `Nodo` es una asociación reflexiva: con su atributo `sig`, cada nodo conoce como mucho a un nodo siguiente (`0..1`).',
      mas: {
        porque:
          'Es la idea de toda la cadena: esta sola flecha dice que un nodo apunta a otro del mismo tipo, y así se pueden enlazar tantos como hagan falta.',
        como: 'La punta señala a quién se conoce. `sig` es el rol: el nombre del atributo que guarda la relación (el atributo `sig` y la flecha son lo mismo, dibujado dos veces). `0..1` es la multiplicidad: cero (el último nodo, con `NULL`) o uno.',
        memoria:
          'La asociación no es un objeto aparte: es el puntero `sig` de cada nodo. Los nodos enlazados viven por separado en el heap; liberar uno no libera al siguiente.',
        error:
          'Leer `0..1` como «siempre hay uno» lleva a usar el resultado de `getSig()` sin comprobar `NULL`: en el último nodo, `getSig()->getDato()` desreferencia un puntero nulo y el programa falla.',
      },
    },
  ],
};
