// Estudio de Arreglo.h (ejercicio arreglo-copia). Hito 3.2 B: la guarda y la
// clase van con su cierre, cada visibilidad con lo primero que abre y los
// métodos parecidos juntos; la regla de tres, cada una aparte. Cada línea guarda
// su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_ARREGLO_H: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/00-bases/arreglo-copia',
  archivo: 'Arreglo.h',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#ifndef ARREGLO_H' },
        { n: 2, texto: '#define ARREGLO_H' },
        { n: 35, texto: '#endif' },
      ],
      tipo: 'directiva',
      corta:
        'Guarda de inclusión: el contenido de `Arreglo.h` entra una sola vez en cada `.cpp`, aunque se incluya más de una vez.',
      mas: {
        como: 'Igual que en `Nodo.h`: la primera vez `ARREGLO_H` no existe, `#define` lo crea y se lee la clase. Si el mismo `.cpp` vuelve a incluir el archivo, el preprocesador salta hasta `#endif`.',
        error:
          "Sin guarda, un `.cpp` que reciba `Arreglo.h` dos veces (directamente y a través de otro `.h`) declara la clase dos veces, y el compilador se detiene con «redefinition of 'class Arreglo'» (g++) o C2011 (MSVC).",
      },
    },
    {
      lineas: [
        { n: 6, texto: 'class Arreglo {' },
        { n: 33, texto: '};' },
      ],
      tipo: 'clase',
      corta:
        'Declara la clase `Arreglo`: un arreglo de enteros en el heap que administra su propia memoria. Lo que va entre las llaves es la clase; `};` la cierra.',
      mas: {
        porque:
          'Un `int*` suelto no sabe cuántos enteros tiene ni quién debe liberarlos. La clase junta el puntero y el tamaño, y sus métodos son los únicos que piden y liberan el bloque: un solo dueño.',
        memoria:
          'Un objeto `Arreglo` ocupa poco: un puntero y un `int`. Los enteros no están dentro del objeto, sino en un bloque aparte del heap al que apunta `datos`.',
        error:
          "Si falta el `;` de `};`, g++ avisa en esa llave con «expected ';' after class definition»; otros compiladores marcan un error confuso más abajo, lejos de la causa.",
      },
    },
    {
      lineas: [
        { n: 7, texto: 'private:' },
        { n: 8, texto: '    int* datos;' },
      ],
      tipo: 'atributo',
      corta:
        '`private:` esconde lo que sigue. `datos` guarda la dirección del primer entero del bloque del heap.',
      mas: {
        porque:
          'Si `datos` fuera público, cualquiera podría cambiarlo o liberarlo por su cuenta, y el destructor haría `delete[]` sobre algo que ya no es suyo. Privado, solo la clase lo toca.',
        memoria:
          '`datos` ocupa lo que una dirección (8 bytes en una computadora de 64 bits típica) dentro del objeto. El bloque de `tam` enteros está en el heap, y `*(datos + i)` llega al entero `i`.',
        error:
          'Leer `datos` como «los datos»: es una sola dirección. Copiarla (`datos = otro.datos`) no copia los enteros: solo hace que dos objetos apunten al mismo bloque.',
      },
    },
    {
      lineas: [{ n: 9, texto: '    int tam;' }],
      tipo: 'atributo',
      corta:
        '`tam` guarda cuántos enteros tiene el bloque. Un puntero no sabe cuántos elementos hay a partir de su dirección: hay que guardarlo aparte.',
      mas: {
        como: 'Todos los ciclos de la clase van de `0` a `tam - 1`, e `indiceValido` usa `tam` para decir si un índice existe.',
        error:
          'Recorrer con un número fijo en lugar de `tam`: con un bloque más corto, el ciclo lee y escribe fuera de él (comportamiento indefinido).',
      },
    },
    {
      lineas: [
        { n: 11, texto: 'public:' },
        { n: 14, texto: '    Arreglo(int n);' },
      ],
      tipo: 'constructor',
      corta:
        '`public:` abre lo que se usa desde afuera. `Arreglo(int n)` crea un arreglo de `n` enteros en el heap, todos en 0.',
      mas: {
        como: 'En `Arreglo.cpp` guarda `n` en `tam`, pide el bloque con `new int[tam]` y lo llena de ceros. `n` debe ser mayor que 0: `main` lo comprueba antes de crear el objeto.',
        memoria:
          '`Arreglo original(n);` pone el objeto (el puntero y el tamaño) en la pila de `main` y el bloque de enteros en el heap: dos lugares distintos.',
        error:
          'Como la clase no tiene constructor sin parámetros, `Arreglo a;` no compila: hay que decir cuántos enteros se piden.',
      },
    },
    {
      lineas: [{ n: 16, texto: '    Arreglo(const Arreglo& otro);' }],
      tipo: 'constructor',
      corta:
        'Constructor de copia: corre en `Arreglo copia = original;`. Recibe el original por `const Arreglo&` y pide un bloque propio (copia profunda).',
      mas: {
        porque:
          'Sin él, C++ pone uno que copia campo a campo: `copia.datos` tendría la misma dirección que `original.datos`, los dos objetos compartirían el bloque y sus destructores lo liberarían dos veces.',
        como: 'Corre cada vez que se crea un objeto a partir de otro: `Arreglo copia = original;`, `Arreglo copia(original);` o al pasar un `Arreglo` por valor a una función.',
        error:
          'Recibirlo por valor (`Arreglo(Arreglo otro)`) no compila: para pasar `otro` habría que copiarlo, es decir, llamar a este mismo constructor sin fin. Por eso va por referencia, y `const` promete no cambiar el original.',
      },
    },
    {
      lineas: [{ n: 18, texto: '    Arreglo& operator=(const Arreglo& otro);' }],
      tipo: 'operador',
      corta:
        '`operator=`: asignación entre dos objetos que ya existen (`otro = copia;`). Devuelve `Arreglo&`, el propio objeto, para poder encadenar `a = b = c`.',
      mas: {
        porque:
          'El `=` que pone C++ copia el puntero: el bloque viejo de la izquierda queda sin dueño (fuga) y los dos objetos comparten el de la derecha (doble liberación al final).',
        como: 'En `a = b;`, C++ llama a `a.operator=(b)`: dentro, `this` es la dirección de `a` y `otro` es `b`. Recibe `const Arreglo&` para no copiar `b` ni cambiarlo.',
        error:
          'Confundirlo con el constructor de copia: `Arreglo c = a;` crea `c` y no llama a `operator=`, aunque lleve `=`.',
      },
    },
    {
      lineas: [{ n: 20, texto: '    ~Arreglo();' }],
      tipo: 'destructor',
      corta:
        'Destructor `~Arreglo()`: corre solo cuando el objeto muere y libera su bloque con `delete[]`. No recibe parámetros ni devuelve nada.',
      mas: {
        porque:
          'El bloque del heap no se libera solo: cuando el objeto muere desaparecen el puntero y el tamaño, pero los enteros seguirían en el heap. El destructor es el lugar fijo donde se devuelven.',
        memoria:
          'Los objetos de la pila de `main` mueren al salir de `main`, en orden inverso al de creación, y cada destructor libera solo el bloque de su objeto.',
        error:
          'Sin destructor hay una fuga por objeto. Con destructor pero sin copia profunda, dos objetos liberan el mismo bloque: por eso los tres van juntos (regla de tres).',
      },
    },
    {
      lineas: [
        { n: 22, texto: '    int getTam() const;' },
        { n: 24, texto: '    bool indiceValido(int indice) const;' },
      ],
      tipo: 'metodos',
      corta:
        '`getTam` devuelve cuántos enteros hay e `indiceValido` dice si un índice está entre 0 y `tam - 1`. Los dos llevan `const`: solo leen.',
      mas: {
        como: 'Desde afuera no se puede leer `tam` (es privado): se pregunta con `getTam()`. Antes de cambiar una posición de la copia, `main` comprueba con `indiceValido` el índice que escribió el usuario.',
        error:
          'Sin el `const`, no se podrían llamar sobre un `const Arreglo&`, por ejemplo en una función que recibe el arreglo para leerlo sin cambiarlo.',
      },
    },
    {
      lineas: [
        { n: 26, texto: '    void asignar(int indice, int valor);' },
        { n: 28, texto: '    int obtener(int indice) const;' },
      ],
      tipo: 'metodos',
      corta:
        '`asignar` escribe un valor en una posición y `obtener` lo lee. No comprueban el índice: quien los llama lo verifica antes.',
      mas: {
        porque:
          'Comprobarlo dentro obligaría a decidir qué hacer con un índice malo (¿qué devolvería `obtener`?). Aquí la regla es que el índice llegue ya válido, y el comentario del `.h` lo dice.',
        como: '`obtener` lleva `const` porque solo lee; `asignar` no, porque cambia el contenido del bloque.',
        error:
          'Un índice fuera de 0 a `tam - 1` lee o escribe fuera del bloque: comportamiento indefinido, sin aviso del compilador.',
      },
    },
    {
      lineas: [{ n: 30, texto: '    void intercambiar(int i, int j);' }],
      tipo: 'metodo',
      corta:
        'Intercambia los valores de las posiciones `i` y `j`, que deben ser índices válidos. Cambia el contenido, así que no lleva `const`.',
      mas: {
        como: 'En `Arreglo.cpp` usa una variable `aux`, como las funciones de intercambio de 0.3, pero con dos casillas del mismo bloque.',
        memoria:
          'Los enteros no cambian de bloque ni de dirección: solo se cambian los valores de dos casillas del heap.',
      },
    },
    {
      lineas: [{ n: 32, texto: '    void mostrar() const;' }],
      tipo: 'metodo',
      corta: 'Muestra los valores separados por un espacio. Lleva `const`: solo lee el arreglo.',
      mas: {
        porque:
          '`main` podría recorrer con `getTam()` y `obtener(i)`, pero dentro de la clase el recorrido se escribe una vez y sirve para todos los objetos.',
        como: 'No recibe parámetros: ya tiene `datos` y `tam`. Escribe cada valor con `cout` y termina la línea al final.',
      },
    },
  ],
};
