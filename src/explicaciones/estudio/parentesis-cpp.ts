// Estudio de Parentesis.cpp (ejercicio parentesis, Unidad 1.4.5): cada
// paréntesis que abre se apila y cada uno que cierra tiene que encontrar a su
// pareja en la cima. Cada línea guarda su texto: si el archivo cambia, el build
// se detiene hasta revisarla.

import type { DefinicionEstudioCodigo } from '../../lib/estudio.ts';

export const ESTUDIO_PARENTESIS_CPP: DefinicionEstudioCodigo = {
  ejercicio: 'estructura-de-datos/1-4-pilas/parentesis',
  archivo: 'Parentesis.cpp',
  tramos: [
    {
      lineas: [
        { n: 1, texto: '#include <string>' },
        { n: 2, texto: '#include "Parentesis.h"' },
        { n: 3, texto: '#include "Pila.h"' },
        { n: 5, texto: 'using namespace std;' },
      ],
      tipo: 'directiva',
      corta: '`string`, la declaración de `balanceados` y la plantilla `Pila<T>` de 1.4.3.',
    },
    {
      lineas: [
        { n: 8, texto: 'static bool esAbre(char c) {' },
        { n: 9, texto: "    return c == '(' || c == '[' || c == '{';" },
        { n: 10, texto: '}' },
        { n: 12, texto: 'static bool esCierra(char c) {' },
        { n: 13, texto: "    return c == ')' || c == ']' || c == '}';" },
        { n: 14, texto: '}' },
      ],
      tipo: 'funcion',
      corta: 'Dos ayudas: ¿abre o cierra? Son `static` porque solo se usan en este archivo.',
    },
    {
      lineas: [
        { n: 17, texto: 'static char aperturaDe(char c) {' },
        { n: 18, texto: "    if (c == ')') {" },
        { n: 19, texto: "        return '(';" },
        { n: 20, texto: '    }' },
        { n: 21, texto: "    if (c == ']') {" },
        { n: 22, texto: "        return '[';" },
        { n: 23, texto: '    }' },
        { n: 24, texto: "    return '{';" },
        { n: 25, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'La pareja de uno que cierra: `(` para `)`, `[` para `]` y `{` para `}`. Con ella se compara la cima.',
    },
    {
      lineas: [
        { n: 28, texto: 'static bool seSalta(char c) {' },
        {
          n: 29,
          texto:
            "    return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') ||",
        },
        {
          n: 30,
          texto: "           c == '+' || c == '-' || c == '*' || c == '/' || c == '^' || c == ' ';",
        },
        { n: 31, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Lo que no es paréntesis pero se admite: letras, cifras, operadores y espacios. Se salta sin tocar la pila.',
    },
    {
      lineas: [
        { n: 33, texto: 'bool balanceados(const string& texto, string& error) {' },
        { n: 88, texto: '}' },
      ],
      tipo: 'funcion',
      corta:
        'Recorre el texto una vez con una `Pila<char>`. Si no está balanceado, deja el motivo en `error` y devuelve `false`.',
    },
    {
      lineas: [
        { n: 34, texto: '    int n = static_cast<int>(texto.length());' },
        { n: 35, texto: '    if (n > MAX_CARACTERES) {' },
        {
          n: 36,
          texto: '        error = "tiene mas de " + to_string(MAX_CARACTERES) + " caracteres";',
        },
        { n: 37, texto: '        return false;' },
        { n: 38, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'El largo, con su tope de 60 caracteres: lo mismo que admite el bloque de la página.',
    },
    {
      lineas: [
        { n: 39, texto: '    Pila<char> pila;' },
        { n: 40, texto: "    char cima = ' ';" },
      ],
      tipo: 'sentencia',
      corta: 'La pila de los que abren, y `cima`, que recibe lo que sale de ella al desapilar.',
    },
    {
      lineas: [
        { n: 41, texto: '    int parentesis = 0;' },
        { n: 42, texto: '    bool hayAlgo = false;' },
      ],
      tipo: 'sentencia',
      corta:
        'Un contador para el tope de 30 paréntesis y una marca para el texto vacío o solo con espacios.',
    },
    {
      lineas: [
        { n: 43, texto: '    for (int i = 0; i < n; i++) {' },
        { n: 44, texto: '        char c = texto[i];' },
        { n: 77, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Un carácter por vuelta, de izquierda a derecha, hasta el último.',
    },
    {
      lineas: [
        { n: 45, texto: "        if (c != ' ') {" },
        { n: 46, texto: '            hayAlgo = true;' },
        { n: 47, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Cualquier carácter que no sea un espacio cuenta como algo escrito.',
    },
    {
      lineas: [
        { n: 48, texto: '        if (!esAbre(c) && !esCierra(c)) {' },
        { n: 49, texto: '            if (!seSalta(c)) {' },
        {
          n: 50,
          texto:
            '                error = "el caracter de la posicion " + to_string(i + 1) + " no se admite";',
        },
        { n: 51, texto: '                return false;' },
        { n: 52, texto: '            }' },
        { n: 53, texto: '            continue;' },
        { n: 54, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Lo que no es paréntesis no toca la pila: se salta con `continue`. Un carácter raro, como `%`, detiene la revisión.',
    },
    {
      lineas: [
        { n: 55, texto: '        parentesis++;' },
        { n: 56, texto: '        if (parentesis > MAX_PARENTESIS) {' },
        {
          n: 57,
          texto: '            error = "tiene mas de " + to_string(MAX_PARENTESIS) + " parentesis";',
        },
        { n: 58, texto: '            return false;' },
        { n: 59, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta: 'Cuenta los paréntesis, con su tope.',
    },
    {
      lineas: [
        { n: 60, texto: '        if (esAbre(c)) {' },
        { n: 62, texto: '            pila.apilar(c);' },
      ],
      tipo: 'sentencia',
      corta:
        'El que abre se apila y espera: lo cerrará el próximo que cierre, si es su pareja. El último que abrió es el primero que se cierra.',
      mas: {
        porque:
          'Es exactamente lo que hace una pila: en `{ [ ( ) ] }` el `(` abre último y cierra primero. Por eso basta mirar la cima, nunca el fondo.',
      },
    },
    {
      lineas: [
        { n: 63, texto: '            if (pila.getCantidad() > MAX_ABIERTOS) {' },
        {
          n: 64,
          texto:
            '                error = "tiene mas de " + to_string(MAX_ABIERTOS) + " parentesis abiertos a la vez";',
        },
        { n: 65, texto: '                return false;' },
        { n: 66, texto: '            }' },
      ],
      tipo: 'sentencia',
      corta: 'A lo sumo 10 abiertos a la vez: el mismo tope que el bloque de la página.',
    },
    {
      lineas: [
        { n: 67, texto: '        } else if (!pila.desapilar(cima)) {' },
        {
          n: 69,
          texto: '            error = "\'" + string(1, c) + "\' (posicion " + to_string(i + 1) +',
        },
        { n: 70, texto: '                    ") cierra y no hay nada abierto";' },
        { n: 71, texto: '            return false;' },
      ],
      tipo: 'sentencia',
      corta:
        'El que cierra desapila. Si la pila está vacía, cierra algo que nunca se abrió: `( a ) )` falla en el segundo `)`.',
    },
    {
      lineas: [
        { n: 72, texto: '        } else if (cima != aperturaDe(c)) {' },
        {
          n: 74,
          texto:
            '            error = "\'" + string(1, c) + "\' no cierra a \'" + string(1, cima) + "\': estan cruzados";',
        },
        { n: 75, texto: '            return false;' },
        { n: 76, texto: '        }' },
      ],
      tipo: 'sentencia',
      corta:
        'Lo que salió tiene que ser su pareja. En `( [ ) ]`, el `)` encuentra `[` en la cima: están cruzados.',
      mas: {
        error:
          'Contar no alcanza: `( [ ) ]` tiene dos que abren y dos que cierran, y está mal. Solo la pila ve el orden.',
      },
    },
    {
      lineas: [
        { n: 78, texto: '    if (!hayAlgo) {' },
        { n: 79, texto: '        error = "escribe una expresion";' },
        { n: 80, texto: '        return false;' },
        { n: 81, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta: 'Un texto vacío o solo con espacios no se da por balanceado.',
    },
    {
      lineas: [
        { n: 83, texto: '    if (pila.cima(cima)) {' },
        { n: 84, texto: '        error = "falta cerrar \'" + string(1, cima) + "\'";' },
        { n: 85, texto: '        return false;' },
        { n: 86, texto: '    }' },
      ],
      tipo: 'sentencia',
      corta:
        'Al terminar, la pila tiene que estar vacía. Si queda algo, se abrió y no se cerró: `( ( a + b )` deja un `(`.',
      mas: {
        error:
          'Es el caso que más se olvida: recorrer todo sin error no basta. Sin esta pregunta, `( ( a` se daría por balanceado.',
      },
    },
    {
      lineas: [{ n: 87, texto: '    return true;' }],
      tipo: 'sentencia',
      corta: 'Cada uno que abrió encontró su pareja, en orden: está balanceado.',
    },
  ],
};
