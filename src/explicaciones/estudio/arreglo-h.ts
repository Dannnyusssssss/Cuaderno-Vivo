// Estudio de Arreglo.h (ejercicio arreglo-copia). Migrado de «línea
// por línea» en el Hito 3.1 C: un tramo por línea, con la explicación de
// entonces como frase corta. «Más teoría» llega con el contenido del Hito 3.2.
// Cada línea guarda su texto: si el archivo cambia, el build se detiene.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_ARREGLO_H: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/00-bases/arreglo-copia',
  archivo: 'Arreglo.h',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#ifndef ARREGLO_H' }],
      tipo: 'directiva',
      corta:
        'Guarda de inclusión: si `ARREGLO_H` no está definido, se lee la clase; así no se declara dos veces.',
    },
    {
      lineas: [{ n: 2, texto: '#define ARREGLO_H' }],
      tipo: 'directiva',
      corta: 'Define `ARREGLO_H` para que la próxima inclusión salte hasta el `#endif`.',
    },
    {
      lineas: [{ n: 6, texto: 'class Arreglo {' }],
      tipo: 'clase',
      corta: 'Abre la clase: un arreglo de enteros en el heap que administra su propia memoria.',
    },
    {
      lineas: [{ n: 7, texto: 'private:' }],
      tipo: 'visibilidad',
      corta: 'Los campos son privados: solo los métodos de la clase los tocan.',
    },
    {
      lineas: [{ n: 8, texto: '    int* datos;' }],
      tipo: 'atributo',
      corta:
        'Puntero al primer entero del bloque del heap. En `main` el objeto vive en la pila; sus enteros, siempre en el heap.',
    },
    {
      lineas: [{ n: 9, texto: '    int tam;' }],
      tipo: 'atributo',
      corta: 'Cuántos enteros tiene el bloque.',
    },
    {
      lineas: [{ n: 11, texto: 'public:' }],
      tipo: 'visibilidad',
      corta: 'Lo que sigue se usa desde afuera.',
    },
    {
      lineas: [{ n: 14, texto: '    Arreglo(int n);' }],
      tipo: 'constructor',
      corta: 'Constructor: pide un bloque de `n` enteros en el heap.',
    },
    {
      lineas: [{ n: 16, texto: '    Arreglo(const Arreglo& otro);' }],
      tipo: 'constructor',
      corta:
        'Constructor de copia: corre en `Arreglo copia = original;`. Pide un bloque propio y copia los valores (copia profunda).',
    },
    {
      lineas: [{ n: 18, texto: '    Arreglo& operator=(const Arreglo& otro);' }],
      tipo: 'operador',
      corta:
        'Asignación entre dos objetos que ya existen (`otro = copia;`). Devuelve el propio objeto, por referencia.',
    },
    {
      lineas: [{ n: 20, texto: '    ~Arreglo();' }],
      tipo: 'destructor',
      corta:
        'Destructor: corre solo cuando el objeto se destruye (al salir de su ámbito o, si se creó con `new`, con `delete`) y libera el bloque.',
    },
    {
      lineas: [{ n: 22, texto: '    int getTam() const;' }],
      tipo: 'metodo',
      corta: 'Getter del tamaño; `const` promete no cambiar el objeto.',
    },
    {
      lineas: [{ n: 24, texto: '    bool indiceValido(int indice) const;' }],
      tipo: 'metodo',
      corta: 'Dice si un índice está entre 0 y `tam - 1`.',
    },
    {
      lineas: [{ n: 26, texto: '    void asignar(int indice, int valor);' }],
      tipo: 'metodo',
      corta: 'Escribe un valor en una posición válida.',
    },
    {
      lineas: [{ n: 28, texto: '    int obtener(int indice) const;' }],
      tipo: 'metodo',
      corta: 'Lee el valor de una posición válida.',
    },
    {
      lineas: [{ n: 30, texto: '    void intercambiar(int i, int j);' }],
      tipo: 'metodo',
      corta: 'Intercambia los valores de dos posiciones válidas.',
    },
    {
      lineas: [{ n: 32, texto: '    void mostrar() const;' }],
      tipo: 'metodo',
      corta: 'Muestra los valores separados por un espacio.',
    },
    {
      lineas: [{ n: 33, texto: '};' }],
      tipo: 'clase',
      corta: 'Cierra la clase. Lleva punto y coma.',
    },
    {
      lineas: [{ n: 35, texto: '#endif' }],
      tipo: 'directiva',
      corta: 'Cierra la guarda de inclusión.',
    },
  ],
};
