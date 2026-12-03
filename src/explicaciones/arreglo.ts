// La clase Arreglo línea por línea (Arreglo.h y Arreglo.cpp del ejercicio
// arreglo-copia). Cada entrada guarda el texto de su línea: si el archivo cambia,
// el build se detiene hasta revisar la explicación.

import type { DefinicionLineaPorLinea } from '../lib/linea-por-linea.ts';

export const LINEA_POR_LINEA_ARREGLO: DefinicionLineaPorLinea = {
  titulo: 'La clase Arreglo, línea por línea',
  ejercicio: 'estructura-de-datos/00-bases/arreglo-copia',
  archivos: [
    {
      archivo: 'Arreglo.h',
      lineas: [
        {
          linea: 1,
          texto: '#ifndef ARREGLO_H',
          explica:
            'Guarda de inclusión: si `ARREGLO_H` no está definido, se lee la clase; así no se declara dos veces.',
        },
        {
          linea: 2,
          texto: '#define ARREGLO_H',
          explica: 'Define `ARREGLO_H` para que la próxima inclusión salte hasta el `#endif`.',
        },
        {
          linea: 6,
          texto: 'class Arreglo {',
          explica:
            'Abre la clase: un arreglo de enteros en el heap que administra su propia memoria.',
        },
        {
          linea: 7,
          texto: 'private:',
          explica: 'Los campos son privados: solo los métodos de la clase los tocan.',
        },
        {
          linea: 8,
          texto: '    int* datos;',
          explica:
            'Puntero al primer entero del bloque del heap. En `main` el objeto vive en la pila; sus enteros, siempre en el heap.',
        },
        { linea: 9, texto: '    int tam;', explica: 'Cuántos enteros tiene el bloque.' },
        { linea: 11, texto: 'public:', explica: 'Lo que sigue se usa desde afuera.' },
        {
          linea: 14,
          texto: '    Arreglo(int n);',
          explica: 'Constructor: pide un bloque de `n` enteros en el heap.',
        },
        {
          linea: 16,
          texto: '    Arreglo(const Arreglo& otro);',
          explica:
            'Constructor de copia: corre en `Arreglo copia = original;`. Pide un bloque propio y copia los valores (copia profunda).',
        },
        {
          linea: 18,
          texto: '    Arreglo& operator=(const Arreglo& otro);',
          explica:
            'Asignación entre dos objetos que ya existen (`otro = copia;`). Devuelve el propio objeto, por referencia.',
        },
        {
          linea: 20,
          texto: '    ~Arreglo();',
          explica:
            'Destructor: corre solo cuando el objeto se destruye (al salir de su ámbito o, si se creó con `new`, con `delete`) y libera el bloque.',
        },
        {
          linea: 22,
          texto: '    int getTam() const;',
          explica: 'Getter del tamaño; `const` promete no cambiar el objeto.',
        },
        {
          linea: 24,
          texto: '    bool indiceValido(int indice) const;',
          explica: 'Dice si un índice está entre 0 y `tam - 1`.',
        },
        {
          linea: 26,
          texto: '    void asignar(int indice, int valor);',
          explica: 'Escribe un valor en una posición válida.',
        },
        {
          linea: 28,
          texto: '    int obtener(int indice) const;',
          explica: 'Lee el valor de una posición válida.',
        },
        {
          linea: 30,
          texto: '    void intercambiar(int i, int j);',
          explica: 'Intercambia los valores de dos posiciones válidas.',
        },
        {
          linea: 32,
          texto: '    void mostrar() const;',
          explica: 'Muestra los valores separados por un espacio.',
        },
        { linea: 33, texto: '};', explica: 'Cierra la clase. Lleva punto y coma.' },
        { linea: 35, texto: '#endif', explica: 'Cierra la guarda de inclusión.' },
      ],
    },
    {
      archivo: 'Arreglo.cpp',
      lineas: [
        { linea: 1, texto: '#include <iostream>', explica: 'Trae `cout` y `endl` para `mostrar`.' },
        {
          linea: 2,
          texto: '#include "Arreglo.h"',
          explica: 'Trae la declaración de la clase: aquí van los cuerpos de sus métodos.',
        },
        {
          linea: 4,
          texto: 'using namespace std;',
          explica: 'Permite escribir `cout` en lugar de `std::cout`.',
        },
        {
          linea: 6,
          texto: 'Arreglo::Arreglo(int n) {',
          explica: 'Cuerpo del constructor: `Arreglo::` dice que pertenece a la clase.',
        },
        { linea: 7, texto: '    tam = n;', explica: 'Guarda el tamaño.' },
        {
          linea: 8,
          texto: '    datos = new int[tam];',
          explica:
            'Pide `tam` enteros seguidos en el heap. `datos` guarda la dirección del primero.',
        },
        {
          linea: 10,
          texto: '    for (int i = 0; i < tam; i++) {',
          explica: 'Recorre las posiciones de 0 a `tam - 1`.',
        },
        {
          linea: 11,
          texto: '        *(datos + i) = 0; // datos[i] = 0;',
          explica:
            'Pone 0 en la posición `i`: `*(datos + i)` es lo mismo que `datos[i]`. `new[]` no limpia el bloque, por eso se llena.',
        },
        { linea: 12, texto: '    }', explica: 'Cierra el ciclo.' },
        { linea: 13, texto: '}', explica: 'Cierra el constructor.' },
        {
          linea: 15,
          texto: 'Arreglo::Arreglo(const Arreglo& otro) {',
          explica:
            'Cuerpo del constructor de copia: `otro` es el objeto que se copia, recibido por referencia (sin copiarlo).',
        },
        { linea: 16, texto: '    tam = otro.tam;', explica: 'Copia el tamaño.' },
        {
          linea: 19,
          texto: '    datos = new int[tam];',
          explica:
            'Pide un bloque propio. Si solo se copiara el puntero, los dos objetos compartirían el bloque y lo liberarían dos veces.',
        },
        {
          linea: 20,
          texto: '    for (int i = 0; i < tam; i++) {',
          explica: 'Recorre las posiciones.',
        },
        {
          linea: 21,
          texto: '        *(datos + i) = *(otro.datos + i); // datos[i] = otro.datos[i];',
          explica: 'Copia valor por valor del bloque de `otro` al nuevo: eso es la copia profunda.',
        },
        { linea: 22, texto: '    }', explica: 'Cierra el ciclo.' },
        { linea: 23, texto: '}', explica: 'Cierra el constructor de copia.' },
        {
          linea: 25,
          texto: 'Arreglo& Arreglo::operator=(const Arreglo& otro) {',
          explica: 'Cuerpo de `operator=`: el objeto ya existe y ya tiene un bloque propio.',
        },
        {
          linea: 29,
          texto: '    if (this == &otro) {',
          explica:
            '¿Se asigna a sí mismo (`a = a`)? `this` es la dirección de este objeto; `&otro`, la del otro.',
        },
        {
          linea: 30,
          texto: '        return *this;',
          explica: 'Si es el mismo, no hay nada que copiar: devuelve el objeto tal cual.',
        },
        { linea: 31, texto: '    }', explica: 'Cierra el `if`.' },
        {
          linea: 33,
          texto: '    int* nuevo = new int[otro.tam];',
          explica: 'Primero pide el bloque nuevo, del tamaño del otro.',
        },
        {
          linea: 34,
          texto: '    for (int i = 0; i < otro.tam; i++) {',
          explica: 'Recorre las posiciones del otro.',
        },
        {
          linea: 35,
          texto: '        *(nuevo + i) = *(otro.datos + i); // nuevo[i] = otro.datos[i];',
          explica: 'Copia cada valor al bloque nuevo.',
        },
        { linea: 36, texto: '    }', explica: 'Cierra el ciclo.' },
        {
          linea: 37,
          texto: '    delete[] datos;',
          explica:
            'Recién ahora libera el bloque viejo, con `delete[]` porque se creó con `new[]`.',
        },
        { linea: 38, texto: '    datos = nuevo;', explica: 'Se queda con el bloque nuevo.' },
        { linea: 39, texto: '    tam = otro.tam;', explica: 'Y con el tamaño del otro.' },
        {
          linea: 40,
          texto: '    return *this;',
          explica: 'Devuelve el propio objeto (`*this`), para poder encadenar `a = b = c`.',
        },
        { linea: 41, texto: '}', explica: 'Cierra `operator=`.' },
        {
          linea: 43,
          texto: 'Arreglo::~Arreglo() {',
          explica: 'Cuerpo del destructor: lleva `~` y no recibe nada.',
        },
        {
          linea: 45,
          texto: '    delete[] datos;',
          explica:
            'Libera el bloque con `delete[]`. Cada objeto libera el suyo: por eso cada uno necesita un bloque propio.',
        },
        { linea: 46, texto: '}', explica: 'Cierra el destructor.' },
        { linea: 48, texto: 'int Arreglo::getTam() const {', explica: 'Cuerpo de `getTam`.' },
        { linea: 49, texto: '    return tam;', explica: 'Devuelve el tamaño.' },
        { linea: 50, texto: '}', explica: 'Cierra `getTam`.' },
        {
          linea: 52,
          texto: 'bool Arreglo::indiceValido(int indice) const {',
          explica: 'Cuerpo de `indiceValido`.',
        },
        {
          linea: 53,
          texto: '    return indice >= 0 && indice < tam;',
          explica: 'Verdadero solo si el índice está dentro del arreglo.',
        },
        { linea: 54, texto: '}', explica: 'Cierra `indiceValido`.' },
        {
          linea: 56,
          texto: 'void Arreglo::asignar(int indice, int valor) {',
          explica: 'Cuerpo de `asignar`.',
        },
        {
          linea: 57,
          texto: '    *(datos + indice) = valor; // datos[indice] = valor;',
          explica: 'Escribe `valor` en la posición `indice` (`datos[indice]`).',
        },
        { linea: 58, texto: '}', explica: 'Cierra `asignar`.' },
        {
          linea: 60,
          texto: 'int Arreglo::obtener(int indice) const {',
          explica: 'Cuerpo de `obtener`.',
        },
        {
          linea: 61,
          texto: '    return *(datos + indice); // return datos[indice];',
          explica: 'Lee la posición `indice` y devuelve su valor.',
        },
        { linea: 62, texto: '}', explica: 'Cierra `obtener`.' },
        {
          linea: 64,
          texto: 'void Arreglo::intercambiar(int i, int j) {',
          explica: 'Cuerpo de `intercambiar`.',
        },
        {
          linea: 65,
          texto: '    int aux = *(datos + i); // int aux = datos[i];',
          explica: 'Guarda el valor de la posición `i` en `aux`, para no perderlo.',
        },
        {
          linea: 66,
          texto: '    *(datos + i) = *(datos + j); // datos[i] = datos[j];',
          explica: 'Copia el valor de `j` en `i`.',
        },
        {
          linea: 67,
          texto: '    *(datos + j) = aux; // datos[j] = aux;',
          explica: 'Pone en `j` el valor guardado.',
        },
        { linea: 68, texto: '}', explica: 'Cierra `intercambiar`.' },
        {
          linea: 70,
          texto: 'void Arreglo::mostrar() const {',
          explica: 'Cuerpo de `mostrar`: `const`, solo lee.',
        },
        {
          linea: 71,
          texto: '    for (int i = 0; i < tam; i++) {',
          explica: 'Recorre las posiciones.',
        },
        {
          linea: 72,
          texto: '        if (i > 0) {',
          explica: 'Antes de cada valor, menos el primero…',
        },
        { linea: 73, texto: '            cout << " ";', explica: '…escribe un espacio.' },
        { linea: 74, texto: '        }', explica: 'Cierra el `if`.' },
        {
          linea: 75,
          texto: '        cout << *(datos + i); // datos[i]',
          explica: 'Escribe el valor de la posición `i`.',
        },
        { linea: 76, texto: '    }', explica: 'Cierra el ciclo.' },
        { linea: 77, texto: '    cout << endl;', explica: 'Termina la línea.' },
        { linea: 78, texto: '}', explica: 'Cierra `mostrar`.' },
      ],
    },
  ],
};
