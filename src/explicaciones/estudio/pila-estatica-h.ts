// Estudio de PilaEstatica.h (ejercicio pila-estatica, Unidad 1.4.1): la pila en
// un arreglo estático dentro del objeto, con tope como índice de la cima. Cada
// línea guarda su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_PILA_ESTATICA_H: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-4-pilas/pila-estatica',
  archivo: 'PilaEstatica.h',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#ifndef PILAESTATICA_H' },
        { n: 2, texto: '#define PILAESTATICA_H' },
        { n: 33, texto: '#endif' },
      ],
      tipo: 'directiva',
      corta: 'La guarda de inclusión, como en todo `.h`: la clase se declara una sola vez.',
    },
    {
      lineas: [{ n: 5, texto: 'const int MAX_PILA = 5;' }],
      tipo: 'declaracion',
      corta:
        'La capacidad, fija al compilar: 5 lugares. Una constante en MAYÚSCULAS, para no escribir el 5 suelto por el código.',
      mas: {
        porque:
          'El tamaño de un arreglo estático tiene que conocerse al compilar. Con la constante, `estaLlena` y el arreglo usan el mismo número: cambiarlo en un lugar lo cambia en los dos.',
      },
    },
    {
      lineas: [
        { n: 9, texto: 'class PilaEstatica {' },
        { n: 31, texto: '};' },
      ],
      tipo: 'clase',
      corta:
        'La pila en un arreglo: el último que entra es el primero que sale. Todo vive dentro del objeto; no hay `new`.',
    },
    {
      lineas: [{ n: 10, texto: 'private:' }],
      tipo: 'visibilidad',
      corta:
        'El arreglo y `tope` son privados: desde fuera solo se apila y se desapila, nunca se toca una celda del medio.',
    },
    {
      lineas: [{ n: 11, texto: '    int datos[MAX_PILA];' }],
      tipo: 'atributo',
      corta:
        'Los 5 enteros, seguidos en memoria y dentro del propio objeto: si la pila está en la pila de `main`, el arreglo también.',
      mas: {
        memoria:
          'El objeto ocupa siempre lo mismo: 5 enteros y `tope`, tenga 0 o 5 datos. Las celdas que no están en uso guardan lo que había (basura o un dato ya desapilado).',
        error:
          'No crece: el sexto `apilar` tiene que devolver `false`. Escribir en `datos[5]` sale del arreglo y pisa otra memoria, sin aviso del compilador.',
      },
    },
    {
      lineas: [{ n: 12, texto: '    int tope;' }],
      tipo: 'atributo',
      corta:
        'El índice de la cima: -1 con la pila vacía, 0 con un dato, 4 con la pila llena. La cantidad es `tope + 1`.',
      mas: {
        porque:
          'Con -1 para la vacía, `apilar` siempre hace lo mismo: sube `tope` y escribe en esa celda. Las celdas de 0 a `tope` son la pila; las de más arriba no cuentan.',
      },
    },
    {
      lineas: [{ n: 14, texto: 'public:' }],
      tipo: 'visibilidad',
      corta: 'La interfaz: el constructor, tres preguntas y las tres operaciones de toda pila.',
    },
    {
      lineas: [{ n: 16, texto: '    PilaEstatica();' }],
      tipo: 'constructor',
      corta: 'Deja `tope` en -1: la pila vacía. No hace falta limpiar el arreglo.',
    },
    {
      lineas: [
        { n: 18, texto: '    bool estaVacia() const;' },
        { n: 20, texto: '    bool estaLlena() const;' },
        { n: 22, texto: '    int getCantidad() const;' },
      ],
      tipo: 'metodos',
      corta:
        'Las preguntas, con `const`: solo leen `tope`. `estaLlena` existe porque el arreglo tiene un límite; la dinámica no la tiene.',
    },
    {
      lineas: [{ n: 24, texto: '    bool apilar(int valor);' }],
      tipo: 'metodo',
      corta:
        'Pone `valor` en la cima. Devuelve `bool`: `false` si la pila está llena y el dato no entró.',
    },
    {
      lineas: [{ n: 26, texto: '    bool desapilar(int& valor);' }],
      tipo: 'metodo',
      corta:
        'Quita la cima y deja su dato en `valor`, por referencia. Devuelve `false` si estaba vacía y no había nada que dar.',
      mas: {
        porque:
          'Si devolviera el dato con `return`, con la pila vacía no habría nada correcto que devolver. Con `bool` y un parámetro por referencia, quien llama pregunta primero si salió bien: `if (pila.desapilar(x))`.',
      },
    },
    {
      lineas: [
        { n: 28, texto: '    bool cima(int& valor) const;' },
        { n: 30, texto: '    void mostrar() const;' },
      ],
      tipo: 'metodos',
      corta:
        '`cima` mira el dato de arriba sin quitarlo; `mostrar` escribe de la cima al fondo. Los dos son `const`.',
    },
  ],
};
