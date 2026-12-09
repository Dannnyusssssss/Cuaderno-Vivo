// Estudio de ColaCircular.h (ejercicio cola-estatica, Unidad 1.5.1): la cola en
// un arreglo estático dentro del objeto, usado en círculo, con frente, fin y
// cantidad. Cada línea guarda su texto: si el archivo cambia, el build se
// detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_COLA_CIRCULAR_H: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-5-colas/cola-estatica',
  archivo: 'ColaCircular.h',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#ifndef COLACIRCULAR_H' },
        { n: 2, texto: '#define COLACIRCULAR_H' },
        { n: 40, texto: '#endif' },
      ],
      tipo: 'directiva',
      corta: 'La guarda de inclusión, como en todo `.h`: la clase se declara una sola vez.',
    },
    {
      lineas: [{ n: 5, texto: 'const int MAX_CIRCULAR = 5;' }],
      tipo: 'declaracion',
      corta:
        'La capacidad, fija al compilar: 5 celdas. Se llama distinto de la de `ColaLineal` (`MAX_LINEAL`) para que las dos clases quepan en el mismo programa.',
      mas: {
        porque:
          'El arreglo, `estaLlena` y el módulo de `encolar` usan el mismo número: cambiarlo en la constante lo cambia en todos lados.',
      },
    },
    {
      lineas: [
        { n: 10, texto: 'class ColaCircular {' },
        { n: 38, texto: '};' },
      ],
      tipo: 'clase',
      corta:
        'Una cola en un arreglo: entra por `fin`, sale por `frente`. Después de la última celda sigue la 0, así que las celdas que se liberan adelante se vuelven a usar.',
    },
    {
      lineas: [{ n: 11, texto: 'private:' }],
      tipo: 'visibilidad',
      corta:
        'El arreglo, los índices y la cantidad son privados: desde fuera solo se encola y se desencola.',
    },
    {
      lineas: [{ n: 12, texto: '    int datos[MAX_CIRCULAR];' }],
      tipo: 'atributo',
      corta:
        'Los 5 enteros, dentro del propio objeto: no hay `new`. Si la cola está en la pila de `main`, el arreglo también.',
      mas: {
        memoria:
          'El objeto ocupa siempre lo mismo, tenga 0 o 5 datos. Las celdas que no cuentan guardan lo que había: basura o un dato que ya salió.',
      },
    },
    {
      lineas: [
        { n: 13, texto: '    int frente;' },
        { n: 14, texto: '    int fin;' },
      ],
      tipo: 'atributo',
      corta:
        '`frente`: el índice del primero que sale. `fin`: el índice del último que entró. Los dos solo avanzan, y al pasar de la 4 vuelven a la 0.',
      mas: {
        como: 'Con la cola vacía, `fin` vale -1: así el primer `encolar` lo lleva a la celda 0, la misma de `frente`.',
      },
    },
    {
      lineas: [{ n: 15, texto: '    int cantidad;' }],
      tipo: 'atributo',
      corta: 'Cuántos datos hay. Es la que decide si la cola está vacía (0) o llena (5).',
      mas: {
        porque:
          'Con la cola vacía y con la llena, `fin` queda justo detrás de `frente`: los dos índices solos no distinguen un caso del otro. `cantidad` sí.',
      },
    },
    {
      lineas: [{ n: 17, texto: 'public:' }],
      tipo: 'visibilidad',
      corta:
        'La interfaz: el constructor, las preguntas, los índices y las operaciones de toda cola.',
    },
    {
      lineas: [{ n: 19, texto: '    ColaCircular();' }],
      tipo: 'constructor',
      corta: 'Deja la cola vacía: `frente` en 0, `fin` en -1 y `cantidad` en 0.',
    },
    {
      lineas: [
        { n: 21, texto: '    bool estaVacia() const;' },
        { n: 23, texto: '    bool estaLlena() const;' },
        { n: 25, texto: '    int getCantidad() const;' },
      ],
      tipo: 'metodos',
      corta: 'Las preguntas, con `const`: las tres miran solo `cantidad`.',
    },
    {
      lineas: [
        { n: 27, texto: '    int getFrente() const;' },
        { n: 29, texto: '    int getFin() const;' },
      ],
      tipo: 'metodos',
      corta:
        'Devuelven los índices. Una cola no los necesita para funcionar; el `main` los muestra para comparar la circular con la lineal.',
    },
    {
      lineas: [{ n: 31, texto: '    bool encolar(int valor);' }],
      tipo: 'metodo',
      corta: 'Pone `valor` detrás del último. Devuelve `false` si las 5 celdas están ocupadas.',
    },
    {
      lineas: [
        { n: 33, texto: '    bool desencolar(int& valor);' },
        { n: 35, texto: '    bool verFrente(int& valor) const;' },
      ],
      tipo: 'metodos',
      corta:
        'Dejan el dato del frente en `valor`, por referencia; `desencolar` además lo quita. `false` si está vacía, como en las pilas.',
    },
    {
      lineas: [{ n: 37, texto: '    void mostrar() const;' }],
      tipo: 'metodo',
      corta: 'Escribe del frente al fin, dando la vuelta si hace falta: 3 7 9 1.',
    },
  ],
};
