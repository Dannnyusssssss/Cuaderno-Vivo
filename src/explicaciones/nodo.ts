// La clase Nodo línea por línea (Nodo.h y Nodo.cpp del ejercicio nodo-cadena).
// Cada entrada guarda el texto de su línea: si el archivo cambia, el build se
// detiene hasta revisar la explicación.

import type { DefinicionLineaPorLinea } from '../lib/linea-por-linea.ts';

export const LINEA_POR_LINEA_NODO: DefinicionLineaPorLinea = {
  titulo: 'La clase Nodo, línea por línea',
  ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
  archivos: [
    {
      archivo: 'Nodo.h',
      lineas: [
        {
          linea: 1,
          texto: '#ifndef NODO_H',
          explica:
            'Guarda de inclusión: si `NODO_H` todavía no está definido, se lee lo que sigue. Evita declarar la clase dos veces cuando varios archivos incluyen `Nodo.h`.',
        },
        {
          linea: 2,
          texto: '#define NODO_H',
          explica: 'Define `NODO_H` para que la próxima inclusión salte todo hasta el `#endif`.',
        },
        {
          linea: 5,
          texto: 'class Nodo {',
          explica:
            'Abre el molde. Cada objeto Nodo (por ejemplo, el que crea `new Nodo(...)`) es una cajita con este formato: un dato y un enlace.',
        },
        {
          linea: 6,
          texto: 'private:',
          explica:
            'Lo que sigue es privado: solo el propio nodo toca sus campos. Desde afuera se usan los métodos públicos.',
        },
        {
          linea: 7,
          texto: '    int dato;',
          explica: 'Primera casilla: el número que guarda el nodo.',
        },
        {
          linea: 8,
          texto: '    Nodo* sig;',
          explica:
            'Segunda casilla: un puntero a otro `Nodo`. Guarda una dirección, no un nodo entero; vale `NULL` si no hay siguiente.',
        },
        {
          linea: 10,
          texto: 'public:',
          explica: 'Lo que sigue se puede llamar desde afuera de la clase.',
        },
        {
          linea: 12,
          texto: '    Nodo(int valor);',
          explica:
            'Declara el constructor: corre al crear un nodo, por ejemplo con `new Nodo(12)`. Su cuerpo está en `Nodo.cpp`.',
        },
        {
          linea: 14,
          texto: '    int getDato() const;',
          explica: 'Getter del dato. `const` promete que no cambia el nodo: solo lo lee.',
        },
        {
          linea: 16,
          texto: '    Nodo* getSig() const;',
          explica:
            'Devuelve la dirección del siguiente. Con ella se avanza por la cadena: `aux = aux->getSig();`.',
        },
        {
          linea: 18,
          texto: '    void setDato(int valor);',
          explica: 'Setter del dato: guarda otro número en el nodo.',
        },
        {
          linea: 20,
          texto: '    void setSig(Nodo* siguiente);',
          explica:
            'Cambia a quién apunta el enlace. `a->setSig(b)` une `a` con `b`: no copia ni mueve nodos, solo guarda otra dirección.',
        },
        {
          linea: 21,
          texto: '};',
          explica: 'Cierra la clase. Lleva punto y coma.',
        },
        {
          linea: 23,
          texto: '#endif',
          explica: 'Cierra la guarda de inclusión que abrió `#ifndef`.',
        },
      ],
    },
    {
      archivo: 'Nodo.cpp',
      lineas: [
        {
          linea: 1,
          texto: '#include "Nodo.h"',
          explica:
            'Trae la declaración de la clase: aquí se escriben los cuerpos de lo que `Nodo.h` prometió.',
        },
        {
          linea: 2,
          texto: '#include <cstddef>',
          explica: 'Trae la definición de `NULL`.',
        },
        {
          linea: 4,
          texto: 'Nodo::Nodo(int valor) {',
          explica: 'Cuerpo del constructor. `Nodo::` dice que pertenece a la clase `Nodo`.',
        },
        {
          linea: 5,
          texto: '    dato = valor;',
          explica: 'Guarda en la casilla `dato` el número recibido.',
        },
        {
          linea: 6,
          texto: '    sig = NULL;',
          explica:
            'El nodo nace solo: sin siguiente. Sin esta línea, `sig` tendría basura y seguirlo sería un error.',
        },
        {
          linea: 7,
          texto: '}',
          explica: 'Cierra el constructor.',
        },
        {
          linea: 9,
          texto: 'int Nodo::getDato() const {',
          explica: 'Cuerpo de `getDato`, con el mismo `const` de la declaración.',
        },
        {
          linea: 10,
          texto: '    return dato;',
          explica: 'Devuelve una copia del número guardado.',
        },
        {
          linea: 11,
          texto: '}',
          explica: 'Cierra `getDato`.',
        },
        {
          linea: 13,
          texto: 'Nodo* Nodo::getSig() const {',
          explica: 'Cuerpo de `getSig`: devuelve un `Nodo*`, una dirección.',
        },
        {
          linea: 14,
          texto: '    return sig;',
          explica: 'Devuelve la dirección del siguiente nodo (o `NULL`).',
        },
        {
          linea: 15,
          texto: '}',
          explica: 'Cierra `getSig`.',
        },
        {
          linea: 17,
          texto: 'void Nodo::setDato(int valor) {',
          explica: 'Cuerpo de `setDato`. No devuelve nada: `void`.',
        },
        {
          linea: 18,
          texto: '    dato = valor;',
          explica: 'Reemplaza el número guardado.',
        },
        {
          linea: 19,
          texto: '}',
          explica: 'Cierra `setDato`.',
        },
        {
          linea: 21,
          texto: 'void Nodo::setSig(Nodo* siguiente) {',
          explica: 'Cuerpo de `setSig`: recibe la dirección del nodo que irá después.',
        },
        {
          linea: 22,
          texto: '    sig = siguiente;',
          explica: 'Guarda esa dirección en `sig`. Desde ahora, seguir `sig` lleva a ese nodo.',
        },
        {
          linea: 23,
          texto: '}',
          explica: 'Cierra `setSig`.',
        },
      ],
    },
  ],
};
