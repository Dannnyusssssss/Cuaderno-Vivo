// Estudio de Arreglo.cpp (ejercicio arreglo-copia). Migrado de «línea
// por línea» en el Hito 3.1 C: un tramo por línea, con la explicación de
// entonces como frase corta. «Más teoría» llega con el contenido del Hito 3.2.
// Cada línea guarda su texto: si el archivo cambia, el build se detiene.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_ARREGLO_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/00-bases/arreglo-copia',
  archivo: 'Arreglo.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include <iostream>' }],
      tipo: 'directiva',
      corta: 'Trae `cout` y `endl` para `mostrar`.',
    },
    {
      lineas: [{ n: 2, texto: '#include "Arreglo.h"' }],
      tipo: 'directiva',
      corta: 'Trae la declaración de la clase: aquí van los cuerpos de sus métodos.',
    },
    {
      lineas: [{ n: 4, texto: 'using namespace std;' }],
      tipo: 'declaracion',
      corta: 'Permite escribir `cout` en lugar de `std::cout`.',
    },
    {
      lineas: [{ n: 6, texto: 'Arreglo::Arreglo(int n) {' }],
      tipo: 'constructor',
      corta: 'Cuerpo del constructor: `Arreglo::` dice que pertenece a la clase.',
    },
    {
      lineas: [{ n: 7, texto: '    tam = n;' }],
      tipo: 'sentencia',
      corta: 'Guarda el tamaño.',
    },
    {
      lineas: [{ n: 8, texto: '    datos = new int[tam];' }],
      tipo: 'sentencia',
      corta: 'Pide `tam` enteros seguidos en el heap. `datos` guarda la dirección del primero.',
    },
    {
      lineas: [{ n: 10, texto: '    for (int i = 0; i < tam; i++) {' }],
      tipo: 'sentencia',
      corta: 'Recorre las posiciones de 0 a `tam - 1`.',
    },
    {
      lineas: [{ n: 11, texto: '        *(datos + i) = 0; // datos[i] = 0;' }],
      tipo: 'sentencia',
      corta:
        'Pone 0 en la posición `i`: `*(datos + i)` es lo mismo que `datos[i]`. `new[]` no limpia el bloque, por eso se llena.',
    },
    {
      lineas: [{ n: 12, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el ciclo.',
    },
    {
      lineas: [{ n: 13, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra el constructor.',
    },
    {
      lineas: [{ n: 15, texto: 'Arreglo::Arreglo(const Arreglo& otro) {' }],
      tipo: 'constructor',
      corta:
        'Cuerpo del constructor de copia: `otro` es el objeto que se copia, recibido por referencia (sin copiarlo).',
    },
    {
      lineas: [{ n: 16, texto: '    tam = otro.tam;' }],
      tipo: 'sentencia',
      corta: 'Copia el tamaño.',
    },
    {
      lineas: [{ n: 19, texto: '    datos = new int[tam];' }],
      tipo: 'sentencia',
      corta:
        'Pide un bloque propio. Si solo se copiara el puntero, los dos objetos compartirían el bloque y lo liberarían dos veces.',
    },
    {
      lineas: [{ n: 20, texto: '    for (int i = 0; i < tam; i++) {' }],
      tipo: 'sentencia',
      corta: 'Recorre las posiciones.',
    },
    {
      lineas: [
        { n: 21, texto: '        *(datos + i) = *(otro.datos + i); // datos[i] = otro.datos[i];' },
      ],
      tipo: 'sentencia',
      corta: 'Copia valor por valor del bloque de `otro` al nuevo: eso es la copia profunda.',
    },
    {
      lineas: [{ n: 22, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el ciclo.',
    },
    {
      lineas: [{ n: 23, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra el constructor de copia.',
    },
    {
      lineas: [{ n: 25, texto: 'Arreglo& Arreglo::operator=(const Arreglo& otro) {' }],
      tipo: 'operador',
      corta: 'Cuerpo de `operator=`: el objeto ya existe y ya tiene un bloque propio.',
    },
    {
      lineas: [{ n: 29, texto: '    if (this == &otro) {' }],
      tipo: 'sentencia',
      corta:
        '¿Se asigna a sí mismo (`a = a`)? `this` es la dirección de este objeto; `&otro`, la del otro.',
    },
    {
      lineas: [{ n: 30, texto: '        return *this;' }],
      tipo: 'sentencia',
      corta: 'Si es el mismo, no hay nada que copiar: devuelve el objeto tal cual.',
    },
    {
      lineas: [{ n: 31, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el `if`.',
    },
    {
      lineas: [{ n: 33, texto: '    int* nuevo = new int[otro.tam];' }],
      tipo: 'sentencia',
      corta: 'Primero pide el bloque nuevo, del tamaño del otro.',
    },
    {
      lineas: [{ n: 34, texto: '    for (int i = 0; i < otro.tam; i++) {' }],
      tipo: 'sentencia',
      corta: 'Recorre las posiciones del otro.',
    },
    {
      lineas: [
        { n: 35, texto: '        *(nuevo + i) = *(otro.datos + i); // nuevo[i] = otro.datos[i];' },
      ],
      tipo: 'sentencia',
      corta: 'Copia cada valor al bloque nuevo.',
    },
    {
      lineas: [{ n: 36, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el ciclo.',
    },
    {
      lineas: [{ n: 37, texto: '    delete[] datos;' }],
      tipo: 'sentencia',
      corta: 'Recién ahora libera el bloque viejo, con `delete[]` porque se creó con `new[]`.',
    },
    {
      lineas: [{ n: 38, texto: '    datos = nuevo;' }],
      tipo: 'sentencia',
      corta: 'Se queda con el bloque nuevo.',
    },
    {
      lineas: [{ n: 39, texto: '    tam = otro.tam;' }],
      tipo: 'sentencia',
      corta: 'Y con el tamaño del otro.',
    },
    {
      lineas: [{ n: 40, texto: '    return *this;' }],
      tipo: 'sentencia',
      corta: 'Devuelve el propio objeto (`*this`), para poder encadenar `a = b = c`.',
    },
    {
      lineas: [{ n: 41, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `operator=`.',
    },
    {
      lineas: [{ n: 43, texto: 'Arreglo::~Arreglo() {' }],
      tipo: 'destructor',
      corta: 'Cuerpo del destructor: lleva `~` y no recibe nada.',
    },
    {
      lineas: [{ n: 45, texto: '    delete[] datos;' }],
      tipo: 'sentencia',
      corta:
        'Libera el bloque con `delete[]`. Cada objeto libera el suyo: por eso cada uno necesita un bloque propio.',
    },
    {
      lineas: [{ n: 46, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra el destructor.',
    },
    {
      lineas: [{ n: 48, texto: 'int Arreglo::getTam() const {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `getTam`.',
    },
    {
      lineas: [{ n: 49, texto: '    return tam;' }],
      tipo: 'sentencia',
      corta: 'Devuelve el tamaño.',
    },
    {
      lineas: [{ n: 50, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `getTam`.',
    },
    {
      lineas: [{ n: 52, texto: 'bool Arreglo::indiceValido(int indice) const {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `indiceValido`.',
    },
    {
      lineas: [{ n: 53, texto: '    return indice >= 0 && indice < tam;' }],
      tipo: 'sentencia',
      corta: 'Verdadero solo si el índice está dentro del arreglo.',
    },
    {
      lineas: [{ n: 54, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `indiceValido`.',
    },
    {
      lineas: [{ n: 56, texto: 'void Arreglo::asignar(int indice, int valor) {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `asignar`.',
    },
    {
      lineas: [{ n: 57, texto: '    *(datos + indice) = valor; // datos[indice] = valor;' }],
      tipo: 'sentencia',
      corta: 'Escribe `valor` en la posición `indice` (`datos[indice]`).',
    },
    {
      lineas: [{ n: 58, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `asignar`.',
    },
    {
      lineas: [{ n: 60, texto: 'int Arreglo::obtener(int indice) const {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `obtener`.',
    },
    {
      lineas: [{ n: 61, texto: '    return *(datos + indice); // return datos[indice];' }],
      tipo: 'sentencia',
      corta: 'Lee la posición `indice` y devuelve su valor.',
    },
    {
      lineas: [{ n: 62, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `obtener`.',
    },
    {
      lineas: [{ n: 64, texto: 'void Arreglo::intercambiar(int i, int j) {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `intercambiar`.',
    },
    {
      lineas: [{ n: 65, texto: '    int aux = *(datos + i); // int aux = datos[i];' }],
      tipo: 'sentencia',
      corta: 'Guarda el valor de la posición `i` en `aux`, para no perderlo.',
    },
    {
      lineas: [{ n: 66, texto: '    *(datos + i) = *(datos + j); // datos[i] = datos[j];' }],
      tipo: 'sentencia',
      corta: 'Copia el valor de `j` en `i`.',
    },
    {
      lineas: [{ n: 67, texto: '    *(datos + j) = aux; // datos[j] = aux;' }],
      tipo: 'sentencia',
      corta: 'Pone en `j` el valor guardado.',
    },
    {
      lineas: [{ n: 68, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `intercambiar`.',
    },
    {
      lineas: [{ n: 70, texto: 'void Arreglo::mostrar() const {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `mostrar`: `const`, solo lee.',
    },
    {
      lineas: [{ n: 71, texto: '    for (int i = 0; i < tam; i++) {' }],
      tipo: 'sentencia',
      corta: 'Recorre las posiciones.',
    },
    {
      lineas: [{ n: 72, texto: '        if (i > 0) {' }],
      tipo: 'sentencia',
      corta: 'Antes de cada valor, menos el primero…',
    },
    {
      lineas: [{ n: 73, texto: '            cout << " ";' }],
      tipo: 'sentencia',
      corta: '…escribe un espacio.',
    },
    {
      lineas: [{ n: 74, texto: '        }' }],
      tipo: 'cierre',
      corta: 'Cierra el `if`.',
    },
    {
      lineas: [{ n: 75, texto: '        cout << *(datos + i); // datos[i]' }],
      tipo: 'sentencia',
      corta: 'Escribe el valor de la posición `i`.',
    },
    {
      lineas: [{ n: 76, texto: '    }' }],
      tipo: 'cierre',
      corta: 'Cierra el ciclo.',
    },
    {
      lineas: [{ n: 77, texto: '    cout << endl;' }],
      tipo: 'sentencia',
      corta: 'Termina la línea.',
    },
    {
      lineas: [{ n: 78, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `mostrar`.',
    },
  ],
};
