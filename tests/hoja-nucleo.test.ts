// Hoja del código núcleo (Repaso rápido, DESIGN.md §5): qué tramos salen de cada
// símbolo (también con la llave en otra línea, listas de inicialización,
// definiciones de una línea, plantillas y miembros estáticos), cómo se unen y se
// quitan los comentarios, y que lo que se muestra son los mismos tokens que el
// archivo que compila, menos sus comentarios, sin dejarse ninguna definición.

import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { leerArchivo, leerMeta } from '../src/lib/ejercicios-cpp.ts';
import {
  elementosDeNivelSuperior,
  hojaDeEjercicio,
  hojaDeEjercicios,
  hojaDeUnidad,
  lineasDe,
  lineasMostradas,
  quitarComentarios,
  tramosDelNucleo,
  unirRangos,
  type EjercicioHoja,
  type VistaHoja,
} from '../src/lib/hoja-nucleo.ts';
import { aCorchetes } from '../src/lib/notacion-cpp.ts';
import { tokenizar } from '../src/lib/tokenizador-cpp.ts';

const RAIZ = join('tests', 'fixtures', 'cpp');
const LISTA = 'estructura-de-datos/00-bases/lista-reporte';
const SUMA = 'estructura-de-datos/00-bases/suma-punteros';
const UNIDAD_0 = [
  'estructura-de-datos/00-bases/intercambio',
  'estructura-de-datos/00-bases/nodo-cadena',
  'estructura-de-datos/00-bases/arreglo-copia',
];

const textoDe = (v: VistaHoja | undefined): string =>
  (v?.lineas ?? []).map((l) => l.fragmentos.map((f) => f.texto).join('')).join('\n');

/** Los tokens que cuentan para el compilador: sin comentarios ni espacios. */
const significativos = (texto: string): string[] =>
  tokenizar(texto)
    .filter((t) => t.tipo !== 'comentario')
    .flatMap((t) =>
      t.tipo === 'texto' ? t.texto.split(/\s+/).filter((s) => s !== '') : [t.texto],
    );

const de =
  (archivos: Readonly<Record<string, string>>) =>
  (archivo: string): string =>
    archivos[archivo] ?? '';

/** Las líneas de cada tramo, ya sin comentarios (para comparar con lo esperado). */
function tramos(
  nucleo: readonly string[],
  archivos: Readonly<Record<string, string>>,
): Record<string, string[]> {
  const t = tramosDelNucleo(nucleo, Object.keys(archivos), de(archivos), 'prueba');
  const salida: Record<string, string[]> = {};
  for (const [archivo, rangos] of t.porArchivo) {
    const lineas = lineasDe(quitarComentarios(archivos[archivo] ?? ''));
    salida[archivo] = unirRangos(lineas, rangos).flatMap((r) =>
      lineas.slice(r.desde, r.hasta + 1).map((l) => l.trimEnd()),
    );
  }
  return salida;
}

describe('quitarComentarios', () => {
  it('deja las mismas líneas y no toca un // dentro de una cadena', () => {
    const texto = 'int a; // uno\n/* dos\n   tres */ int b;\nconst char* s = "x // y";\n';
    const limpio = quitarComentarios(texto);
    expect(lineasDe(limpio)).toHaveLength(lineasDe(texto).length);
    expect(limpio).toBe('int a; \n\n int b;\nconst char* s = "x // y";\n');
  });
});

describe('elementos de primer nivel', () => {
  it('cuenta llaves: sin guardas, con «};», y una llave en una cadena o comentario no cuenta', () => {
    const h = [
      '#ifndef A_H',
      '// class Falsa {',
      'class Caja',
      '{',
      'public:',
      '    const char* abre() const { return "{"; }',
      '};',
      'void libre(int a);',
      '#endif',
    ].join('\n');
    const e = elementosDeNivelSuperior(h);
    expect(e.map((x) => [x.desde, x.hasta, x.cuerpo, x.nombre])).toEqual([
      [2, 6, true, undefined],
      [7, 7, false, 'libre'],
    ]);
    expect(e[0]?.cabecera).toBe('class Caja');
  });

  it('el nombre es lo de justo antes del primer «(», con su clase y sin plantilla', () => {
    const cpp = [
      'Nodo* Lista::getCab() const { return cab; }',
      'template <class T>',
      'T Caja<T>::get() const {',
      '    return v;',
      '}',
      'void Lista::f(Nodo::Tipo t) {}',
      'Nodo::Nodo(int d)',
      '    : dato(d), sig(NULL) {',
      '}',
      'int Nodo::cuenta = 0;',
    ].join('\n');
    expect(elementosDeNivelSuperior(cpp).map((x) => [x.desde, x.hasta, x.nombre])).toEqual([
      [0, 0, 'Lista::getCab'],
      [1, 4, 'Caja::get'],
      [5, 5, 'Lista::f'],
      [6, 8, 'Nodo::Nodo'],
      [9, 9, undefined],
    ]);
  });

  it('reconoce los operadores, miembros o libres', () => {
    const cpp = [
      'Arreglo& Arreglo::operator=(const Arreglo& otro) {',
      '    return *this;',
      '}',
      'int& Arreglo::operator[](int i) { return a[i]; }',
      'ostream& operator<<(ostream& o, const Arreglo& x) { return o; }',
    ].join('\n');
    expect(elementosDeNivelSuperior(cpp).map((x) => x.nombre)).toEqual([
      'Arreglo::operator=',
      'Arreglo::operator[]',
      'operator<<',
    ]);
  });

  it('llaves que no cuadran detienen el build', () => {
    expect(() => elementosDeNivelSuperior('void f() {\n  int a;\n', 'x.cpp')).toThrow(/sin cerrar/);
    expect(() => elementosDeNivelSuperior('}\n', 'x.cpp')).toThrow(/de más/);
  });
});

describe('unir y mostrar', () => {
  it('une los tramos que solapan o solo separan líneas en blanco', () => {
    const lineas = ['a', '', 'b', 'c', 'd'];
    expect(
      unirRangos(lineas, [
        { desde: 2, hasta: 2 },
        { desde: 0, hasta: 0 },
        { desde: 4, hasta: 4 },
      ]),
    ).toEqual([
      { desde: 0, hasta: 2 },
      { desde: 4, hasta: 4 },
    ]);
    expect(
      unirRangos(lineas, [
        { desde: 0, hasta: 3 },
        { desde: 2, hasta: 4 },
      ]),
    ).toEqual([{ desde: 0, hasta: 4 }]);
  });

  it('sin comentarios: quita las líneas que solo eran comentario y junta los blancos', () => {
    const original = [
      'class A {',
      '    // nota',
      '    int x; // fin',
      '',
      '',
      '    /* a',
      '       b */',
      '};',
    ];
    const sin = lineasDe(quitarComentarios(original.join('\n')));
    expect(lineasMostradas(original, sin, { desde: 0, hasta: 7 })).toEqual([
      'class A {',
      '    int x;',
      '',
      '};',
    ]);
  });
});

describe('tramosDelNucleo', () => {
  const archivos = {
    'Caja.h': [
      '#ifndef CAJA_H',
      '#define CAJA_H',
      'class Caja {',
      'public:',
      '    Caja(int v);',
      '    int get() const;',
      '    void set(int v);',
      '    static int cuenta;',
      '};',
      '#endif',
    ].join('\n'),
    'Caja.cpp': [
      '#include "Caja.h"',
      'int Caja::cuenta = 0;',
      '',
      'Caja::Caja(int v)',
      '    : valor(v) {',
      '}',
      '',
      'int Caja::get() const { return valor; }',
      '',
      'void Caja::set(int v)',
      '{',
      '    valor = v;',
      '}',
      '',
      'void otra(Caja::Tipo t) {',
      '}',
    ].join('\n'),
    'Libre.h':
      '// Suma.\nint sumar(int a, int b);\n// Resta.\nint restar(int a,\n           int b);\n',
    'Libre.cpp':
      'int sumar(int a, int b) {\n    return a + b;\n}\n\nint restar(int a, int b)\n{\n    return a - b;\n}\n',
  };

  it('una clase: la clase entera y todo lo que define el .cpp, en cualquier formato', () => {
    const t = tramos(['Caja'], archivos);
    expect(t['Caja.h']?.[0]).toBe('class Caja {');
    expect(t['Caja.h']?.at(-1)).toBe('};');
    expect(t['Caja.cpp']).toEqual(
      lineasDe(archivos['Caja.cpp'])
        .slice(1, 13)
        .map((l) => l.trimEnd()),
    );
    // «void otra(Caja::Tipo t)» no es de Caja: su nombre es «otra».
    expect(t['Caja.cpp']?.join('\n')).not.toContain('otra');
  });

  it('un método: la clase entera y solo su definición (la llave en otra línea)', () => {
    const t = tramosDelNucleo(['Caja::set'], Object.keys(archivos), de(archivos), 'prueba');
    expect(t.porArchivo.get('Caja.cpp')).toEqual([{ desde: 9, hasta: 12 }]);
    expect(t.partes).toEqual(['Caja::set()']);
    expect(
      tramosDelNucleo(['Caja::Caja'], Object.keys(archivos), de(archivos), 'p').porArchivo.get(
        'Caja.cpp',
      ),
    ).toEqual([{ desde: 3, hasta: 5 }]);
  });

  it('un método de una clase que ya está entera no se repite', () => {
    const t = tramosDelNucleo(['Caja', 'Caja::get'], Object.keys(archivos), de(archivos), 'p');
    expect(t.partes).toEqual(['la clase Caja']);
  });

  it('una función libre: su declaración (aunque ocupe dos líneas) y su definición', () => {
    expect(tramos(['restar'], archivos)).toEqual({
      'Libre.h': ['int restar(int a,', '           int b);'],
      'Libre.cpp': ['int restar(int a, int b)', '{', '    return a - b;', '}'],
    });
  });

  it('una plantilla en una línea o con su «template» encima', () => {
    const arch = {
      'Par.h':
        'template <class T> class Par {\npublic:\n    T a;\n};\n\ntemplate <class T>\nclass Otra {\n};\n',
    };
    expect(tramos(['Par'], arch)['Par.h']?.[0]).toBe('template <class T> class Par {');
    expect(tramos(['Otra'], arch)['Par.h']).toEqual(['template <class T>', 'class Otra {', '};']);
  });

  it('una plantilla entera en el .h: la clase y sus métodos definidos debajo', () => {
    const arch = {
      'Caja.h': [
        'template <typename T>',
        'class Caja {',
        '    T dato;',
        'public:',
        '    T get() const;',
        '};',
        '',
        '// Devuelve el dato.',
        'template <typename T>',
        'T Caja<T>::get() const {',
        '    return dato;',
        '}',
        '',
        'const int OTRA = 3;',
        '',
      ].join('\n'),
    };
    expect(tramos(['Caja'], arch)['Caja.h']).toEqual([
      'template <typename T>',
      'class Caja {',
      '    T dato;',
      'public:',
      '    T get() const;',
      '};',
      '',
      // La línea que era solo comentario queda en blanco (la vista junta las dos).
      '',
      'template <typename T>',
      'T Caja<T>::get() const {',
      '    return dato;',
      '}',
    ]);
    expect(tramos(['Caja::get'], arch)['Caja.h']?.slice(-3)).toEqual([
      'T Caja<T>::get() const {',
      '    return dato;',
      '}',
    ]);
    // Sin la definición en el .h ni un .cpp, el método no tiene de dónde salir.
    const sinCuerpo = { 'Caja.h': 'template <typename T>\nclass Caja {\n    T get() const;\n};\n' };
    expect(() => tramosDelNucleo(['Caja::get'], ['Caja.h'], de(sinCuerpo), 'p')).toThrow(
      /sin definición en p\/Caja\.h/,
    );
  });

  it('un operador libre («operator<<»): su declaración y su definición', () => {
    const arch = {
      'Par.h': 'class Par {\n};\n\nstd::ostream& operator<<(std::ostream& s, const Par& p);\n',
      'Par.cpp': 'ostream& operator<<(ostream& s, const Par& p) {\n    return s;\n}\n',
    };
    const t = tramos(['operator<<'], arch);
    expect(t['Par.h']).toEqual(['std::ostream& operator<<(std::ostream& s, const Par& p);']);
    expect(t['Par.cpp']?.[0]).toBe('ostream& operator<<(ostream& s, const Par& p) {');
    expect(() => tramosDelNucleo(['operator%'], ['Par.h'], de(arch), 'p')).toThrow(/no es/);
  });

  it('formato, símbolo ausente o sin definición detienen el build', () => {
    const lista = Object.keys(archivos);
    expect(() => tramosDelNucleo(['A::B::c'], lista, de(archivos), 'prueba')).toThrow(
      /no es «Clase»/,
    );
    expect(() => tramosDelNucleo(['Otra'], lista, de(archivos), 'prueba')).toThrow(
      /«Otra» no aparece en prueba/,
    );
    expect(() => tramosDelNucleo(['Caja::borrar'], lista, de(archivos), 'prueba')).toThrow(
      /sin definición en prueba\/Caja\.cpp/,
    );
    const sinCpp = { 'Libre.h': archivos['Libre.h'] };
    expect(() => tramosDelNucleo(['sumar'], Object.keys(sinCpp), de(sinCpp), 'prueba')).toThrow(
      /necesita Libre\.cpp/,
    );
  });
});

describe('hojaDeEjercicio con los ejercicios de prueba', () => {
  it('una clase: un tramo por archivo, sin guardas ni #include ni comentarios', () => {
    const hoja = hojaDeEjercicio(LISTA, RAIZ);
    expect(hoja?.nucleo).toBe('Núcleo: la clase Lista.');
    expect(hoja?.fragmentos.map((f) => f.rotulo)).toEqual([
      'Lista.h · líneas 7–23 de 25',
      'Lista.cpp · líneas 4–30 de 30',
    ]);
    const h = textoDe(hoja?.fragmentos[0]?.vistas[0]);
    expect(h.split('\n')[0]).toBe('class Lista {');
    expect(h).not.toMatch(/\/\/|#|Crea una lista/);
    expect(h.split('\n')).toHaveLength(12);
    expect(hoja?.fragmentos[0]?.vistas.map((v) => v.vista)).toEqual(['unica']);
  });

  it('con *(a + i): las dos vistas, sin el comentario con corchetes', () => {
    const hoja = hojaDeEjercicio(SUMA, RAIZ);
    const cpp = hoja?.fragmentos.find((f) => f.archivo === 'Suma.cpp');
    expect(cpp?.rotulo).toBe('Suma.cpp · líneas 3–9 de 9');
    expect(cpp?.vistas.map((v) => v.vista)).toEqual(['punteros', 'corchetes']);
    expect(textoDe(cpp?.vistas[0])).toContain('acumulado += *(a + i);\n');
    expect(textoDe(cpp?.vistas[0])).not.toContain('a[i]');
    expect(textoDe(cpp?.vistas[1])).toContain('acumulado += a[i];\n');
  });
});

/** Cada vista de cada tramo, comparada con el archivo que compila (sin comentarios). */
function comprobarTokens(hoja: readonly EjercicioHoja[], raiz?: string): number {
  let tramosVistos = 0;
  for (const e of hoja) {
    for (const f of e.fragmentos) {
      const punteros = leerArchivo(e.ruta, f.archivo, raiz);
      for (const v of f.vistas) {
        const fuente = v.vista === 'corchetes' ? aCorchetes(punteros) : punteros;
        const tramo = lineasDe(fuente)
          .slice(f.desde - 1, f.hasta)
          .join('\n');
        expect(significativos(textoDe(v)), `${e.ruta}/${f.rotulo} (${v.vista})`).toEqual(
          significativos(tramo),
        );
        expect(textoDe(v)).not.toMatch(/\/\/|\/\*/);
        expect(textoDe(v)).not.toMatch(/^#/m);
        tramosVistos++;
      }
    }
  }
  return tramosVistos;
}

/**
 * Cobertura, sin usar los rangos que calcula la hoja: toda línea de primer nivel
 * (columna 0) del .h o del .cpp que nombra un símbolo del núcleo («Nodo::…»,
 * «class Nodo», «intercambiarValor(») aparece en lo que se muestra.
 */
function comprobarCobertura(hoja: readonly EjercicioHoja[], raiz?: string): number {
  let lineas = 0;
  for (const e of hoja) {
    const meta = leerMeta(e.ruta, raiz);
    const mostradas = new Set(
      e.fragmentos.flatMap((f) => textoDe(f.vistas[0]).split('\n')).map((l) => l.trimEnd()),
    );
    for (const archivo of meta.archivos.filter((a) => /\.(h|cpp)$/.test(a) && a !== 'main.cpp')) {
      const limpias = lineasDe(quitarComentarios(leerArchivo(e.ruta, archivo, raiz)));
      for (const simbolo of meta.nucleo) {
        const [crudo = '', miembro] = simbolo.split('::');
        // «operator<<» lleva caracteres especiales de las expresiones regulares.
        const nombre = crudo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const patron =
          miembro === undefined
            ? new RegExp(
                `^(?:(?:class|struct)\\s+${nombre}\\b|[^\\s#}].*\\b${nombre}(?:<[^>]*>)?::)|^[^\\s#}].*\\b${nombre}\\s*\\(`,
              )
            : new RegExp(`^[^\\s#}].*\\b${nombre}(?:<[^>]*>)?::~?${miembro}\\s*\\(`);
        for (const l of limpias.filter((x) => patron.test(x))) {
          expect(mostradas.has(l.trimEnd()), `${e.ruta}/${archivo}: falta «${l}»`).toBe(true);
          lineas++;
        }
      }
    }
  }
  return lineas;
}

describe('lo que se muestra es lo que compila, sin dejarse nada', () => {
  it('ejercicios de prueba: mismos tokens y todas sus definiciones', () => {
    const hoja = hojaDeEjercicios([LISTA, SUMA], RAIZ);
    expect(comprobarTokens(hoja, RAIZ)).toBeGreaterThan(0);
    expect(comprobarCobertura(hoja, RAIZ)).toBeGreaterThan(5);
  });

  it('Unidad 0: intercambio, nodo-cadena y arreglo-copia, en su orden', () => {
    const hoja = hojaDeEjercicios([...UNIDAD_0, UNIDAD_0[0] ?? '']);
    expect(hoja.map((e) => e.ruta)).toEqual(UNIDAD_0);
    expect(hoja.map((e) => e.titulo)).toEqual(UNIDAD_0.map((r) => leerMeta(r).titulo));
    expect(hoja[0]?.nucleo).toBe(
      'Núcleo: intercambiarValor(), intercambiarReferencia() e intercambiarPuntero().',
    );
    expect(comprobarTokens(hoja)).toBeGreaterThanOrEqual(6);
    expect(comprobarCobertura(hoja)).toBeGreaterThanOrEqual(10);
    // Las tres declaraciones de Intercambio.h, separadas solo por comentarios, en un tramo.
    expect(hoja[0]?.fragmentos.filter((f) => f.archivo === 'Intercambio.h')).toHaveLength(1);
  });

  it('Unidad 1.1: plantillas enteras en el .h y operadores libres, sin dejarse nada', () => {
    const rutas = ['fraccion', 'conjunto', 'vector'].map((e) => `estructura-de-datos/1-1-tda/${e}`);
    const hoja = hojaDeEjercicios(rutas);
    expect(hoja[0]?.nucleo).toBe('Núcleo: la clase Fraccion, operator<<() y operator>>().');
    expect(comprobarTokens(hoja)).toBeGreaterThanOrEqual(4);
    // Toda definición «Vector<T>::…» y «Conjunto<T>::…» del .h sale en la hoja.
    expect(comprobarCobertura(hoja)).toBeGreaterThanOrEqual(30);
    const vector = hoja.find((e) => e.ruta.endsWith('/vector'));
    const texto = vector?.fragmentos.map((f) => textoDe(f.vistas[0])).join('\n') ?? '';
    expect(texto).toContain('void Vector<T>::crecer() {');
    expect(texto).toContain('Vector<T>::~Vector() {');
  });

  it('los declarados en «nucleo» entran con los propuestos, por nivel y primero dentro del suyo', () => {
    const de = (e: string) => `estructura-de-datos/3-1-metodologias/${e}`;
    const pistas = { papel: 'a', memoria: 'b', estructura: 'c' };
    const propuestos = [{ ejercicio: de('seleccion-actividades'), pistas }];
    const rutas = (nucleo?: string[]) => hojaDeUnidad({ propuestos, nucleo }).map((e) => e.ruta);
    expect(rutas()).toEqual([de('seleccion-actividades')]);
    const hoja = hojaDeUnidad({
      propuestos,
      nucleo: ['reinas', 'mochila', 'cambio-monedas', 'orden-mezcla'].map(de),
    });
    expect(hoja.map((e) => e.ruta)).toEqual(
      ['cambio-monedas', 'orden-mezcla', 'mochila', 'seleccion-actividades', 'reinas'].map(de),
    );
    expect(comprobarTokens(hoja)).toBeGreaterThanOrEqual(10);
    expect(comprobarCobertura(hoja)).toBeGreaterThanOrEqual(19);
    // Uno declarado tiene que existir y traer núcleo: no se salta en silencio.
    expect(() => rutas([de('primera-victoria')])).toThrow(/no declara ninguno/);
    expect(() => rutas([de('no-existe')])).toThrow(/no-existe, en «nucleo» de la unidad: /);
  });

  it('un ejemplo (sin núcleo) no sale', () => {
    expect(hojaDeEjercicio('estructura-de-datos/00-bases/primera-victoria')).toBeUndefined();
  });
});
