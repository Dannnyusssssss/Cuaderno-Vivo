// Estudio de Nodo.cpp (ejercicio nodo-cadena). Migrado de «línea
// por línea» en el Hito 3.1 C: un tramo por línea, con la explicación de
// entonces como frase corta. «Más teoría» llega con el contenido del Hito 3.2.
// Cada línea guarda su texto: si el archivo cambia, el build se detiene.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_NODO_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
  archivo: 'Nodo.cpp',
  tramos: [
    {
      lineas: [{ n: 1, texto: '#include "Nodo.h"' }],
      tipo: 'directiva',
      corta:
        'Trae la declaración de la clase: aquí se escriben los cuerpos de lo que `Nodo.h` prometió.',
    },
    {
      lineas: [{ n: 2, texto: '#include <cstddef>' }],
      tipo: 'directiva',
      corta: 'Trae la definición de `NULL`.',
    },
    {
      lineas: [{ n: 4, texto: 'Nodo::Nodo(int valor) {' }],
      tipo: 'constructor',
      corta: 'Cuerpo del constructor. `Nodo::` dice que pertenece a la clase `Nodo`.',
    },
    {
      lineas: [{ n: 5, texto: '    dato = valor;' }],
      tipo: 'sentencia',
      corta: 'Guarda en la casilla `dato` el número recibido.',
    },
    {
      lineas: [{ n: 6, texto: '    sig = NULL;' }],
      tipo: 'sentencia',
      corta:
        'El nodo nace solo: sin siguiente. Sin esta línea, `sig` tendría basura y seguirlo sería un error.',
    },
    {
      lineas: [{ n: 7, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra el constructor.',
    },
    {
      lineas: [{ n: 9, texto: 'int Nodo::getDato() const {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `getDato`, con el mismo `const` de la declaración.',
    },
    {
      lineas: [{ n: 10, texto: '    return dato;' }],
      tipo: 'sentencia',
      corta: 'Devuelve una copia del número guardado.',
    },
    {
      lineas: [{ n: 11, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `getDato`.',
    },
    {
      lineas: [{ n: 13, texto: 'Nodo* Nodo::getSig() const {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `getSig`: devuelve un `Nodo*`, una dirección.',
    },
    {
      lineas: [{ n: 14, texto: '    return sig;' }],
      tipo: 'sentencia',
      corta: 'Devuelve la dirección del siguiente nodo (o `NULL`).',
    },
    {
      lineas: [{ n: 15, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `getSig`.',
    },
    {
      lineas: [{ n: 17, texto: 'void Nodo::setDato(int valor) {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `setDato`. No devuelve nada: `void`.',
    },
    {
      lineas: [{ n: 18, texto: '    dato = valor;' }],
      tipo: 'sentencia',
      corta: 'Reemplaza el número guardado.',
    },
    {
      lineas: [{ n: 19, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `setDato`.',
    },
    {
      lineas: [{ n: 21, texto: 'void Nodo::setSig(Nodo* siguiente) {' }],
      tipo: 'metodo',
      corta: 'Cuerpo de `setSig`: recibe la dirección del nodo que irá después.',
    },
    {
      lineas: [{ n: 22, texto: '    sig = siguiente;' }],
      tipo: 'sentencia',
      corta: 'Guarda esa dirección en `sig`. Desde ahora, seguir `sig` lleva a ese nodo.',
    },
    {
      lineas: [{ n: 23, texto: '}' }],
      tipo: 'cierre',
      corta: 'Cierra `setSig`.',
    },
  ],
};
