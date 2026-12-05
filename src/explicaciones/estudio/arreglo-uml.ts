// Estudio del diagrama de clases de Arreglo (ejercicio arreglo-copia): las trece
// partes en doce entradas (asignar y obtener van juntas), con frase corta y «Más
// teoría» (Hito 3.2 B); el puente a Arreglo.h lo genera el build. Cada entrada se
// ancla al texto de su parte y a sus líneas del .h: si cambian, el build se detiene.

import type { DefinicionEstudioUml } from '../../lib/estudio-uml.ts';

export const ESTUDIO_ARREGLO_UML: DefinicionEstudioUml = {
  artefacto: 'uml',
  ejercicio: 'estructura-de-datos/00-bases/arreglo-copia',
  archivo: 'Arreglo.h',
  tramos: [
    {
      partes: ['clase Arreglo'],
      h: [{ n: 6, texto: 'class Arreglo {' }],
      corta:
        'La clase `Arreglo` guarda enteros en un bloque del heap y administra esa memoria ella misma: por eso trae la regla de tres (constructor de copia, `operator=` y destructor).',
      mas: {
        porque:
          'El diagrama dice de un vistazo qué guarda la clase y qué sabe hacer. Al ver un puntero entre los atributos y un `~Arreglo()` entre las operaciones, ya sabes que hacen falta las tres de la regla de tres.',
        memoria:
          'Cada objeto `Arreglo` ocupa lo de sus dos atributos (un puntero y un `int`); los enteros viven aparte, en un bloque del heap que el diagrama no dibuja.',
        error:
          'Dibujar los enteros como atributos (`- v0 : int`, `- v1 : int`…): el tamaño se decide al ejecutar, así que la clase solo guarda la dirección del bloque y su tamaño.',
      },
    },
    {
      partes: ['Arreglo | - datos : int*'],
      h: [
        { n: 7, texto: 'private:' },
        { n: 8, texto: '    int* datos;' },
      ],
      corta:
        'Atributo privado `datos` de tipo `int*`: la dirección del primer entero del bloque que el objeto pide en el heap con `new int[tam]`.',
      mas: {
        como: 'El `*` del tipo dice que es un puntero: `datos : int*` en el diagrama es `int* datos;` en el `.h`, con el tipo delante.',
        memoria:
          'Dentro del objeto, `datos` ocupa lo que una dirección (8 bytes en una computadora de 64 bits típica), tenga el bloque 1 entero o 10.',
        error:
          'Escribir `- datos : int` (sin `*`): sería un solo entero, no la dirección de un bloque, y el `.h` ya no coincidiría con el diagrama.',
      },
    },
    {
      partes: ['Arreglo | - tam : int'],
      h: [
        { n: 7, texto: 'private:' },
        { n: 9, texto: '    int tam;' },
      ],
      corta:
        'Atributo privado `tam` de tipo `int`: cuántos enteros tiene el bloque. Un puntero, por sí mismo, no dice dónde termina el arreglo.',
      mas: {
        porque:
          'Es privado para que nadie lo cambie sin cambiar también el bloque: si `tam` y el bloque no concuerdan, los ciclos se salen del bloque.',
        como: 'Desde afuera se lee con `getTam()`. No tiene `set`: el tamaño solo cambia dentro de la clase, en `operator=`, junto con el bloque.',
      },
    },
    {
      partes: ['Arreglo | + Arreglo(n : int)'],
      h: [
        { n: 11, texto: 'public:' },
        { n: 14, texto: '    Arreglo(int n);' },
      ],
      corta:
        'Constructor público: pide en el heap un bloque de `n` enteros y los pone en 0, porque `new[]` no limpia el bloque. `main` comprueba antes que `n` sea mayor que 0.',
      mas: {
        como: 'Como todo constructor, se llama como la clase y no tiene tipo de retorno. El parámetro `n : int` del diagrama es `int n` en el `.h`.',
        error:
          'Escribirle un tipo de retorno (`+ Arreglo(n : int) : void`): un constructor no devuelve nada, ni siquiera `void`, ni en el diagrama ni en el `.h`.',
      },
    },
    {
      partes: ['Arreglo | + Arreglo(otro : const Arreglo&)'],
      h: [{ n: 16, texto: '    Arreglo(const Arreglo& otro);' }],
      corta:
        'Constructor de copia: recibe `const Arreglo&`, pide un bloque propio y copia cada valor (copia profunda). La copia y el original no comparten memoria.',
      mas: {
        porque:
          'Sin él, la copia guardaría la misma dirección que el original y los dos destructores liberarían el mismo bloque (doble liberación).',
        como: 'Se reconoce porque se llama como la clase y recibe un objeto de la misma clase por referencia `const`. Corre en `Arreglo copia = original;`.',
        error:
          'Escribir `otro : Arreglo` (por valor): para recibirlo habría que copiarlo, es decir, llamar a este mismo constructor, y el `.h` no compila.',
      },
    },
    {
      partes: ['Arreglo | + operator=(otro : const Arreglo&) : Arreglo&'],
      h: [{ n: 18, texto: '    Arreglo& operator=(const Arreglo& otro);' }],
      corta:
        'Asignación: si `otro` no es el mismo objeto, copia sus valores en un bloque nuevo y libera el anterior con `delete[]`. Devuelve `*this` como `Arreglo&`.',
      mas: {
        como: 'Corre en `a = b;` cuando `a` ya existe. Lo que va después de los últimos dos puntos, `Arreglo&`, es el tipo de retorno: en el `.h` pasa al principio, `Arreglo& operator=(…)`.',
        error:
          'Pensar que `operator=` es igual al constructor de copia: este, además, tiene que liberar el bloque viejo de la izquierda, o queda una fuga.',
      },
    },
    {
      partes: ['Arreglo | + ~Arreglo()'],
      h: [{ n: 20, texto: '    ~Arreglo();' }],
      corta:
        'Destructor: se ejecuta automáticamente cuando el objeto deja de existir y libera el bloque con `delete[]`, con corchetes porque se creó con `new[]`.',
      mas: {
        porque:
          'El objeto pidió un bloque del heap y es su único dueño: el destructor lo devuelve cuando el objeto muere, sin que `main` tenga que acordarse.',
        como: 'Lleva `~` delante del nombre de la clase, no recibe parámetros y no tiene tipo de retorno. Nadie lo llama a mano.',
      },
    },
    {
      partes: ['Arreglo | + getTam() : int'],
      h: [{ n: 22, texto: '    int getTam() const;' }],
      corta:
        'Método público: devuelve `tam`, cuántos enteros tiene el arreglo. En el `.h` lleva `const`: no cambia el objeto.',
      mas: {
        como: '`getTam() : int` en el diagrama es `int getTam() const;` en el `.h`. El `const` final no aparece en este diagrama: se añade a los métodos que solo leen.',
        error:
          'Olvidar ese `const` al escribir el `.h` a partir del diagrama: el método ya no se podría llamar sobre un `const Arreglo&`.',
      },
    },
    {
      partes: ['Arreglo | + indiceValido(indice : int) : bool'],
      h: [{ n: 24, texto: '    bool indiceValido(int indice) const;' }],
      corta:
        'Método público: devuelve `true` si `indice` está entre 0 y `tam - 1`. Sirve para comprobar una posición antes de leerla o escribirla.',
      mas: {
        porque:
          '`asignar` y `obtener` no comprueban el índice: este método le da a quien llama una forma de hacerlo sin conocer `tam`, que es privado.',
        como: 'Recibe `indice : int` y devuelve `bool`: en el `.h`, `bool indiceValido(int indice) const;`, con `const` porque solo lee.',
      },
    },
    {
      partes: [
        'Arreglo | + asignar(indice : int, valor : int) : void',
        'Arreglo | + obtener(indice : int) : int',
      ],
      h: [
        { n: 26, texto: '    void asignar(int indice, int valor);' },
        { n: 28, texto: '    int obtener(int indice) const;' },
      ],
      corta:
        'Escritura y lectura por posición: `asignar` guarda `valor` en `indice` y `obtener` devuelve lo que hay ahí. No comprueban el índice: quien las llama lo verifica antes con `indiceValido`.',
      mas: {
        como: 'Con varios parámetros, el diagrama los separa con comas, cada uno `nombre : tipo`; en el `.h` va `tipo nombre`. `obtener` lleva `const` en el `.h`; `asignar`, no, porque cambia el bloque.',
        memoria:
          'Las dos trabajan sobre el bloque del heap, en la casilla `*(datos + indice)`: el objeto no cambia de tamaño ni de bloque.',
      },
    },
    {
      partes: ['Arreglo | + intercambiar(i : int, j : int) : void'],
      h: [{ n: 30, texto: '    void intercambiar(int i, int j);' }],
      corta:
        'Intercambia los valores de las posiciones `i` y `j`, que deben ser índices válidos. Usa una variable auxiliar y no devuelve nada (`void`).',
      mas: {
        como: '`: void` al final dice que no devuelve nada: en el `.h` es `void intercambiar(int i, int j);`. No lleva `const`, porque cambia el contenido.',
        memoria:
          'La variable auxiliar vive en la pila mientras corre el método; los dos valores cambian de casilla dentro del mismo bloque del heap.',
      },
    },
    {
      partes: ['Arreglo | + mostrar() : void'],
      h: [{ n: 32, texto: '    void mostrar() const;' }],
      corta:
        'Muestra los valores separados por un espacio, en una línea. En el `.h` lleva `const`: solo lee el arreglo.',
      mas: {
        como: 'No recibe parámetros (`()`) y no devuelve nada (`: void`): escribe en la pantalla con los atributos que ya tiene el objeto.',
        error:
          'Leer `: void` como «no hace nada»: dice solo que no devuelve un valor. Su efecto es lo que escribe con `cout`.',
      },
    },
  ],
};
