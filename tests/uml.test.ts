// El diagrama de clases de cada ejercicio coincide con las declaraciones de sus
// .h, en los dos sentidos; y el lector de .h entiende el C++ del curso.

import { describe, expect, it } from 'vitest';
import { leerArchivo, leerMeta, listarEjercicios } from '../src/lib/ejercicios-cpp.ts';
import type { Uml } from '../src/lib/meta-ejercicio.ts';
import { compararUml, leerClases, normalizarTipo } from '../src/lib/uml.ts';

function clasesDe(ruta: string) {
  const meta = leerMeta(ruta);
  return meta.archivos
    .filter((a) => a.endsWith('.h'))
    .flatMap((a) => leerClases(leerArchivo(ruta, a)));
}

describe('ejercicios reales', () => {
  it('hay al menos un ejercicio', () => {
    expect(listarEjercicios()).toContain('estructura-de-datos/00-bases/nodo-cadena');
  });

  it('el diagrama de cada ejercicio coincide con sus .h', () => {
    for (const ruta of listarEjercicios()) {
      expect(compararUml(leerMeta(ruta).uml, clasesDe(ruta)), ruta).toEqual([]);
    }
  });

  it('Nodo.h se lee completo', () => {
    const [nodo] = clasesDe('estructura-de-datos/00-bases/nodo-cadena');
    expect(nodo?.atributos).toEqual([
      { visibilidad: '-', nombre: 'dato', tipo: 'int', estatico: false },
      { visibilidad: '-', nombre: 'sig', tipo: 'Nodo*', estatico: false },
    ]);
    expect(nodo?.operaciones.map((o) => [o.nombre, o.retorno, o.consulta])).toEqual([
      ['Nodo', undefined, false],
      ['getDato', 'int', true],
      ['getSig', 'Nodo*', true],
      ['setDato', 'void', false],
      ['setSig', 'void', false],
    ]);
  });
});

describe('detecta diferencias', () => {
  const ruta = 'estructura-de-datos/00-bases/nodo-cadena';
  const base = () => structuredClone(leerMeta(ruta).uml);
  const conH = (uml: Uml, h: string) => compararUml(uml, leerClases(h));
  const nodoH = () => leerArchivo(ruta, 'Nodo.h');

  it('un método que falta en el .h', () => {
    const h = nodoH().replace(
      /\s*\/\/ Cambia el dato guardado\.\n\s*void setDato\(int valor\);/,
      '',
    );
    expect(conH(base(), h)).toEqual(['Nodo: el .h no declara la operación «setDato(int)».']);
  });

  it('un método del .h que el diagrama no muestra', () => {
    const uml = base();
    const nodo = uml.clases[0];
    if (nodo) nodo.operaciones = nodo.operaciones.filter((o) => o.nombre !== 'getSig');
    expect(conH(uml, nodoH())).toEqual([
      'Nodo: el diagrama no muestra la operación «getSig() const» del .h.',
    ]);
  });

  it('visibilidad, tipo, retorno, const y nombres de parámetros', () => {
    const uml = base();
    const nodo = uml.clases[0];
    if (!nodo) throw new Error('falta Nodo');
    const [dato] = nodo.atributos;
    if (dato) {
      dato.visibilidad = '+';
      dato.tipo = 'double';
    }
    nodo.operaciones = nodo.operaciones.map((o) => {
      if (o.nombre === 'getDato') return { ...o, retorno: 'long' };
      if (o.nombre === 'setSig') return { ...o, parametros: [{ nombre: 'otro', tipo: 'Nodo*' }] };
      return o;
    });
    const diferencias = conH(uml, nodoH());
    expect(diferencias).toEqual([
      'Nodo: el atributo «dato» es «-» en el .h y «+» en el diagrama.',
      'Nodo: el atributo «dato» es «int» en el .h y «double» en el diagrama.',
      'Nodo: «getDato() const» devuelve «int» en el .h y «long» en el diagrama.',
      'Nodo: «setSig(Nodo*)» nombra sus parámetros «siguiente» en el .h y «otro» en el diagrama.',
    ]);
  });

  it('un método const en el .h que el diagrama no marca como consulta', () => {
    const uml = base();
    const nodo = uml.clases[0];
    if (nodo) {
      nodo.operaciones = nodo.operaciones.map((o) =>
        o.nombre === 'getDato' ? { ...o, consulta: undefined } : o,
      );
    }
    expect(conH(uml, nodoH())).toEqual([
      'Nodo: el .h no declara la operación «getDato()».',
      'Nodo: el diagrama no muestra la operación «getDato() const» del .h.',
    ]);
  });

  it('un rol que no es un atributo de la clase con ese tipo', () => {
    const uml = base();
    const [relacion] = uml.relaciones;
    if (relacion) relacion.rol = 'siguiente';
    expect(conH(uml, nodoH())).toEqual([
      'La relación de «Nodo» con «Nodo» usa el rol «siguiente», que no es un atributo de «Nodo» con tipo «Nodo».',
    ]);
    if (relacion) relacion.rol = 'dato';
    expect(conH(uml, nodoH())).toHaveLength(1);
  });

  it('una clase que falta o sobra', () => {
    expect(conH(base(), '')).toEqual(['Ningún .h declara la clase «Nodo» del diagrama.']);
    expect(conH(base(), `${nodoH()}\nclass Extra { };`)).toEqual([
      'El diagrama no muestra la clase «Extra» de los .h.',
    ]);
  });
});

describe('herencia, static y virtual pura', () => {
  const h = `
    class Figura {
    public:
        virtual double area() const = 0;
        static int contar();
    private:
        static int total;
    };
    class Cuadrado : public Figura {
    private:
        double lado;
    public:
        double area() const;
    };`;
  const uml = (): Uml => ({
    clases: [
      {
        nombre: 'Figura',
        atributos: [{ visibilidad: '-', nombre: 'total', tipo: 'int', estatico: true }],
        operaciones: [
          {
            visibilidad: '+',
            nombre: 'area',
            parametros: [],
            retorno: 'double',
            consulta: true,
            abstracta: true,
          },
          { visibilidad: '+', nombre: 'contar', parametros: [], retorno: 'int', estatico: true },
        ],
      },
      {
        nombre: 'Cuadrado',
        atributos: [{ visibilidad: '-', nombre: 'lado', tipo: 'double' }],
        operaciones: [
          { visibilidad: '+', nombre: 'area', parametros: [], retorno: 'double', consulta: true },
        ],
      },
    ],
    relaciones: [{ tipo: 'generalizacion', desde: 'Cuadrado', hasta: 'Figura' }],
  });

  it('coinciden cuando el diagrama dice lo mismo que el .h', () => {
    expect(compararUml(uml(), leerClases(h))).toEqual([]);
    expect(leerClases(h)[1]?.bases).toEqual(['Figura']);
  });

  it('detecta static, virtual pura y herencia que faltan en el diagrama', () => {
    const sinMarcas = uml();
    const [figura] = sinMarcas.clases;
    if (figura) {
      figura.atributos = figura.atributos.map((a) => ({ ...a, estatico: undefined }));
      figura.operaciones = figura.operaciones.map((o) => ({
        ...o,
        estatico: undefined,
        abstracta: undefined,
      }));
    }
    sinMarcas.relaciones = [];
    expect(compararUml(sinMarcas, leerClases(h))).toEqual([
      'Figura: el atributo «total» es static en el .h y el diagrama dice lo contrario.',
      'Figura: «area() const» es virtual pura en el .h y el diagrama dice lo contrario.',
      'Figura: «contar()» es static en el .h y el diagrama dice lo contrario.',
      'El diagrama no muestra que «Cuadrado» hereda de «Figura».',
    ]);
  });

  it('detecta una herencia del diagrama que el .h no tiene', () => {
    const sinBase = h.replace(' : public Figura', '');
    expect(compararUml(uml(), leerClases(sinBase))).toEqual([
      '«Cuadrado» no hereda de «Figura» en el .h, como dice el diagrama.',
    ]);
  });

  it('una plantilla de función suelta no contamina a la clase siguiente', () => {
    const [clase] = leerClases('template <class T> void f(T& x);\nclass A { int x; };');
    expect(clase?.plantilla).toBeUndefined();
  });

  it('las versiones const y no const de un método no se pisan', () => {
    const [c] = leerClases('class A { public: int& at(int i); const int& at(int i) const; };');
    const umlA: Uml = {
      clases: [
        {
          nombre: 'A',
          atributos: [],
          operaciones: [
            {
              visibilidad: '+',
              nombre: 'at',
              parametros: [{ nombre: 'i', tipo: 'int' }],
              retorno: 'int&',
            },
          ],
        },
      ],
      relaciones: [],
    };
    expect(compararUml(umlA, c === undefined ? [] : [c])).toEqual([
      'A: el diagrama no muestra la operación «at(int) const» del .h.',
    ]);
  });
});

describe('leerClases', () => {
  it('plantillas, operadores, cuerpos en línea, protected y destructor', () => {
    const h = `
      #ifndef PILA_H
      #define PILA_H
      #include <cstddef>
      template <typename T>
      class Pila {
      private:
          T* datos;
          int tope, capacidad;
          static const int MAX = 10;
          int marcas[MAX];
      protected:
          void crecer();
      public:
          Pila();
          explicit Pila(int capacidad = 10);
          Pila(const Pila<T>& otra);
          ~Pila() { delete[] datos; }
          Pila<T>& operator=(const Pila<T>& otra);
          bool operator==(const Pila<T>& otra) const;
          T operator()(int i) const;
          bool estaVacia() const { return tope == -1; }
          friend std::ostream& operator<<(std::ostream& salida, const Pila<T>& p);
      };
      #endif`;
    const [pila] = leerClases(h);
    expect(pila?.nombre).toBe('Pila');
    expect(pila?.plantilla).toBe('T');
    expect(pila?.atributos).toEqual([
      { visibilidad: '-', nombre: 'datos', tipo: 'T*', estatico: false },
      { visibilidad: '-', nombre: 'tope', tipo: 'int', estatico: false },
      { visibilidad: '-', nombre: 'capacidad', tipo: 'int', estatico: false },
      { visibilidad: '-', nombre: 'MAX', tipo: 'const int', estatico: true },
      { visibilidad: '-', nombre: 'marcas', tipo: 'int[MAX]', estatico: false },
    ]);
    expect(
      pila?.operaciones.map((o) => [
        o.visibilidad,
        o.nombre,
        o.parametros.map((p) => `${p.tipo} ${p.nombre}`).join(', '),
        o.retorno ?? '',
        o.consulta,
      ]),
    ).toEqual([
      ['#', 'crecer', '', 'void', false],
      ['+', 'Pila', '', '', false],
      ['+', 'Pila', 'int capacidad', '', false],
      ['+', 'Pila', 'const Pila<T>& otra', '', false],
      ['+', '~Pila', '', '', false],
      ['+', 'operator=', 'const Pila<T>& otra', 'Pila<T>&', false],
      ['+', 'operator==', 'const Pila<T>& otra', 'bool', true],
      ['+', 'operator()', 'int i', 'T', true],
      ['+', 'estaVacia', '', 'bool', true],
    ]);
  });

  it('struct es pública por defecto; las declaraciones adelantadas se ignoran', () => {
    const clases = leerClases('class Nodo;\nstruct Punto { int x; int y; };');
    expect(clases).toHaveLength(1);
    expect(clases[0]?.atributos.map((a) => a.visibilidad)).toEqual(['+', '+']);
  });

  it('los comentarios no cuentan como declaraciones', () => {
    const [c] = leerClases('class A {\n  // int falso;\n  /* void otro(); */\n  int real;\n};');
    expect(c?.atributos.map((a) => a.nombre)).toEqual(['real']);
    expect(c?.operaciones).toEqual([]);
  });

  it('normalizarTipo iguala espacios', () => {
    expect(normalizarTipo('Nodo *')).toBe('Nodo*');
    expect(normalizarTipo('const  Pila < T > &')).toBe('const Pila<T>&');
    expect(normalizarTipo('unsigned int')).toBe('unsigned int');
  });
});
