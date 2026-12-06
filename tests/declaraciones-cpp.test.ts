// Ejercicios sin clases y núcleo de examen con funciones libres: el lector de
// funciones de un .h, la comparación del ejercicio completo (diagrama opcional
// solo sin clases) y lo que detiene el build (comprobarDeclaraciones).

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { archivosNucleo, comprobarDeclaraciones, leerMeta } from '../src/lib/ejercicios-cpp.ts';
import { esquemaMetaEjercicio } from '../src/lib/meta-ejercicio.ts';
import { compararEjercicio, leerClases, leerFunciones } from '../src/lib/uml.ts';

describe('leerFunciones', () => {
  it('lee las funciones libres con sus parámetros y su retorno', () => {
    const h = [
      '#ifndef INTERCAMBIO_H',
      '#define INTERCAMBIO_H',
      '// Intercambia dos copias: afuera no cambia nada.',
      'void intercambiarValor(int a, int b);',
      'void intercambiarReferencia(int& a, int& b);',
      'void intercambiarPuntero(int* a, int* b);',
      '#endif',
    ].join('\n');
    expect(leerFunciones(h)).toEqual([
      {
        nombre: 'intercambiarValor',
        parametros: [
          { nombre: 'a', tipo: 'int' },
          { nombre: 'b', tipo: 'int' },
        ],
        retorno: 'void',
      },
      {
        nombre: 'intercambiarReferencia',
        parametros: [
          { nombre: 'a', tipo: 'int&' },
          { nombre: 'b', tipo: 'int&' },
        ],
        retorno: 'void',
      },
      {
        nombre: 'intercambiarPuntero',
        parametros: [
          { nombre: 'a', tipo: 'int*' },
          { nombre: 'b', tipo: 'int*' },
        ],
        retorno: 'void',
      },
    ]);
  });

  it('no cuenta los métodos de las clases ni lo que no es una función', () => {
    const h = [
      'class Nodo;',
      'class Lista { public: int contar() const; void vaciar() { cab = 0; } private: Nodo* cab; };',
      'struct Punto { int x; int y; };',
      'enum Color { ROJO, VERDE };',
      'typedef int (*Comparador)(int, int);',
      'extern int contador;',
      'const int MAX = 10;',
      '// int comentada(int x);',
      '/* void tambien(); */',
      'inline int doble(int x) { return 2 * x; }',
      'template <class T> T mayor(T a, T b);',
      'namespace util { bool esPar(int n); }',
      'std::ostream& operator<<(std::ostream& salida, const Punto& p);',
      'int suma(void);',
    ].join('\n');
    expect(leerFunciones(h).map((f) => [f.nombre, f.retorno, f.parametros.length])).toEqual([
      ['doble', 'int', 1],
      ['mayor', 'T', 2],
      ['esPar', 'bool', 1],
      ['operator<<', 'std::ostream&', 2],
      ['suma', 'int', 0],
    ]);
  });

  it('un .h solo con una clase no tiene funciones libres', () => {
    expect(leerFunciones('class A { public: A(int valor); ~A(); };')).toEqual([]);
  });

  const nombres = (h: string) => leerFunciones(h).map((f) => f.nombre);
  /** Une líneas con salto de línea. */
  const L = (...lineas: string[]) => lineas.join('\n');

  it('un retorno con «struct» o «class» delante sigue siendo una función', () => {
    expect(nombres(L('struct Punto crear(int x);', 'class Nodo* buscar(int dato);'))).toEqual([
      'crear',
      'buscar',
    ]);
    expect(nombres(L('struct Punto crear() { Punto p; return p; }', 'int despues();'))).toEqual([
      'crear',
      'despues',
    ]);
  });

  it('variables con paréntesis y punteros a función no son funciones', () => {
    const h = L(
      'Punto origen(0, 0);',
      'int x = f(3);',
      'int (*cmp)(int, int);',
      'void (*avisar)(int);',
      'Nodo vacio(NULL);',
      'bool listo(true);',
      'int real(int n);',
    );
    expect(nombres(h)).toEqual(['real']);
  });

  it('inline namespace y extern "C" se recorren por dentro', () => {
    const h = L(
      'inline namespace v1 { int uno(); }',
      'extern "C" { int dos(int a); }',
      'extern "C" int tres();',
      'extern int cuatro(int b);',
      'extern int contador;',
    );
    expect(nombres(h)).toEqual(['uno', 'dos', 'tres', 'cuatro']);
  });

  it('una macro de varias líneas (con barra invertida) no se lee como código', () => {
    const h = L('#define MAYOR(a, b) \\', '    ((a) > (b) ? (a) : (b))', 'int real();');
    expect(nombres(h)).toEqual(['real']);
    expect(leerClases(L('#define X \\', '  class Falsa { int y; };', 'int z;'))).toEqual([]);
  });

  it('una llave sin cerrar se avisa en vez de leer a medias', () => {
    expect(() => leerFunciones(L('void f() {', 'int g();'))).toThrow(/«\{» sin su «\}»/);
    expect(() => leerClases('class A { int x;')).toThrow(/«\{» sin su «\}»/);
  });
});

describe('leerClases: struct anónima y usos que no son clases', () => {
  it('«typedef struct { … } Punto;» es la clase Punto (no se escapa del diagrama)', () => {
    const [punto] = leerClases('typedef struct { int x; int y; } Punto;');
    expect(punto?.nombre).toBe('Punto');
    expect(punto?.atributos.map((a) => a.nombre)).toEqual(['x', 'y']);
    const h = 'typedef struct { int x; } Punto;\nint f();';
    expect(compararEjercicio({ nucleo: ['f'] }, [h])).toEqual([
      'El .h declara la clase «Punto», pero meta.json no tiene diagrama («uml»): solo un ejercicio sin clases puede ir sin él.',
    ]);
  });

  it('ni «struct Punto crear() { … }» ni «enum class» son clases', () => {
    expect(leerClases('struct Punto crear() { Punto p; return p; }')).toEqual([]);
    expect(leerClases('enum class Color { ROJO, VERDE };')).toEqual([]);
    const h = 'class Nodo;\nclass Lista final { int n; };';
    expect(leerClases(h).map((c) => c.nombre)).toEqual(['Lista']);
  });
});

describe('compararEjercicio', () => {
  const FUNCIONES =
    'void intercambiarValor(int a, int b);\nvoid intercambiarPuntero(int* a, int* b);';
  const CLASE = 'class Nodo { private: int dato; };';
  const umlNodo = {
    clases: [
      {
        nombre: 'Nodo',
        atributos: [{ visibilidad: '-' as const, nombre: 'dato', tipo: 'int' }],
        operaciones: [],
      },
    ],
    relaciones: [],
  };

  it('sin diagrama y sin clases: coincide; el núcleo puede nombrar funciones libres', () => {
    expect(compararEjercicio({ nucleo: ['intercambiarValor'] }, [FUNCIONES])).toEqual([]);
    expect(
      compararEjercicio({ nucleo: ['intercambiarValor', 'intercambiarPuntero'] }, [FUNCIONES]),
    ).toEqual([]);
  });

  it('sin diagrama, un .h con una clase detiene todo', () => {
    expect(compararEjercicio({ nucleo: ['intercambiarValor'] }, [FUNCIONES, CLASE])).toEqual([
      'El .h declara la clase «Nodo», pero meta.json no tiene diagrama («uml»): solo un ejercicio sin clases puede ir sin él.',
    ]);
  });

  it('un núcleo que no es una clase del diagrama ni una función declarada', () => {
    expect(compararEjercicio({ nucleo: ['intercambiar'] }, [FUNCIONES])).toEqual([
      'El núcleo de examen nombra «intercambiar», que no es una clase del diagrama ni una función declarada en un .h.',
    ]);
    // Una función que solo está en un .cpp (no en un .h) no cuenta.
    expect(compararEjercicio({ nucleo: ['auxiliar'] }, [''])).toHaveLength(1);
  });

  it('con diagrama: compara las clases y admite clases y funciones en el núcleo', () => {
    expect(
      compararEjercicio({ uml: umlNodo, nucleo: ['Nodo', 'intercambiarValor'] }, [
        CLASE,
        FUNCIONES,
      ]),
    ).toEqual([]);
    expect(compararEjercicio({ uml: umlNodo, nucleo: ['Nodo'] }, [FUNCIONES])).toEqual([
      'Ningún .h declara la clase «Nodo» del diagrama.',
    ]);
  });
});

describe('esquema de meta.json sin diagrama', () => {
  const base = {
    titulo: 'Intercambio',
    nivel: 'basico',
    enunciado: 'Tres formas de pasar parámetros.',
    archivos: ['Intercambio.h', 'Intercambio.cpp', 'main.cpp'],
    nucleo: ['intercambiarValor'],
    casos: [
      { id: '1', descripcion: 'Normal.' },
      { id: '2', descripcion: 'Borde.', borde: true },
    ],
  };
  const campos = (datos: unknown) => {
    const r = esquemaMetaEjercicio.safeParse(datos);
    return r.success ? [] : r.error.issues.map((i) => i.path.map(String).join('.'));
  };

  it('acepta un ejercicio sin «uml» (los .h se comprueban aparte)', () => {
    expect(campos(base)).toEqual([]);
  });

  it('sin diagrama, «Clase::metodo» en el núcleo no tiene dónde estar', () => {
    expect(campos({ ...base, nucleo: ['Nodo::getDato'] })).toEqual(['nucleo.0']);
  });

  it('el núcleo admite operadores de la lista blanca, libres o de una clase', () => {
    expect(campos({ ...base, nucleo: ['operator<<', 'operator>>'] })).toEqual([]);
    const malos = campos({ ...base, nucleo: ['operator%', 'operator<<x', 'A::B::c'] });
    expect([...new Set(malos)]).toEqual(['nucleo.0', 'nucleo.1', 'nucleo.2']);
  });

  it('un operador libre del .h cuenta como función del núcleo', () => {
    const h = 'std::ostream& operator<<(std::ostream& s, const Par& p);\n';
    expect(compararEjercicio({ nucleo: ['operator<<'] }, [h])).toEqual([]);
    expect(compararEjercicio({ nucleo: ['operator>>'] }, [h])).toEqual([
      'El núcleo de examen nombra «operator>>», que no es una clase del diagrama ni una función declarada en un .h.',
    ]);
  });
});

describe('comprobarDeclaraciones y archivosNucleo', () => {
  const RUTA = 'estructura-de-datos/00-bases/solo-funciones';
  let raiz = '';
  let carpeta = '';
  const meta = {
    titulo: 'Solo funciones (prueba)',
    nivel: 'basico',
    enunciado: 'Ejercicio temporal de prueba.',
    archivos: ['Doble.h', 'Doble.cpp', 'main.cpp'],
    nucleo: ['doble'],
    casos: [
      { id: '1', descripcion: 'Normal.' },
      { id: '2', descripcion: 'Borde.', borde: true },
    ],
  };
  const escribirMeta = (datos: unknown) => {
    writeFileSync(join(carpeta, 'meta.json'), JSON.stringify(datos));
  };

  beforeAll(() => {
    raiz = mkdtempSync(join(tmpdir(), 'cuaderno-declaraciones-'));
    carpeta = join(raiz, 'cpp', ...RUTA.split('/'));
    mkdirSync(carpeta, { recursive: true });
    writeFileSync(join(carpeta, 'Doble.h'), '// Devuelve el doble.\nint doble(int x);\n');
    writeFileSync(
      join(carpeta, 'Doble.cpp'),
      '#include "Doble.h"\nint doble(int x) { return 2 * x; }\n',
    );
    writeFileSync(
      join(carpeta, 'main.cpp'),
      '#include "Doble.h"\nint main() { return doble(0); }\n',
    );
    escribirMeta(meta);
  });
  afterAll(() => {
    rmSync(raiz, { recursive: true, force: true });
  });

  it('sin clases ni diagrama: pasa, y la marca del núcleo va al .h y al .cpp de la función', () => {
    expect(leerMeta(RUTA, raiz).uml).toBeUndefined();
    expect(() => {
      comprobarDeclaraciones(RUTA, raiz);
    }).not.toThrow();
    expect([...archivosNucleo(RUTA, raiz)]).toEqual(['Doble.h', 'Doble.cpp']);
  });

  it('una clase en el .h sin diagrama, o un núcleo inexistente, detienen el build', () => {
    writeFileSync(join(carpeta, 'Doble.h'), 'int doble(int x);\nclass Oculta { int x; };\n');
    expect(() => {
      comprobarDeclaraciones(RUTA, raiz);
    }).toThrow(
      /solo-funciones: el diagrama o el núcleo de examen no coinciden con los \.h:\n {2}El \.h declara la clase «Oculta»/,
    );
    writeFileSync(join(carpeta, 'Doble.h'), 'int doble(int x);\n');
    escribirMeta({ ...meta, nucleo: ['triple'] });
    expect(() => {
      comprobarDeclaraciones(RUTA, raiz);
    }).toThrow(/nombra «triple»/);
    escribirMeta(meta);
  });

  it('el bloque de código, el diagrama y las descargas llaman a la comprobación', () => {
    // Los tres leen cpp/ del proyecto (no una raíz temporal): se comprueba en su fuente
    // que la llamada sigue ahí, porque sin ella un desajuste llegaría a publicarse.
    for (const archivo of [
      'src/components/BloqueCodigo.astro',
      'src/components/Uml.astro',
      'src/pages/descargas/[...archivo].ts',
    ]) {
      expect(readFileSync(archivo, 'utf8'), archivo).toMatch(
        /comprobarDeclaraciones\(ejercicio\);/,
      );
    }
  });

  it('nodo-cadena (con clase) marca Nodo.h y Nodo.cpp, como antes', () => {
    const real = 'estructura-de-datos/00-bases/nodo-cadena';
    expect(() => {
      comprobarDeclaraciones(real);
    }).not.toThrow();
    expect([...archivosNucleo(real)]).toEqual(['Nodo.h', 'Nodo.cpp']);
  });
});
