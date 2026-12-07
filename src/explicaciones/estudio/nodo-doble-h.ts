// Estudio de NodoDoble.h (ejercicio lista-doble, Unidad 1.3): el nodo de la
// lista doble, con un puntero hacia cada lado. Cada línea guarda su texto: si el
// archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_NODO_DOBLE_H: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-3-listas/lista-doble',
  archivo: 'NodoDoble.h',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#ifndef NODODOBLE_H' },
        { n: 2, texto: '#define NODODOBLE_H' },
        { n: 26, texto: '#endif' },
      ],
      tipo: 'directiva',
      corta: 'La guarda de inclusión, como en todo `.h`: la clase se declara una sola vez.',
    },
    {
      lineas: [
        { n: 5, texto: 'class NodoDoble {' },
        { n: 24, texto: '};' },
      ],
      tipo: 'clase',
      corta:
        'El nodo de la lista doble. Es el `Nodo` de la Unidad 0 con un puntero más: el que vuelve al anterior.',
    },
    {
      lineas: [{ n: 6, texto: 'private:' }],
      tipo: 'visibilidad',
      corta: 'Los tres atributos son privados: los enlaces solo cambian con `setAnt` y `setSig`.',
    },
    {
      lineas: [{ n: 7, texto: '    int dato;' }],
      tipo: 'atributo',
      corta: 'El número que guarda el nodo.',
    },
    {
      lineas: [{ n: 8, texto: '    NodoDoble* ant;' }],
      tipo: 'atributo',
      corta:
        '`ant` guarda la dirección del nodo anterior, o `NULL` en el primero. Es lo que permite recorrer la lista de vuelta.',
      mas: {
        porque:
          'En la lista simple, para quitar un nodo hace falta el de antes, y llegar a él obliga a recorrer desde el principio. Con `ant`, cada nodo sabe quién lo precede.',
        memoria:
          'Cada nodo ocupa un puntero más: con 1000 nodos son 1000 direcciones extra. Es el precio de poder ir y volver.',
        error:
          'Cada enlace ahora existe dos veces: `a->sig` apunta a `b` y `b->ant` apunta a `a`. Cambiar uno y olvidar el otro deja la lista bien de ida y rota de vuelta.',
      },
    },
    {
      lineas: [{ n: 9, texto: '    NodoDoble* sig;' }],
      tipo: 'atributo',
      corta:
        '`sig` guarda la dirección del nodo siguiente, o `NULL` en el último, igual que en la lista simple.',
    },
    {
      lineas: [{ n: 11, texto: 'public:' }],
      tipo: 'visibilidad',
      corta: 'La interfaz pública: constructor, getters y los dos `set` de los enlaces.',
    },
    {
      lineas: [{ n: 13, texto: '    NodoDoble(int valor);' }],
      tipo: 'constructor',
      corta:
        'Crea el nodo con su dato y los dos enlaces en `NULL`: recién creado, no está unido a nadie.',
    },
    {
      lineas: [
        { n: 15, texto: '    int getDato() const;' },
        { n: 17, texto: '    NodoDoble* getAnt() const;' },
        { n: 19, texto: '    NodoDoble* getSig() const;' },
      ],
      tipo: 'metodos',
      corta:
        'Los tres getters, con `const`: el dato, la dirección del anterior y la del siguiente. Devuelven direcciones, no copias de nodos.',
    },
    {
      lineas: [
        { n: 21, texto: '    void setAnt(NodoDoble* anterior);' },
        { n: 23, texto: '    void setSig(NodoDoble* siguiente);' },
      ],
      tipo: 'metodos',
      corta:
        'Los dos `set` de los enlaces. Para unir `a` y `b` hacen falta dos llamadas: `a->setSig(b)` y `b->setAnt(a)`.',
      mas: {
        como: 'Los parámetros se llaman `anterior` y `siguiente`, no `ant` y `sig`, para no tapar a los atributos (regla del curso).',
        porque:
          'No hay `setDato`: en esta lista, para cambiar un número se elimina y se vuelve a insertar. Una clase muestra solo lo que su lista necesita.',
      },
    },
  ],
};
