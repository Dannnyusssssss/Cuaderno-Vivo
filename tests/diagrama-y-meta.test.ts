// Geometría del diagrama de clases, esquema de meta.json y acceso a cpp/.

import { describe, expect, it } from 'vitest';
import {
  disenarDiagrama,
  MEDIDAS,
  textoOperacion,
  tipoEnPalabras,
} from '../src/lib/diagrama-clases.ts';
import {
  carpetaEjercicio,
  leerArchivo,
  leerMeta,
  listarEjercicios,
} from '../src/lib/ejercicios-cpp.ts';
import { esquemaMetaEjercicio, type Uml } from '../src/lib/meta-ejercicio.ts';

const RUTA = 'estructura-de-datos/00-bases/nodo-cadena';

describe('disenarDiagrama', () => {
  const diagrama = disenarDiagrama(leerMeta(RUTA).uml);
  const [caja] = diagrama.cajas;

  it('una caja de tres compartimentos con el texto de UML', () => {
    expect(caja?.nombre).toBe('Nodo');
    expect(caja?.textos.map((t) => t.texto)).toEqual([
      'Nodo',
      '- dato : int',
      '- sig : Nodo*',
      '+ Nodo(valor : int)',
      '+ getDato() : int',
      '+ getSig() : Nodo*',
      '+ setDato(valor : int) : void',
      '+ setSig(siguiente : Nodo*) : void',
    ]);
    expect(caja?.separadores).toHaveLength(2);
  });

  it('cada texto cabe en su caja y cada caja en el dibujo', () => {
    for (const c of diagrama.cajas) {
      for (const t of c.textos.filter((x) => x.papel === 'miembro')) {
        expect(t.x + t.texto.length * MEDIDAS.caracter).toBeLessThanOrEqual(c.x + c.ancho);
        expect(t.y).toBeLessThanOrEqual(c.y + c.alto);
      }
      expect(c.x + c.ancho).toBeLessThanOrEqual(diagrama.ancho);
      expect(c.y + c.alto).toBeLessThanOrEqual(diagrama.alto);
    }
  });

  it('la asociación reflexiva por «sig» es un lazo a la derecha con su rol y multiplicidad', () => {
    const [lazo] = diagrama.trazos;
    const derecha = (caja?.x ?? 0) + (caja?.ancho ?? 0);
    expect(lazo?.d).toMatch(
      new RegExp(
        `^M ${String(derecha)} [\\d.]+ H ${String(derecha + MEDIDAS.lazo)} V [\\d.]+ H ${String(derecha)}$`,
      ),
    );
    expect(lazo?.marcadorFin).toBe('flecha-abierta');
    expect(lazo?.etiquetas.map((e) => e.texto)).toEqual(['sig', '0..1']);
    // Las etiquetas también caben en el dibujo.
    for (const e of lazo?.etiquetas ?? []) {
      expect(e.x + e.texto.length * MEDIDAS.caracter).toBeLessThanOrEqual(diagrama.ancho);
    }
  });

  it('una descripción textual completa para lectores de pantalla', () => {
    expect(diagrama.descripcion).toBe(
      'Clase Nodo. Atributos: privado dato de tipo int; privado sig de tipo puntero a Nodo. Operaciones: público constructor Nodo con valor de tipo int; público getDato sin parámetros, consulta (const), devuelve int; público getSig sin parámetros, consulta (const), devuelve puntero a Nodo; público setDato con valor de tipo int, devuelve void; público setSig con siguiente de tipo puntero a Nodo, devuelve void. Nodo se asocia con sí misma por «sig» (multiplicidad 0..1).',
    );
  });

  it('relaciones entre dos clases con sus marcas y una plantilla', () => {
    const uml: Uml = {
      clases: [
        { nombre: 'Lista', plantilla: 'T', atributos: [], operaciones: [] },
        { nombre: 'Nodo', atributos: [], operaciones: [] },
      ],
      relaciones: [
        {
          tipo: 'composicion',
          desde: 'Lista',
          hasta: 'Nodo',
          multiplicidadDesde: '1',
          multiplicidadHasta: '0..*',
        },
        { tipo: 'agregacion', desde: 'Lista', hasta: 'Nodo' },
        { tipo: 'dependencia', desde: 'Nodo', hasta: 'Lista' },
        { tipo: 'generalizacion', desde: 'Nodo', hasta: 'Lista' },
      ],
    };
    const d = disenarDiagrama(uml);
    expect(d.trazos.map((t) => [t.tipo, t.marcadorInicio, t.marcadorFin, t.discontinuo])).toEqual([
      ['composicion', 'rombo-lleno', undefined, false],
      ['agregacion', 'rombo-vacio', undefined, false],
      ['dependencia', undefined, 'flecha-abierta', true],
      ['generalizacion', undefined, 'triangulo', false],
    ]);
    expect(d.trazos[0]?.etiquetas.map((e) => e.texto).sort()).toEqual(['0..*', '1']);
    expect(d.cajas[0]?.textos.find((t) => t.papel === 'plantilla')?.texto).toBe('T');
    // Un compartimento vacío conserva alto.
    expect(d.cajas[1]?.alto).toBeGreaterThan(d.cajas[1]?.altoEncabezado ?? 0);
  });

  it('ninguna etiqueta de relación queda dentro de una caja (las cajas las taparían)', () => {
    const uml: Uml = {
      clases: [
        { nombre: 'ListaSimple', atributos: [], operaciones: [] },
        { nombre: 'Nodo', atributos: [], operaciones: [] },
      ],
      relaciones: [
        {
          tipo: 'composicion',
          desde: 'ListaSimple',
          hasta: 'Nodo',
          rol: 'cabeza',
          multiplicidadDesde: '1',
          multiplicidadHasta: '0..*',
        },
        {
          tipo: 'dependencia',
          desde: 'Nodo',
          hasta: 'ListaSimple',
          rol: 'lista',
          multiplicidadDesde: '0..*',
          multiplicidadHasta: '1',
        },
      ],
    };
    const d = disenarDiagrama(uml);
    for (const trazo of d.trazos) {
      for (const e of trazo.etiquetas) {
        const ancho = e.texto.length * MEDIDAS.caracter;
        const izquierda = e.ancla === 'fin' ? e.x - ancho : e.x;
        for (const c of d.cajas) {
          const seCruzan =
            izquierda < c.x + c.ancho &&
            izquierda + ancho > c.x &&
            e.y > c.y &&
            e.y - MEDIDAS.letra < c.y + c.alto;
          expect(seCruzan, `${e.texto} sobre ${c.nombre}`).toBe(false);
        }
      }
    }
  });

  it('los miembros static van marcados (subrayado) y las operaciones abstractas con {abstracta}', () => {
    const d = disenarDiagrama({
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
          ],
        },
      ],
      relaciones: [],
    });
    const miembros = d.cajas[0]?.textos.filter((t) => t.papel === 'miembro');
    expect(miembros?.map((t) => [t.texto, t.estatico === true])).toEqual([
      ['- total : int', true],
      ['+ area() : double {abstracta}', false],
    ]);
    expect(d.descripcion).toContain('privado total de tipo int, static');
    expect(d.descripcion).toContain(
      'público area sin parámetros, consulta (const), abstracta, devuelve double',
    );
  });

  it('tipoEnPalabras', () => {
    expect(tipoEnPalabras('Nodo*')).toBe('puntero a Nodo');
    expect(tipoEnPalabras('const Pila<T>&')).toBe('referencia a const Pila<T>');
    expect(tipoEnPalabras('int**')).toBe('puntero a puntero a int');
    expect(tipoEnPalabras('int[MAX]')).toBe('arreglo de tamaño MAX de int');
    expect(tipoEnPalabras('char[]')).toBe('arreglo de char');
  });

  it('textoOperacion', () => {
    expect(textoOperacion({ visibilidad: '-', nombre: '~Pila', parametros: [] })).toBe('- ~Pila()');
  });
});

describe('meta.json', () => {
  const valido = () =>
    structuredClone(leerMeta(RUTA)) as Record<string, unknown> & ReturnType<typeof leerMeta>;
  const campos = (datos: unknown) => {
    const r = esquemaMetaEjercicio.safeParse(datos);
    return r.success ? [] : r.error.issues.map((i) => i.path.map(String).join('.'));
  };

  it('el de cada ejercicio pasa el esquema', () => {
    for (const ruta of listarEjercicios()) expect(() => leerMeta(ruta), ruta).not.toThrow();
  });

  it('rechaza sin main.cpp, con rutas en los archivos o repetidos', () => {
    expect(campos({ ...valido(), archivos: ['Nodo.h', 'Nodo.cpp'] })).toEqual(['archivos']);
    expect(campos({ ...valido(), archivos: ['../x.cpp', 'main.cpp'] })).toEqual(['archivos.0']);
    expect(campos({ ...valido(), archivos: ['main.cpp', 'main.cpp'] })).toEqual(['archivos']);
  });

  it('rechaza menos de 2 casos o ninguno de borde', () => {
    const m = valido();
    expect(campos({ ...m, casos: m.casos.slice(0, 1) })).toContain('casos');
    expect(
      campos({ ...m, casos: m.casos.map((c) => ({ id: c.id, descripcion: c.descripcion })) }),
    ).toEqual(['casos']);
  });

  it('rechaza un núcleo o una relación que no están en el diagrama', () => {
    expect(campos({ ...valido(), nucleo: ['Nodo::borrar'] })).toEqual(['nucleo.0']);
    const m = valido();
    m.uml.relaciones = [{ tipo: 'asociacion', desde: 'Nodo', hasta: 'Lista' }];
    expect(campos(m)).toEqual(['uml.relaciones.0.hasta']);
  });

  it('rechaza campos desconocidos y tipos de C++ con caracteres raros', () => {
    expect(campos({ ...valido(), extra: 1 })).toEqual(['']);
    const m = valido();
    const [dato] = m.uml.clases[0]?.atributos ?? [];
    if (dato) dato.tipo = 'int; system("x")';
    expect(campos(m)).toEqual(['uml.clases.0.atributos.0.tipo']);
  });
});

describe('acceso a cpp/', () => {
  it('rechaza rutas que no siguen el patrón o salen de cpp/', () => {
    for (const ruta of [
      '../src/x/y',
      'a/b',
      'a/b/c/d',
      'A/b/c',
      'a/b/../c',
      'a\\b\\c',
      '/a/b/c',
      '',
    ]) {
      expect(() => carpetaEjercicio(ruta), ruta).toThrow(/Ruta de ejercicio inválida/);
    }
  });

  it('solo lee archivos listados en meta.json', () => {
    expect(leerArchivo(RUTA, 'Nodo.h')).toContain('class Nodo');
    expect(() => leerArchivo(RUTA, 'meta.json')).toThrow(/no está en la lista/);
    expect(() => leerArchivo(RUTA, '../../../../package.json')).toThrow(/no está en la lista/);
  });

  it('un ejercicio que no existe da un error claro', () => {
    expect(() => leerMeta('estructura-de-datos/00-bases/no-existe')).toThrow(/falta meta.json/);
  });
});
