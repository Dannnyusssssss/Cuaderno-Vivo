// «Estudio» de diagrama (Hito 3.1 D): partes del diagrama con su marco, y las
// validaciones que detienen el build (toda parte explicada una vez, anclada al
// texto del diagrama y a una línea del .h que la declara).

import { describe, expect, it } from 'vitest';
import { ESTUDIO_NODO_UML } from '../src/explicaciones/estudio/nodo-uml.ts';
import {
  disenarDiagrama,
  MEDIDAS,
  partesDeDiagrama,
  type ParteDiagrama,
} from '../src/lib/diagrama-clases.ts';
import { leerMeta } from '../src/lib/ejercicios-cpp.ts';
import {
  type DefinicionEstudioUml,
  lineaNombraParte,
  prepararEstudioUml,
  tipoDeTramo,
  type TramoUml,
} from '../src/lib/estudio-uml.ts';
import { TOPES_ESTUDIO } from '../src/lib/estudio.ts';
import type { Uml } from '../src/lib/meta-ejercicio.ts';

const umlDe = (ejercicio: string): Uml => {
  const uml = leerMeta(ejercicio).uml;
  if (uml === undefined) throw new Error(`${ejercicio} sin diagrama`);
  return uml;
};
const NODO = 'estructura-de-datos/00-bases/nodo-cadena';
const ARREGLO = 'estructura-de-datos/00-bases/arreglo-copia';

/** Copia del Estudio de Nodo con los tramos cambiados. */
function conTramos(tramos: readonly TramoUml[]): DefinicionEstudioUml {
  return { ...ESTUDIO_NODO_UML, tramos };
}
const tramos = ESTUDIO_NODO_UML.tramos;
const tramo = (i: number): TramoUml => {
  const t = tramos[i];
  if (t === undefined) throw new Error(`sin tramo ${String(i)}`);
  return t;
};
const cambiar = (i: number, cambio: Partial<TramoUml>) =>
  conTramos(tramos.map((t, k) => (k === i ? { ...t, ...cambio } : t)));
const preparar = (def: DefinicionEstudioUml) => () => prepararEstudioUml(def, 'prueba');

describe('partesDeDiagrama', () => {
  const uml = umlDe(NODO);
  const diagrama = disenarDiagrama(uml);
  const partes = partesDeDiagrama(uml, diagrama);

  it('Nodo: clase, atributos, operaciones y relación, en ese orden', () => {
    expect(partes.map((p) => p.clave)).toEqual([
      'clase Nodo',
      'Nodo | - dato : int',
      'Nodo | - sig : Nodo*',
      'Nodo | + Nodo(valor : int)',
      'Nodo | + getDato() : int',
      'Nodo | + getSig() : Nodo*',
      'Nodo | + setDato(valor : int) : void',
      'Nodo | + setSig(siguiente : Nodo*) : void',
      'asociacion Nodo -> Nodo sig',
    ]);
    expect(partes.map((p) => p.tipo)).toEqual([
      'clase',
      'atributo',
      'atributo',
      'constructor',
      'metodo',
      'metodo',
      'metodo',
      'metodo',
      'asociacion',
    ]);
  });

  it('cada parte apunta a sus textos o a su trazo, y cada texto es de una sola parte', () => {
    const vistos = new Set<string>();
    for (const p of partes) {
      if ('caja' in p.donde) {
        const caja = diagrama.cajas[p.donde.caja];
        for (const t of p.donde.textos) {
          expect(caja?.textos[t], p.clave).toBeDefined();
          const clave = `${String(p.donde.caja)}:${String(t)}`;
          expect(vistos.has(clave), clave).toBe(false);
          vistos.add(clave);
        }
      } else {
        expect(diagrama.trazos[p.donde.trazo], p.clave).toBeDefined();
      }
    }
    // Todos los textos de las cajas tienen dueño.
    const total = diagrama.cajas.reduce((n, c) => n + c.textos.length, 0);
    expect(vistos.size).toBe(total);
    // El texto de un atributo o una operación es el que se dibuja.
    for (const p of partes.filter(
      (q) => q.categoria === 'atributo' || q.categoria === 'operacion',
    )) {
      if (!('caja' in p.donde)) throw new Error(p.clave);
      expect(diagrama.cajas[p.donde.caja]?.textos[p.donde.textos[0] ?? -1]?.texto).toBe(p.texto);
    }
  });

  it('los marcos quedan dentro del diagrama; los de la caja, dentro de la caja y sin pisarse', () => {
    const caja = diagrama.cajas[0];
    if (caja === undefined) throw new Error('sin caja');
    for (const { marco, clave } of partes) {
      expect(marco.x, clave).toBeGreaterThanOrEqual(0);
      expect(marco.y, clave).toBeGreaterThanOrEqual(0);
      expect(marco.x + marco.ancho, clave).toBeLessThanOrEqual(diagrama.ancho);
      expect(marco.y + marco.alto, clave).toBeLessThanOrEqual(diagrama.alto);
    }
    const deCaja = partes.filter((p) => p.categoria !== 'relacion');
    for (const { marco, clave } of deCaja) {
      expect(marco.x, clave).toBeGreaterThan(caja.x);
      expect(marco.x + marco.ancho, clave).toBeLessThan(caja.x + caja.ancho);
      expect(marco.y, clave).toBeGreaterThan(caja.y);
      expect(marco.y + marco.alto, clave).toBeLessThan(caja.y + caja.alto);
    }
    const ordenados = deCaja.map((p) => p.marco).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ordenados.length; i += 1) {
      const a = ordenados[i - 1];
      const b = ordenados[i];
      if (a === undefined || b === undefined) continue;
      expect(a.y + a.alto).toBeLessThanOrEqual(b.y);
    }
    // El de la clase cubre el encabezado; el de cada renglón, la línea base de su texto.
    expect(partes[0]?.marco.alto).toBe(caja.altoEncabezado - 4);
    for (const p of deCaja.slice(1)) {
      if (!('caja' in p.donde)) continue;
      const y = caja.textos[p.donde.textos[0] ?? -1]?.y ?? 0;
      expect(y, p.clave).toBeGreaterThan(p.marco.y + MEDIDAS.letra - 1);
      expect(y, p.clave).toBeLessThan(p.marco.y + p.marco.alto);
    }
  });

  it('el marco de la relación cubre el lazo y sus etiquetas, sin pisar la caja', () => {
    const relacion = partes.at(-1);
    const trazo = diagrama.trazos[0];
    const caja = diagrama.cajas[0];
    if (relacion === undefined || trazo === undefined || caja === undefined)
      throw new Error('sin relación');
    const { x, y, ancho, alto } = relacion.marco;
    // El lazo sale del borde derecho de la caja: el marco empieza justo después (1,5 de aire).
    expect(x).toBeGreaterThanOrEqual(caja.x + caja.ancho);
    expect(x).toBeLessThanOrEqual(caja.x + caja.ancho + 2);
    const numeros = trazo.d.split(' ').map(Number).filter(Number.isFinite);
    // M x y H x V y H x: x en las posiciones 0, 2 y 4; y en 1 y 3.
    for (const [i, n] of numeros.entries()) {
      if (i === 0 || i === 2 || i === 4) {
        expect(n).toBeGreaterThanOrEqual(x - 2);
        expect(n).toBeLessThanOrEqual(x + ancho);
      } else {
        expect(n).toBeGreaterThanOrEqual(y);
        expect(n).toBeLessThanOrEqual(y + alto);
      }
    }
    for (const e of trazo.etiquetas) {
      expect(e.x).toBeGreaterThanOrEqual(x);
      expect(e.x + e.texto.length * MEDIDAS.caracter).toBeLessThanOrEqual(x + ancho);
      expect(e.y - MEDIDAS.letra).toBeGreaterThanOrEqual(y);
      expect(e.y).toBeLessThanOrEqual(y + alto);
    }
  });

  it('entre cajas (vecinas o por carril), el marco de una relación no pisa ninguna caja', () => {
    const tres: Uml = {
      clases: ['A', 'B', 'C'].map((nombre) => ({
        nombre,
        atributos: [{ visibilidad: '-' as const, nombre: 'x', tipo: 'int' }],
        operaciones: [],
      })),
      relaciones: [
        { tipo: 'composicion', desde: 'A', hasta: 'B', rol: 'b', multiplicidadHasta: '1' },
        { tipo: 'dependencia', desde: 'A', hasta: 'C' },
        { tipo: 'generalizacion', desde: 'C', hasta: 'B' },
      ],
    };
    const d = disenarDiagrama(tres);
    const relaciones = partesDeDiagrama(tres, d).filter((p) => p.categoria === 'relacion');
    expect(relaciones).toHaveLength(3);
    for (const { marco, clave } of relaciones) {
      expect(marco.ancho, clave).toBeGreaterThan(0);
      expect(marco.alto, clave).toBeGreaterThan(0);
      for (const c of d.cajas) {
        const separados =
          marco.x >= c.x + c.ancho ||
          marco.x + marco.ancho <= c.x ||
          marco.y >= c.y + c.alto ||
          marco.y + marco.alto <= c.y;
        expect(separados, `${clave} pisa ${c.nombre}`).toBe(true);
      }
    }
  });

  it('Arreglo: dos constructores distintos, operador y destructor', () => {
    const otras = partesDeDiagrama(umlDe(ARREGLO), disenarDiagrama(umlDe(ARREGLO)));
    const tipos = new Map(otras.map((p) => [p.clave, p.tipo]));
    expect(tipos.get('Arreglo | + Arreglo(n : int)')).toBe('constructor');
    expect(tipos.get('Arreglo | + Arreglo(otro : const Arreglo&)')).toBe('constructor');
    expect(tipos.get('Arreglo | + operator=(otro : const Arreglo&) : Arreglo&')).toBe('operador');
    expect(tipos.get('Arreglo | + ~Arreglo()')).toBe('destructor');
    expect(new Set(otras.map((p) => p.clave)).size).toBe(otras.length);
  });

  it('con plantilla, el marco de la clase cubre también el recuadro de la plantilla', () => {
    const generica: Uml = {
      clases: [
        {
          nombre: 'Pila',
          plantilla: 'T',
          atributos: [{ visibilidad: '-', nombre: 'tope', tipo: 'int' }],
          operaciones: [],
        },
      ],
      relaciones: [],
    };
    const d = disenarDiagrama(generica);
    const [clase] = partesDeDiagrama(generica, d);
    const caja = d.cajas[0];
    const t = caja?.textos.find((x) => x.papel === 'plantilla');
    if (clase === undefined || caja === undefined || t === undefined)
      throw new Error('sin plantilla');
    const p = caja.plantilla;
    if (p === undefined) throw new Error('sin recuadro de plantilla');
    expect(clase.texto).toBe('Pila<T>');
    expect(clase.marco.y).toBeLessThanOrEqual(t.y - MEDIDAS.letra);
    expect(clase.marco.y).toBeLessThanOrEqual(p.y);
    expect(clase.marco.y + clase.marco.alto).toBeLessThanOrEqual(caja.y + caja.altoEncabezado);
    expect(t.x).toBeLessThanOrEqual(clase.marco.x + clase.marco.ancho);
    // Las medidas van redondeadas a décimas: se tolera el error de coma flotante.
    expect(p.x + p.ancho).toBeLessThanOrEqual(clase.marco.x + clase.marco.ancho + 0.01);
  });

  it('el recuadro de la plantilla va centrado sobre la esquina superior derecha y cabe en el dibujo', () => {
    const generica: Uml = {
      clases: [{ nombre: 'Conjunto', plantilla: 'T', atributos: [], operaciones: [] }],
      relaciones: [],
    };
    const d = disenarDiagrama(generica);
    const caja = d.cajas[0];
    const p = caja?.plantilla;
    if (caja === undefined || p === undefined) throw new Error('sin recuadro de plantilla');
    expect(p.x + p.ancho / 2).toBeCloseTo(caja.x + caja.ancho, 0);
    expect(p.y + p.alto / 2).toBe(caja.y);
    expect(p.y).toBeGreaterThanOrEqual(0);
    expect(p.x + p.ancho).toBeLessThanOrEqual(d.ancho);
    // Sin plantilla, ni recuadro ni aire de más arriba.
    const simple = disenarDiagrama({
      clases: [{ nombre: 'Nodo', atributos: [], operaciones: [] }],
      relaciones: [],
    });
    expect(simple.cajas[0]?.plantilla).toBeUndefined();
    expect(simple.cajas[0]?.y).toBe(MEDIDAS.margen);
  });

  it('dos partes iguales detienen el build', () => {
    const repetida: Uml = {
      clases: [
        { nombre: 'A', atributos: [], operaciones: [] },
        { nombre: 'B', atributos: [], operaciones: [] },
      ],
      relaciones: [
        { tipo: 'dependencia', desde: 'A', hasta: 'B' },
        { tipo: 'dependencia', desde: 'A', hasta: 'B' },
      ],
    };
    expect(() => partesDeDiagrama(repetida, disenarDiagrama(repetida))).toThrow(/repetida/);
  });
});

describe('prepararEstudioUml con Nodo', () => {
  const p = prepararEstudioUml(ESTUDIO_NODO_UML, 'nodo-uml');

  it('toda parte tiene su tramo; una entrada y una etiqueta por tramo', () => {
    expect(p.partes).toHaveLength(9);
    expect(p.tramoDeParte).toEqual([0, 1, 2, 3, 4, 4, 5, 5, 6]);
    expect(p.entradas).toHaveLength(7);
    expect(p.etiquetas).toHaveLength(7);
    expect(p.etiquetas[2]).toBe('Atributo: - sig : Nodo* (privado sig de tipo puntero a Nodo)');
    expect(p.entradas.map((e) => e.tipo)).toEqual([
      'Clase',
      'Atributo',
      'Atributo',
      'Constructor',
      'Métodos',
      'Métodos',
      'Asociación',
    ]);
  });

  it('«Más teoría» empieza con el puente al .h, con la firma tal cual está en el archivo', () => {
    const getters = p.entradas[4];
    expect(getters?.mas[0]?.titulo).toBe('En Nodo.h');
    expect(getters?.mas[0]?.texto).toEqual([
      { texto: 'Línea 14: ', codigo: false },
      { texto: 'int getDato() const;', codigo: true },
      { texto: ' · línea 16: ', codigo: false },
      { texto: 'Nodo* getSig() const;', codigo: true },
    ]);
    expect(getters?.mas.map((m) => m.titulo)).toEqual([
      'En Nodo.h',
      'Por qué',
      'Cómo funciona',
      'Memoria',
      'Error que evita',
    ]);
    expect(getters?.referencia).toBe('+ getDato() : int · + getSig() : Nodo*');
  });
});

describe('validaciones del Estudio de diagrama (el build se detiene)', () => {
  it('una parte que no está en el diagrama (o cambió)', () => {
    expect(preparar(cambiar(1, { partes: ['Nodo | - dato : long'] }))).toThrow(
      /no está en el diagrama/,
    );
  });

  it('una parte sin explicación', () => {
    expect(preparar(conTramos(tramos.filter((_, i) => i !== 6)))).toThrow(
      /sin explicación: «asociacion Nodo -> Nodo sig»/,
    );
  });

  it('una parte en dos tramos', () => {
    expect(preparar(cambiar(2, { partes: ['Nodo | - dato : int'] }))).toThrow(
      /ya está en otro tramo/,
    );
  });

  it('partes fuera del orden del diagrama, dentro de un tramo y entre tramos', () => {
    expect(
      preparar(cambiar(4, { partes: ['Nodo | + getSig() : Nodo*', 'Nodo | + getDato() : int'] })),
    ).toThrow(/orden del diagrama/);
    expect(preparar(conTramos([tramo(0), tramo(2), tramo(1), ...tramos.slice(3)]))).toThrow(
      /orden del diagrama/,
    );
  });

  it('la clase y cada relación van solas; solo se agrupa lo de la misma categoría', () => {
    expect(
      preparar(
        conTramos([
          { ...tramo(0), partes: ['clase Nodo', 'Nodo | - dato : int'] },
          ...tramos.slice(2),
        ]),
      ),
    ).toThrow(/van solas/);
    expect(
      preparar(
        conTramos([
          ...tramos.slice(0, 2),
          { ...tramo(2), partes: ['Nodo | - sig : Nodo*', 'Nodo | + Nodo(valor : int)'] },
          ...tramos.slice(4),
        ]),
      ),
    ).toThrow(/misma categoría/);
  });

  it('el puente al .h: línea cambiada, inexistente, sin código, fuera de orden o que no declara la parte', () => {
    expect(preparar(cambiar(1, { h: [{ n: 7, texto: '    int datos;' }] }))).toThrow(/cambió/);
    expect(preparar(cambiar(1, { h: [{ n: 99, texto: 'int dato;' }] }))).toThrow(/no existe/);
    expect(preparar(cambiar(1, { h: [{ n: 3, texto: '' }] }))).toThrow(/no tiene código/);
    expect(
      preparar(
        cambiar(1, {
          h: [
            { n: 7, texto: '    int dato;' },
            { n: 6, texto: 'private:' },
          ],
        }),
      ),
    ).toThrow(/en orden/);
    // Los dos set anclados solo a setSig: setDato queda sin su línea.
    expect(
      preparar(cambiar(5, { h: [{ n: 20, texto: '    void setSig(Nodo* siguiente);' }] })),
    ).toThrow(/ninguna de sus líneas de Nodo.h declara «setDato»/);
    expect(preparar(cambiar(1, { h: [] }))).toThrow(/entre 1 y/);
  });

  it('el ancla exige la forma de la parte: un constructor no pasa con `Nodo* sig;`', () => {
    expect(preparar(cambiar(3, { h: [{ n: 8, texto: '    Nodo* sig;' }] }))).toThrow(
      /declara «Nodo»/,
    );
    expect(preparar(cambiar(0, { h: [{ n: 8, texto: '    Nodo* sig;' }] }))).toThrow(
      /declara «Nodo»/,
    );
  });

  it('las partes de un tramo van seguidas en el diagrama', () => {
    expect(
      preparar(
        cambiar(4, {
          partes: ['Nodo | + getDato() : int', 'Nodo | + setDato(valor : int) : void'],
        }),
      ),
    ).toThrow(/van seguidas/);
  });

  it('textos: frase corta vacía o larga, apartado desconocido', () => {
    expect(preparar(cambiar(0, { corta: ' ' }))).toThrow(/frase corta/);
    expect(preparar(cambiar(0, { corta: 'x'.repeat(TOPES_ESTUDIO.corta + 1) }))).toThrow(
      /frase corta/,
    );
    expect(
      preparar(cambiar(0, { mas: { otro: 'x' } as unknown as NonNullable<TramoUml['mas']> })),
    ).toThrow(/apartados desconocidos/);
  });

  it('un ejercicio sin diagrama, un archivo que no es .h o sin tramos', () => {
    expect(
      preparar({ ...ESTUDIO_NODO_UML, ejercicio: 'estructura-de-datos/00-bases/intercambio' }),
    ).toThrow(/no tiene diagrama/);
    expect(preparar({ ...ESTUDIO_NODO_UML, archivo: 'Nodo.cpp' })).toThrow(/\.h/);
    expect(preparar(conTramos([]))).toThrow(/entre 1 y/);
  });
});

describe('lineaNombraParte y tipoDeTramo', () => {
  const parte = (cambio: Partial<ParteDiagrama>): ParteDiagrama => ({
    clave: 'x',
    texto: 'x',
    categoria: 'atributo',
    tipo: 'atributo',
    nombre: 'dato',
    enPalabras: 'x',
    marco: { x: 0, y: 0, ancho: 1, alto: 1 },
    donde: { trazo: 0 },
    ...cambio,
  });

  it('palabra completa, la clase con class o struct, y operadores por su texto', () => {
    expect(lineaNombraParte('    int dato;', parte({}))).toBe(true);
    expect(lineaNombraParte('    int* datos;', parte({}))).toBe(false);
    const clase = parte({ categoria: 'clase', tipo: 'clase', nombre: 'Nodo' });
    expect(lineaNombraParte('class Nodo {', clase)).toBe(true);
    expect(lineaNombraParte('struct Nodo {', clase)).toBe(true);
    expect(lineaNombraParte('    Nodo* sig;', clase)).toBe(false);
    const op = parte({ categoria: 'operacion', tipo: 'operador', nombre: 'operator=' });
    expect(lineaNombraParte('    Arreglo& operator=(const Arreglo& otro);', op)).toBe(true);
    const destructor = parte({ categoria: 'operacion', tipo: 'destructor', nombre: '~Arreglo' });
    expect(lineaNombraParte('    ~Arreglo();', destructor)).toBe(true);
    expect(lineaNombraParte('    Arreglo(int n);', destructor)).toBe(false);
  });

  it('cada tipo de parte con su forma en la línea', () => {
    const constructor = parte({ categoria: 'operacion', tipo: 'constructor', nombre: 'Nodo' });
    expect(lineaNombraParte('    Nodo(int valor);', constructor)).toBe(true);
    expect(lineaNombraParte('    Nodo* sig;', constructor)).toBe(false);
    expect(lineaNombraParte('class Nodo {', constructor)).toBe(false);
    expect(lineaNombraParte('    ~Nodo();', constructor)).toBe(false);
    const metodo = parte({ categoria: 'operacion', tipo: 'metodo', nombre: 'getDato' });
    expect(lineaNombraParte('    int getDato() const;', metodo)).toBe(true);
    expect(lineaNombraParte('    int getDato;', metodo)).toBe(false);
    // Un atributo no es una llamada.
    expect(lineaNombraParte('    void dato();', parte({}))).toBe(false);
    const hija = parte({ categoria: 'relacion', tipo: 'generalizacion', nombre: 'Figura' });
    expect(lineaNombraParte('class Circulo : public Figura {', hija)).toBe(true);
    expect(lineaNombraParte('class Circulo : Figura {', hija)).toBe(true);
    expect(lineaNombraParte('    Figura* otra;', hija)).toBe(false);
    const rol = parte({ categoria: 'relacion', tipo: 'composicion', nombre: 'motor' });
    expect(lineaNombraParte('    Motor motor;', rol)).toBe(true);
    expect(lineaNombraParte('    Motor motor();', rol)).toBe(false);
  });

  it('singular, plural y «Operaciones» si se mezclan tipos de operación', () => {
    const metodo = parte({ categoria: 'operacion', tipo: 'metodo' });
    expect(tipoDeTramo([metodo])).toBe('Método');
    expect(tipoDeTramo([metodo, metodo])).toBe('Métodos');
    expect(tipoDeTramo([metodo, parte({ categoria: 'operacion', tipo: 'destructor' })])).toBe(
      'Operaciones',
    );
    expect(tipoDeTramo([parte({ tipo: 'generalizacion', categoria: 'relacion' })])).toBe(
      'Herencia',
    );
  });
});
