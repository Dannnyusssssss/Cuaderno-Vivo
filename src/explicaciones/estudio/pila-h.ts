// Estudio de Pila.h (ejercicio expresiones, Unidad 1.4.3): la pila dinámica de
// 1.4.2 como plantilla, entera en el .h, para guardar char, int o string. Los
// métodos que repiten los de PilaDinamica van en tramos grandes. Cada línea
// guarda su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_PILA_H: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-4-pilas/expresiones',
  archivo: 'Pila.h',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#ifndef PILA_H' },
        { n: 2, texto: '#define PILA_H' },
        { n: 4, texto: '#include <cstddef>' },
        { n: 126, texto: '#endif' },
      ],
      tipo: 'directiva',
      corta: 'La guarda de inclusión y `<cstddef>` para `NULL`.',
    },
    {
      lineas: [
        { n: 7, texto: 'template <typename T>' },
        { n: 8, texto: 'class NodoPila {' },
        { n: 22, texto: '};' },
      ],
      tipo: 'clase',
      corta:
        'El `Nodo` de siempre, pero con el dato de tipo `T`: `NodoPila<char>` guarda un carácter, `NodoPila<int>` un número.',
      mas: {
        como: '`template <typename T>` va delante de la clase: `T` es un tipo que se elige al usarla. El compilador escribe una clase distinta por cada tipo que se use (lo viste en 1.1.2).',
      },
    },
    {
      lineas: [
        { n: 9, texto: 'private:' },
        { n: 10, texto: '    T dato;' },
        { n: 11, texto: '    NodoPila<T>* sig;' },
      ],
      tipo: 'atributo',
      corta: 'Un dato de tipo `T` y la dirección del nodo de abajo, del mismo tipo de nodo.',
    },
    {
      lineas: [
        { n: 13, texto: 'public:' },
        { n: 15, texto: '    NodoPila(const T& valor);' },
        { n: 17, texto: '    T getDato() const;' },
        { n: 19, texto: '    NodoPila<T>* getSig() const;' },
        { n: 21, texto: '    void setSig(NodoPila<T>* siguiente);' },
      ],
      tipo: 'metodos',
      corta:
        'Constructor, getters y `setSig`. El constructor recibe `const T&`: con un `string` no hace una copia de más.',
    },
    {
      lineas: [
        { n: 27, texto: 'template <typename T>' },
        { n: 28, texto: 'class Pila {' },
        { n: 48, texto: '};' },
      ],
      tipo: 'clase',
      corta:
        'La pila dinámica de 1.4.2 para cualquier tipo. Las expresiones usan `Pila<char>` (operadores), `Pila<int>` (números) y `Pila<string>`.',
    },
    {
      lineas: [
        { n: 29, texto: 'private:' },
        { n: 30, texto: '    NodoPila<T>* tope;' },
        { n: 31, texto: '    int cantidad;' },
      ],
      tipo: 'atributo',
      corta: 'Lo mismo que `PilaDinamica`: la dirección del nodo de la cima y cuántos hay.',
    },
    {
      lineas: [
        { n: 33, texto: 'public:' },
        { n: 35, texto: '    Pila();' },
        { n: 37, texto: '    ~Pila();' },
        { n: 39, texto: '    bool estaVacia() const;' },
        { n: 41, texto: '    int getCantidad() const;' },
        { n: 43, texto: '    void apilar(const T& valor);' },
        { n: 45, texto: '    bool desapilar(T& valor);' },
        { n: 47, texto: '    bool cima(T& valor) const;' },
      ],
      tipo: 'metodos',
      corta:
        'La interfaz de toda pila. `desapilar` y `cima` dejan el dato en un `T&` y devuelven `false` si no hay nada.',
    },
    {
      lineas: [
        { n: 50, texto: 'template <typename T>' },
        { n: 51, texto: 'NodoPila<T>::NodoPila(const T& valor) {' },
        { n: 52, texto: '    dato = valor;' },
        { n: 53, texto: '    sig = NULL;' },
        { n: 54, texto: '}' },
        { n: 56, texto: 'template <typename T>' },
        { n: 57, texto: 'T NodoPila<T>::getDato() const {' },
        { n: 58, texto: '    return dato;' },
        { n: 59, texto: '}' },
        { n: 61, texto: 'template <typename T>' },
        { n: 62, texto: 'NodoPila<T>* NodoPila<T>::getSig() const {' },
        { n: 63, texto: '    return sig;' },
        { n: 64, texto: '}' },
        { n: 66, texto: 'template <typename T>' },
        { n: 67, texto: 'void NodoPila<T>::setSig(NodoPila<T>* siguiente) {' },
        { n: 68, texto: '    sig = siguiente;' },
        { n: 69, texto: '}' },
      ],
      tipo: 'metodos',
      corta:
        'Los métodos del nodo, aquí mismo y no en un `.cpp`. Cada uno repite `template <typename T>` y se nombra `NodoPila<T>::`.',
      mas: {
        porque:
          'Una plantilla no es código todavía: el compilador genera `NodoPila<char>` cuando un `.cpp` la usa, y para eso tiene que ver la implementación. Si los métodos estuvieran en otro `.cpp`, el enlazador no los encontraría.',
      },
    },
    {
      lineas: [
        { n: 71, texto: 'template <typename T>' },
        { n: 72, texto: 'Pila<T>::Pila() {' },
        { n: 73, texto: '    tope = NULL;' },
        { n: 74, texto: '    cantidad = 0;' },
        { n: 75, texto: '}' },
      ],
      tipo: 'constructor',
      corta: 'La pila vacía.',
    },
    {
      lineas: [
        { n: 77, texto: 'template <typename T>' },
        { n: 78, texto: 'Pila<T>::~Pila() {' },
        { n: 79, texto: '    while (tope != NULL) {' },
        { n: 80, texto: '        NodoPila<T>* aux = tope;' },
        { n: 81, texto: '        tope = tope->getSig();' },
        { n: 82, texto: '        delete aux;' },
        { n: 83, texto: '    }' },
        { n: 84, texto: '}' },
      ],
      tipo: 'destructor',
      corta:
        'Libera los nodos que queden. Por eso las funciones de expresiones pueden terminar con datos en la pila sin dejar fugas.',
    },
    {
      lineas: [
        { n: 86, texto: 'template <typename T>' },
        { n: 87, texto: 'bool Pila<T>::estaVacia() const {' },
        { n: 88, texto: '    return tope == NULL;' },
        { n: 89, texto: '}' },
        { n: 91, texto: 'template <typename T>' },
        { n: 92, texto: 'int Pila<T>::getCantidad() const {' },
        { n: 93, texto: '    return cantidad;' },
        { n: 94, texto: '}' },
      ],
      tipo: 'metodos',
      corta: 'Las dos preguntas, como en `PilaDinamica`.',
    },
    {
      lineas: [
        { n: 96, texto: 'template <typename T>' },
        { n: 97, texto: 'void Pila<T>::apilar(const T& valor) {' },
        { n: 98, texto: '    NodoPila<T>* nuevo = new NodoPila<T>(valor);' },
        { n: 99, texto: '    nuevo->setSig(tope);' },
        { n: 100, texto: '    tope = nuevo;' },
        { n: 101, texto: '    cantidad++;' },
        { n: 102, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'El mismo `apilar` de 1.4.2: nodo nuevo, se engancha sobre la cima y pasa a ser la cima. Solo cambia el tipo del nodo.',
    },
    {
      lineas: [
        { n: 104, texto: 'template <typename T>' },
        { n: 105, texto: 'bool Pila<T>::desapilar(T& valor) {' },
        { n: 106, texto: '    if (estaVacia()) {' },
        { n: 107, texto: '        return false;' },
        { n: 108, texto: '    }' },
        { n: 109, texto: '    NodoPila<T>* aux = tope;' },
        { n: 110, texto: '    valor = aux->getDato();' },
        { n: 111, texto: '    tope = tope->getSig();' },
        { n: 112, texto: '    delete aux;' },
        { n: 113, texto: '    cantidad--;' },
        { n: 114, texto: '    return true;' },
        { n: 115, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'El mismo `desapilar`: `aux` guarda la cima, el dato sale por `valor`, `tope` baja y se libera el nodo.',
      mas: {
        como: 'Las expresiones lo usan dentro de las condiciones: `while (pila.desapilar(cima) && …)` saca un símbolo por vuelta y para cuando la pila se vacía, porque entonces devuelve `false`.',
      },
    },
    {
      lineas: [
        { n: 117, texto: 'template <typename T>' },
        { n: 118, texto: 'bool Pila<T>::cima(T& valor) const {' },
        { n: 119, texto: '    if (estaVacia()) {' },
        { n: 120, texto: '        return false;' },
        { n: 121, texto: '    }' },
        { n: 122, texto: '    valor = tope->getDato();' },
        { n: 123, texto: '    return true;' },
        { n: 124, texto: '}' },
      ],
      tipo: 'metodo',
      corta:
        'Mira la cima sin quitarla. El conversor la usa para decidir si un operador sale antes de apilar el nuevo.',
    },
  ],
};
