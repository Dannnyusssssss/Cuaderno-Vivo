// Estudio del diagrama de clases de Arreglo (ejercicio arreglo-copia). Hito 3.1
// D: las trece partes en doce entradas (asignar y obtener van juntas), solo con
// la frase corta; «Más teoría» trae por ahora el puente a Arreglo.h, que genera
// el build. El resto de «Más teoría» llega en el Hito 3.2 B.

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
    },
    {
      partes: ['Arreglo | - datos : int*'],
      h: [
        { n: 7, texto: 'private:' },
        { n: 8, texto: '    int* datos;' },
      ],
      corta:
        'Atributo privado `datos` de tipo `int*`: la dirección del primer entero del bloque que el objeto pide en el heap con `new int[tam]`.',
    },
    {
      partes: ['Arreglo | - tam : int'],
      h: [
        { n: 7, texto: 'private:' },
        { n: 9, texto: '    int tam;' },
      ],
      corta:
        'Atributo privado `tam` de tipo `int`: cuántos enteros tiene el bloque. Un puntero, por sí mismo, no dice dónde termina el arreglo.',
    },
    {
      partes: ['Arreglo | + Arreglo(n : int)'],
      h: [
        { n: 11, texto: 'public:' },
        { n: 14, texto: '    Arreglo(int n);' },
      ],
      corta:
        'Constructor público: pide en el heap un bloque de `n` enteros y los pone en 0, porque `new[]` no limpia el bloque. `main` comprueba antes que `n` sea mayor que 0.',
    },
    {
      partes: ['Arreglo | + Arreglo(otro : const Arreglo&)'],
      h: [{ n: 16, texto: '    Arreglo(const Arreglo& otro);' }],
      corta:
        'Constructor de copia: recibe `const Arreglo&`, pide un bloque propio y copia cada valor (copia profunda). La copia y el original no comparten memoria.',
    },
    {
      partes: ['Arreglo | + operator=(otro : const Arreglo&) : Arreglo&'],
      h: [{ n: 18, texto: '    Arreglo& operator=(const Arreglo& otro);' }],
      corta:
        'Asignación: si `otro` no es el mismo objeto, copia sus valores en un bloque nuevo y libera el anterior con `delete[]`. Devuelve `*this` como `Arreglo&`.',
    },
    {
      partes: ['Arreglo | + ~Arreglo()'],
      h: [{ n: 20, texto: '    ~Arreglo();' }],
      corta:
        'Destructor: se ejecuta automáticamente cuando el objeto deja de existir y libera el bloque con `delete[]`, con corchetes porque se creó con `new[]`.',
    },
    {
      partes: ['Arreglo | + getTam() : int'],
      h: [{ n: 22, texto: '    int getTam() const;' }],
      corta:
        'Consulta pública: devuelve `tam`, cuántos enteros tiene el arreglo. En el `.h` lleva `const`: no cambia el objeto.',
    },
    {
      partes: ['Arreglo | + indiceValido(indice : int) : bool'],
      h: [{ n: 24, texto: '    bool indiceValido(int indice) const;' }],
      corta:
        'Consulta pública: devuelve `true` si `indice` está entre 0 y `tam - 1`. Sirve para comprobar una posición antes de leerla o escribirla.',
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
    },
    {
      partes: ['Arreglo | + intercambiar(i : int, j : int) : void'],
      h: [{ n: 30, texto: '    void intercambiar(int i, int j);' }],
      corta:
        'Intercambia los valores de las posiciones `i` y `j`, que deben ser índices válidos. Usa una variable auxiliar y no devuelve nada (`void`).',
    },
    {
      partes: ['Arreglo | + mostrar() : void'],
      h: [{ n: 32, texto: '    void mostrar() const;' }],
      corta:
        'Muestra los valores separados por un espacio, en una línea. En el `.h` lleva `const`: solo lee el arreglo.',
    },
  ],
};
