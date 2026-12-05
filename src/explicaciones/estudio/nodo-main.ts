// Estudio de main.cpp (ejercicio nodo-cadena), Hito 3.2 B: diez entradas.
// `leerEntero` va en una sola (valida la entrada; no es núcleo de examen) y el
// resto sigue la vida de la cadena: crear, enlazar, mostrar y liberar. Cada línea
// guarda su texto: si el archivo cambia, el build se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_NODO_MAIN: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/00-bases/nodo-cadena',
  archivo: 'main.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <iostream>' },
        { n: 2, texto: '#include <cstddef>' },
        { n: 3, texto: '#include "Nodo.h"' },
        { n: 5, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta:
        'Trae `cout` y `cin` (`<iostream>`), `NULL` (`<cstddef>`) y la clase `Nodo`. `using namespace std;` evita escribir `std::`.',
      mas: {
        como: 'A `main.cpp` le basta la declaración de `Nodo.h` para compilar. Los cuerpos de los métodos los une el enlazador desde el archivo objeto de `Nodo.cpp`.',
        error:
          'Compilar solo `main.cpp`, sin `Nodo.cpp`, da «undefined reference» (en MSVC, LNK2019) en el enlace: hay declaraciones, pero ningún archivo objeto trae su cuerpo.',
      },
    },
    {
      lineas: [
        { n: 8, texto: 'bool leerEntero(const char* mensaje, int& valor) {' },
        { n: 9, texto: '    while (true) {' },
        { n: 10, texto: '        cout << mensaje;' },
        { n: 11, texto: '        if (cin >> valor) {' },
        { n: 12, texto: '            return true;' },
        { n: 13, texto: '        }' },
        { n: 14, texto: '        if (cin.eof()) {' },
        { n: 15, texto: '            return false;' },
        { n: 16, texto: '        }' },
        { n: 17, texto: '        cout << "Entrada invalida: escribe un numero entero." << endl;' },
        { n: 18, texto: '        cin.clear();' },
        { n: 19, texto: "        cin.ignore(10000, '\\n');" },
        { n: 20, texto: '    }' },
        { n: 21, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Pide un entero hasta que se escriba uno válido y devuelve `false` si se acaba la entrada. Valida lo que escribe el usuario: no es núcleo de examen.',
      mas: {
        como: 'Si se escribe texto, `cin >> valor` falla: `clear` quita el error, `ignore` descarta el resto de la línea y el ciclo vuelve a pedir. `valor` es `int&`, así que escribe en la variable del que llama.',
        error:
          'Sin `clear` e `ignore`, tras un texto inválido `cin` se queda en error y el ciclo pediría para siempre sin leer nada.',
      },
    },
    {
      lineas: [
        { n: 24, texto: 'void mostrarCadena(const Nodo* primero) {' },
        { n: 30, texto: '    cout << "NULL" << endl;' },
        { n: 31, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        '`mostrarCadena` recibe la dirección del primer nodo, muestra cada dato y termina con `NULL`. Con `const Nodo*` puede leer los nodos, no cambiarlos.',
      mas: {
        porque: 'Le basta la dirección del primero: desde él se llega a todos siguiendo `sig`.',
        error:
          'Con `const Nodo*` solo se pueden llamar métodos `const`: si `getDato` o `getSig` no lo llevaran, esta función no compilaría.',
      },
    },
    {
      lineas: [
        { n: 25, texto: '    const Nodo* aux = primero;' },
        { n: 26, texto: '    while (aux != NULL) {' },
        { n: 27, texto: '        cout << aux->getDato() << " -> ";' },
        { n: 28, texto: '        aux = aux->getSig();' },
        { n: 29, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Recorre con `aux` desde el primero: muestra el dato y avanza con `aux->getSig()` hasta que `aux` vale `NULL`.',
      mas: {
        como: 'Cada vuelta usa el nodo y después avanza. El último nodo tiene `sig` en `NULL`, así que tras él `aux` vale `NULL` y el `while` termina.',
        memoria:
          '`aux` es una copia de la dirección, en la pila de `mostrarCadena`: moverlo no cambia `primero` ni los nodos del heap.',
        error:
          'Avanzar antes de usar el nodo se salta el primero y, al llegar al final, llama a `getDato()` sobre `NULL`.',
      },
    },
    {
      lineas: [
        { n: 33, texto: 'int main() {' },
        { n: 34, texto: '    int a = 0;' },
        { n: 35, texto: '    int b = 0;' },
        { n: 36, texto: '    int c = 0;' },
        {
          n: 37,
          texto:
            '    if (!leerEntero("Dato del primer nodo: ", a) || !leerEntero("Dato del segundo nodo: ", b) ||',
        },
        { n: 38, texto: '        !leerEntero("Dato del tercer nodo: ", c)) {' },
        { n: 40, texto: '        cout << endl << "No hay mas datos." << endl;' },
        { n: 41, texto: '        return 0;' },
        { n: 42, texto: '    }' },
        { n: 67, texto: '    return 0;' },
        { n: 68, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        '`main` lee los tres datos con `leerEntero`; si la entrada se acaba antes, sale sin crear ningún nodo. Al final, `return 0;`.',
      mas: {
        porque:
          'Lee todo antes de crear nodos: si la entrada se corta a la mitad, no queda ningún `new` sin su `delete`.',
        memoria:
          '`a`, `b` y `c` son `int` en la pila de `main`, con valor inicial 0: nunca se leen con basura.',
      },
    },
    {
      lineas: [
        { n: 45, texto: '    Nodo* primero = new Nodo(a);' },
        { n: 46, texto: '    Nodo* segundo = new Nodo(b);' },
        { n: 47, texto: '    Nodo* tercero = new Nodo(c);' },
      ],
      tipo: 'sentencia',
      corta:
        'Crea los tres nodos en el heap con `new Nodo(…)`. Los punteros `primero`, `segundo` y `tercero` viven en la pila de `main`.',
      mas: {
        como: '`new Nodo(a)` reserva el bloque de un nodo, llama al constructor (que deja `sig` en `NULL`) y devuelve su dirección.',
        memoria:
          'En la pila, tres punteros; en el heap, tres bloques separados, cada uno con su `dato` y su `sig`. No tienen por qué quedar seguidos.',
        error:
          'Cada `new` necesita su `delete`: si `main` terminara aquí, los tres nodos quedarían como fuga.',
      },
    },
    {
      lineas: [
        { n: 50, texto: '    primero->setSig(segundo);' },
        { n: 51, texto: '    segundo->setSig(tercero);' },
      ],
      tipo: 'sentencia',
      corta:
        'Enlaza la cadena: el primero apunta al segundo y el segundo al tercero. El tercero ya tiene `sig` en `NULL` desde su constructor.',
      mas: {
        como: '`primero->setSig(segundo)` es `(*primero).setSig(segundo)`: llama al método sobre el nodo apuntado y copia en su `sig` la dirección que guarda `segundo`.',
        error:
          'Si el constructor no dejara `sig` en `NULL`, el tercer nodo no marcaría el final y el recorrido seguiría una dirección basura.',
      },
    },
    {
      lineas: [
        { n: 53, texto: '    cout << "Cadena: ";' },
        { n: 54, texto: '    mostrarCadena(primero);' },
      ],
      tipo: 'sentencia',
      corta: 'Escribe «Cadena: » y llama a `mostrarCadena` con la dirección del primer nodo.',
      mas: {
        como: 'Un `Nodo*` se puede pasar donde se pide un `const Nodo*`: añadir `const` es seguro; quitarlo, no.',
        memoria:
          'Se pasa una copia de la dirección: `mostrarCadena` recorre los mismos nodos del heap, sin copiarlos.',
      },
    },
    {
      lineas: [
        { n: 57, texto: '    Nodo* aux = primero;' },
        { n: 58, texto: '    while (aux != NULL) {' },
        { n: 59, texto: '        Nodo* siguiente = aux->getSig();' },
        { n: 60, texto: '        delete aux;' },
        { n: 61, texto: '        aux = siguiente;' },
        { n: 62, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Libera los nodos uno por uno. Guarda el siguiente en `siguiente` antes del `delete`, porque después ya no se puede leer el nodo.',
      mas: {
        porque:
          'Después de `delete aux;`, el bloque ya no es del programa: `aux->getSig()` leería memoria liberada (comportamiento indefinido).',
        como: 'Cada vuelta guarda la dirección del siguiente, libera el actual y avanza a lo guardado. En el último nodo, `siguiente` vale `NULL` y el ciclo termina.',
        memoria:
          'Al terminar, los tres bloques del heap están liberados: tres `new` y tres `delete`.',
        error:
          '`delete aux; aux = aux->getSig();` usa un puntero colgante: puede parecer que funciona en una prueba y fallar en otra.',
      },
    },
    {
      lineas: [
        { n: 63, texto: '    primero = NULL;' },
        { n: 64, texto: '    segundo = NULL;' },
        { n: 65, texto: '    tercero = NULL;' },
      ],
      tipo: 'sentencia',
      corta:
        'Deja los tres punteros en `NULL`: sus bloques ya se liberaron y así ninguno queda colgante.',
      mas: {
        porque:
          'Las tres variables siguen vivas hasta el final de `main` y guardaban direcciones de bloques liberados. En `NULL`, cualquier uso posterior se puede detectar comparando con `NULL`.',
        error:
          'Sin esta línea, un `delete primero;` de más sería una doble liberación. Con `NULL` no pasa nada: `delete` sobre `NULL` no hace nada.',
      },
    },
  ],
};
