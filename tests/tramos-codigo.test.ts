// Tramos con nombre del código del simulador (Hito 3.4 B): salen del archivo
// real, el foco de cada variante es una función entera y los textos del
// encabezado y de las filas «↑ Líneas …» dicen lo que hay.

import { describe, expect, it } from 'vitest';
import { ESCENARIOS_MEMORIA, type Variante } from '../src/engines/escenarios/index.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import {
  leerRangoTramo,
  contenidoDe,
  funcionesDelArchivo,
  funcionesParaPracticar,
  textoFuera,
  tramosDelCodigo,
  unirConY,
} from '../src/lib/tramos-codigo.ts';

const ARCHIVO = [
  '#include <iostream>',
  '#include "Nodo.h"',
  '',
  'using namespace std;',
  '',
  'const int TAM = 4;',
  '',
  'bool leerEntero(const char* mensaje, int& valor) {',
  '    if (cin >> valor) {',
  '        return true;',
  '    }',
  '    return false;',
  '}',
  '',
  'int main() {',
  '    int x = 0;',
  '    if (!leerEntero("x: ", x)) {',
  '        return 1;',
  '    }',
  '    return 0;',
  '}',
];

describe('funcionesDelArchivo', () => {
  it('cada función de primer nivel, de su cabecera a su llave de cierre', () => {
    expect(funcionesDelArchivo(ARCHIVO)).toEqual([
      { nombre: 'leerEntero()', desde: 8, hasta: 13 },
      { nombre: 'main()', desde: 15, hasta: 21 },
    ]);
  });

  it('no confunde un if, un while ni una declaración con una función', () => {
    expect(funcionesDelArchivo(['if (x) {', '}', 'while (y) {', '}', 'int f(int a);'])).toEqual([]);
    // Sin llave de cierre no hay tramo.
    expect(funcionesDelArchivo(['int main() {', '    return 0;'])).toEqual([]);
  });

  it('acepta un comentario tras la llave', () => {
    expect(funcionesDelArchivo(['int main() { // empieza aquí', '    return 0;', '}'])).toEqual([
      { nombre: 'main()', desde: 1, hasta: 3 },
    ]);
  });

  it('formas que no reconoce (fuera del estilo de los ejercicios): llave abajo y cabecera en varias líneas', () => {
    expect(funcionesDelArchivo(['int main()', '{', '    return 0;', '}'])).toEqual([]);
    expect(
      funcionesDelArchivo(['int suma(int a,', '         int b) {', '    return a + b;', '}']),
    ).toEqual([]);
    // Un constructor con su lista de inicialización en una línea sí se reconoce.
    expect(funcionesDelArchivo(['Nodo::Nodo(int v) : valor(v) {', '}'])).toEqual([
      { nombre: 'Nodo()', desde: 1, hasta: 2 },
    ]);
    // Un else if en la columna 0 tampoco es una función.
    expect(funcionesDelArchivo(['else if (x) {', '}'])).toEqual([]);
  });

  it('acepta métodos con su clase y const', () => {
    expect(funcionesDelArchivo(['int Arreglo::getTam() const {', '    return tam;', '}'])).toEqual([
      { nombre: 'getTam()', desde: 1, hasta: 3 },
    ]);
  });
});

describe('textos', () => {
  it('une con «y», y con «e» ante el sonido i', () => {
    expect(unirConY([])).toBe('');
    expect(unirConY(['a'])).toBe('a');
    expect(unirConY(['a', 'b', 'c'])).toBe('a, b y c');
    expect(unirConY(['#include', 'intercambiarValor()'])).toBe('#include e intercambiarValor()');
    expect(unirConY(['#include', 'hielo'])).toBe('#include y hielo');
  });

  it('qué hay en un rango: #include una vez, constantes y funciones en orden', () => {
    expect(contenidoDe(ARCHIVO, 1, 14)).toEqual(['#include', 'TAM', 'leerEntero()']);
    // using namespace va con los #include; una línea en blanco no nombra nada.
    expect(contenidoDe(ARCHIVO, 3, 5)).toEqual(['#include']);
    expect(contenidoDe(ARCHIVO, 3, 3)).toEqual([]);
    // Una función cortada por el rango cuenta entera.
    expect(contenidoDe(ARCHIVO, 10, 16)).toEqual(['leerEntero()', 'main()']);
  });

  it('nunca calla código: lo que no reconoce es «otras declaraciones»; los comentarios no cuentan', () => {
    const lineas = [
      '// Un comentario de línea',
      '/* Un comentario',
      '   de bloque con int x = 0; dentro */',
      'struct Par { int a; int b; };',
      '#define MAX 10',
      'int f(int a);',
      '/* corto */ const int TOPE = 3; // al final',
    ];
    expect(contenidoDe(lineas, 1, 3)).toEqual([]);
    expect(contenidoDe(lineas, 1, 7)).toEqual(['otras declaraciones', 'TOPE']);
    expect(textoFuera(lineas, 1, 3)).toBe(
      'Líneas 1–3: comentarios y líneas en blanco. Elige «Archivo entero» para verlas.',
    );
    expect(textoFuera(lineas, 4, 4)).toBe(
      'Línea 4: otras declaraciones. Elige «Archivo entero» para verla.',
    );
  });

  it('la fila de fuera: singular, plural, vacía y sin nada que nombrar', () => {
    expect(textoFuera(ARCHIVO, 1, 14)).toBe(
      'Líneas 1–14: #include, TAM y leerEntero(). Elige «Archivo entero» para verlas.',
    );
    expect(textoFuera(ARCHIVO, 14, 14)).toBe(
      'Línea 14: comentarios y líneas en blanco. Elige «Archivo entero» para verla.',
    );
    expect(textoFuera(ARCHIVO, 22, 21)).toBe('');
  });
});

describe('tramosDelCodigo', () => {
  it('la función del foco (resume), las que llama y el archivo entero', () => {
    const tramos = tramosDelCodigo(ARCHIVO, { desde: 15, hasta: 21 }, 'prueba');
    expect(tramos.map((t) => [t.nombre, t.desde, t.hasta, t.resumir])).toEqual([
      ['main()', 15, 21, true],
      ['leerEntero()', 8, 13, false],
      ['Archivo entero', 1, 21, false],
    ]);
    expect(tramos.map((t) => t.rango)).toEqual([
      'main() · líneas 15–21 de 21',
      'leerEntero() · líneas 8–13 de 21',
      'Archivo entero · 21 líneas',
    ]);
    expect(tramos[0]?.despues).toBe('');
    expect(tramos[1]?.despues).toBe('Líneas 14–21: main(). Elige «Archivo entero» para verlas.');
    expect(tramos[2]?.antes).toBe('');
    expect(tramos[2]?.despues).toBe('');
  });

  it('una llamada que solo está en un comentario o en una cadena no cuenta', () => {
    const lineas = [
      'bool leerEntero(int& v) {',
      '    return true;',
      '}',
      'int main() {',
      '    // aquí no se llama a leerEntero(x)',
      '    const char* s = "leerEntero(";',
      '    return 0;',
      '}',
    ];
    const tramos = tramosDelCodigo(lineas, { desde: 4, hasta: 8 }, 'prueba');
    expect(tramos.map((t) => t.nombre)).toEqual(['main()', 'Archivo entero']);
  });

  it('una función que no llama a nadie: solo ella y el archivo entero', () => {
    const tramos = tramosDelCodigo(ARCHIVO, { desde: 8, hasta: 13 }, 'prueba');
    expect(tramos.map((t) => t.nombre)).toEqual(['leerEntero()', 'Archivo entero']);
  });

  it('si el foco no es una función entera, el build se detiene', () => {
    expect(() => tramosDelCodigo(ARCHIVO, { desde: 15, hasta: 20 }, 'prueba «x»')).toThrow(
      /prueba «x»: el código mostrado \(líneas 15–20\) no es una función entera/,
    );
  });

  // Los escenarios reales: cada código de archivo es una función entera del archivo.
  const deArchivo = Object.entries(ESCENARIOS_MEMORIA).flatMap(([id, e]) =>
    (e.variantes as readonly Variante[]).flatMap((v) =>
      v.codigo.tipo === 'archivo' ? [[`${id} (${v.id})`, v.codigo] as const] : [],
    ),
  );

  it('hay escenarios reales que revisar', () => {
    expect(deArchivo.length).toBeGreaterThanOrEqual(7);
  });

  it.each(deArchivo)('%s: su foco es una función del archivo', (nombre, codigo) => {
    const lineas = leerArchivo(codigo.ejercicio, codigo.archivo).replace(/\n$/, '').split('\n');
    const tramos = tramosDelCodigo(lineas, codigo, nombre);
    expect(tramos[0]?.desde).toBe(codigo.desde);
    expect(tramos[0]?.hasta).toBe(codigo.hasta);
    expect(tramos.at(-1)?.nombre).toBe('Archivo entero');
  });

  it('memoria-basica: main(), leerEntero() y el archivo entero, con la fila de arriba', () => {
    const codigo = ESCENARIOS_MEMORIA['memoria-basica'].variantes[0].codigo;
    const lineas = leerArchivo(codigo.ejercicio, codigo.archivo).replace(/\n$/, '').split('\n');
    const tramos = tramosDelCodigo(lineas, codigo, 'memoria-basica');
    expect(tramos.map((t) => t.nombre)).toEqual(['main()', 'leerEntero()', 'Archivo entero']);
    expect(tramos[0]?.rango).toBe('main() · líneas 28–62 de 62');
    expect(tramos[0]?.antes).toBe(
      'Líneas 1–27: #include, TAM, MAX_ABS y leerEntero(). Elige «Archivo entero» para verlas.',
    );
  });
});

describe('leerRangoTramo (lo que lee la isla del botón de tramo)', () => {
  it('dos enteros con 1 ≤ desde ≤ hasta', () => {
    expect(leerRangoTramo('28-62')).toEqual({ desde: 28, hasta: 62 });
    expect(leerRangoTramo('7-7')).toEqual({ desde: 7, hasta: 7 });
  });

  it('rechaza lo que no es un rango válido (la isla no monta)', () => {
    for (const malo of [
      undefined,
      '',
      '3-',
      '-3',
      '0-5',
      '9-3',
      '1-2-3',
      'a-b',
      ' 1-2',
      '1.5-2',
      '123456-7',
    ]) {
      expect(leerRangoTramo(malo), String(malo)).toBeNull();
    }
  });
});

describe('funcionesParaPracticar (nivel 3 de los huecos)', () => {
  const ARCHIVO_CLASE = [
    '#include "Fraccion.h"',
    '',
    'Fraccion::Fraccion() {',
    '    num = 0;',
    '}',
    '',
    'Fraccion::Fraccion(int numerador, int denominador) {',
    '    num = numerador;',
    '}',
    '',
    'Fraccion::~Fraccion() {',
    '}',
    '',
    'Fraccion Fraccion::operator+(const Fraccion& otra) const {',
    '    return otra;',
    '}',
    '',
    'ostream& operator<<(ostream& salida, const Fraccion& f) {',
    '    return salida;',
    '}',
    '',
    'template <typename T>',
    'Vector<T>& Vector<T>::operator=(const Vector<T>& otro) {',
    '    if (this != &otro) {',
    '        cantidad = 0;',
    '    }',
    '    return *this;',
    '}',
  ];

  it('reconoce constructores sobrecargados, destructores, operadores y plantillas', () => {
    expect(
      funcionesParaPracticar(ARCHIVO_CLASE).map((f) => [f.etiqueta, f.desde, f.hasta]),
    ).toEqual([
      ['Fraccion()', 3, 5],
      ['Fraccion(int numerador, int denominador)', 7, 9],
      ['~Fraccion()', 11, 12],
      ['operator+(const Fraccion& otra) const', 14, 16],
      ['operator<<(ostream& salida, const Fraccion& f)', 18, 20],
      // Con la línea template de arriba; la llave del if (con sangría) no la cierra.
      ['operator=(const Vector<T>& otro)', 22, 28],
    ]);
  });

  it('no cambia los tramos del simulador: funcionesDelArchivo sigue sin operadores', () => {
    expect(funcionesDelArchivo(ARCHIVO_CLASE).map((f) => f.nombre)).not.toContain('operator+()');
  });

  it('solo dos definiciones idénticas detienen el build (tampoco compilarían)', () => {
    expect(() => funcionesParaPracticar(['int f() {', '}', 'int f() {', '}'])).toThrow(/dos veces/);
  });

  it('const distingue sobrecargas y la clase distingue métodos iguales de clases distintas', () => {
    expect(
      funcionesParaPracticar([
        'int Pila::tope() {',
        '}',
        'int Pila::tope() const {',
        '}',
        'void Pila::push(int v) {',
        '}',
        'void Cola::push(int v) {',
        '}',
      ]).map((f) => f.etiqueta),
    ).toEqual(['tope()', 'tope() const', 'Pila::push(int v)', 'Cola::push(int v)']);
  });

  it('reconoce constructores con lista de inicialización (sin confundirla con los parámetros)', () => {
    expect(
      funcionesParaPracticar([
        'Fraccion::Fraccion(int n, int d) : num(n), den(d) {',
        '}',
        'Nodo::Nodo(int valor) : dato(valor), sig(NULL) {}',
        'Pila::Pila() : tope(-1) {',
        '}',
      ]).map((f) => [f.etiqueta, f.desde, f.hasta]),
    ).toEqual([
      ['Fraccion(int n, int d)', 1, 2],
      ['Pila()', 4, 5],
    ]);
  });

  it('cada archivo con huecos: las funciones no se pisan y la etiqueta no se repite', () => {
    for (const [ruta, archivo] of [
      ['estructura-de-datos/1-1-tda/fraccion', 'Fraccion.cpp'],
      ['estructura-de-datos/1-1-tda/vector', 'Vector.h'],
      ['estructura-de-datos/1-1-tda/conjunto', 'Conjunto.h'],
      ['estructura-de-datos/00-bases/arreglo-copia', 'Arreglo.cpp'],
    ] as const) {
      const lineas = leerArchivo(ruta, archivo).replace(/\n$/, '').split('\n');
      const f = funcionesParaPracticar(lineas);
      expect(f.length, archivo).toBeGreaterThanOrEqual(5);
      f.forEach((x, i) => {
        expect(x.desde).toBeLessThanOrEqual(x.hasta);
        if (i > 0) expect(x.desde, archivo).toBeGreaterThan(f[i - 1]?.hasta ?? 0);
      });
    }
  });
});
