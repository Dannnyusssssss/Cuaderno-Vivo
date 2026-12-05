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
import {
  esquemaMetaEjercicio,
  multiplicidadOrdenada,
  type Uml,
} from '../src/lib/meta-ejercicio.ts';

const RUTA = 'estructura-de-datos/00-bases/nodo-cadena';

/** Diagrama de un ejercicio que lo tiene (lanza si no: el test está mal escrito). */
function umlDe(ruta: string, raiz?: string): Uml {
  const { uml } = leerMeta(ruta, raiz);
  if (uml === undefined) throw new Error(`${ruta} no tiene diagrama.`);
  return uml;
}

/** Tres cajas en fila: Reporte y Nodo no son vecinas (sus relaciones van por carriles). */
const TRES_CLASES: Uml = {
  clases: [
    { nombre: 'Reporte', atributos: [], operaciones: [] },
    { nombre: 'Lista', atributos: [], operaciones: [] },
    { nombre: 'Nodo', atributos: [], operaciones: [] },
  ],
  relaciones: [
    {
      tipo: 'composicion',
      desde: 'Lista',
      hasta: 'Nodo',
      rol: 'cab',
      multiplicidadDesde: '1',
      multiplicidadHasta: '0..*',
    },
    { tipo: 'dependencia', desde: 'Reporte', hasta: 'Nodo' },
    {
      tipo: 'asociacion',
      desde: 'Reporte',
      hasta: 'Nodo',
      rol: 'ultimo',
      multiplicidadDesde: '0..*',
      multiplicidadHasta: '0..1',
    },
    { tipo: 'asociacion', desde: 'Nodo', hasta: 'Nodo', rol: 'sig', multiplicidadHasta: '0..1' },
  ],
};

/** Órdenes y números del atributo d: «M 1 2 V 3» → ['M', 1, 2, 'V', 3]. */
const partes = (d: string) => d.split(' ').map((p) => (/^[A-Z]$/.test(p) ? p : Number(p)));

describe('disenarDiagrama', () => {
  const diagrama = disenarDiagrama(umlDe(RUTA));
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
      'Clase Nodo. Atributos: privado dato de tipo int; privado sig de tipo puntero a Nodo. Operaciones: público constructor Nodo con valor de tipo int; público getDato sin parámetros, const, no cambia el objeto, devuelve int; público getSig sin parámetros, const, no cambia el objeto, devuelve puntero a Nodo; público setDato con valor de tipo int, devuelve void; público setSig con siguiente de tipo puntero a Nodo, devuelve void. Nodo se asocia con sí misma por «sig» (multiplicidad 0..1).',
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

  it('entre cajas no vecinas, cada relación sube a su carril sin cruzar la caja del medio', () => {
    const d = disenarDiagrama(TRES_CLASES);
    const [reporte, lista, nodo] = d.cajas;
    if (!reporte || !lista || !nodo) throw new Error('faltan cajas');
    // Dos carriles encima de las cajas.
    expect(reporte.y).toBe(MEDIDAS.margen + 2 * MEDIDAS.carril);
    const [, dependencia, asociacion] = d.trazos;
    const yCarril = (n: number) => reporte.y - (n + 1) * MEDIDAS.carril;
    const pd = partes(dependencia?.d ?? '');
    const pa = partes(asociacion?.d ?? '');
    expect([pd[0], pd[2], pd[3], pd[4], pd[5], pd[7], pd[8]]).toEqual([
      'M',
      reporte.y,
      'V',
      yCarril(0),
      'H',
      'V',
      nodo.y,
    ]);
    expect(pa[4]).toBe(yCarril(1));
    // Sale y llega por el borde superior, en puntos distintos de cada caja.
    for (const p of [pd, pa]) {
      expect(p[1]).toBeGreaterThan(reporte.x);
      expect(p[1]).toBeLessThan(reporte.x + reporte.ancho);
      expect(p[6]).toBeGreaterThan(nodo.x);
      expect(p[6]).toBeLessThan(nodo.x + nodo.ancho);
    }
    expect(pd[1]).not.toBe(pa[1]);
    expect(pd[6]).not.toBe(pa[6]);
    // Las vecinas siguen en recta; el lazo, a la derecha de Nodo.
    expect(d.trazos[0]?.d).toMatch(/^M [\d.]+ [\d.]+ H [\d.]+$/);
    expect(d.trazos[3]?.d.startsWith(`M ${String(nodo.x + nodo.ancho)} `)).toBe(true);
    // Nada queda fuera del dibujo.
    expect(yCarril(1)).toBeGreaterThan(0);
  });

  it('dos relaciones entre las mismas cajas vecinas van paralelas', () => {
    const uml: Uml = {
      clases: [
        {
          nombre: 'A',
          atributos: [{ visibilidad: '-', nombre: 'b', tipo: 'B*' }],
          operaciones: [],
        },
        {
          nombre: 'B',
          atributos: [{ visibilidad: '-', nombre: 'a', tipo: 'A*' }],
          operaciones: [],
        },
      ],
      relaciones: [
        { tipo: 'asociacion', desde: 'A', hasta: 'B', rol: 'b', multiplicidadHasta: '0..1' },
        { tipo: 'asociacion', desde: 'B', hasta: 'A', rol: 'a', multiplicidadHasta: '0..1' },
      ],
    };
    const [primera, segunda] = disenarDiagrama(uml).trazos.map((t) => partes(t.d));
    expect(Number(segunda?.[2]) - Number(primera?.[2])).toBe(MEDIDAS.paralela);
  });

  it('si no caben a la distancia normal, las paralelas se reparten sin repetir altura', () => {
    const vacia = (nombre: string) => ({ nombre, atributos: [], operaciones: [] });
    const uml: Uml = {
      clases: [vacia('A'), vacia('B')],
      relaciones: [
        { tipo: 'dependencia', desde: 'A', hasta: 'B' },
        { tipo: 'dependencia', desde: 'B', hasta: 'A' },
        { tipo: 'generalizacion', desde: 'A', hasta: 'B' },
      ],
    };
    const d = disenarDiagrama(uml);
    const ys = d.trazos.map((t) => Number(partes(t.d)[2]));
    expect(new Set(ys).size).toBe(3);
    const [caja] = d.cajas;
    for (const y of ys) expect(y).toBeLessThan((caja?.y ?? 0) + (caja?.alto ?? 0));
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
          tipo: 'asociacion',
          desde: 'Nodo',
          hasta: 'ListaSimple',
          rol: 'lista',
          multiplicidadDesde: '0..*',
          multiplicidadHasta: '1',
        },
      ],
    };
    sinEtiquetasTapadas(disenarDiagrama(uml));
    sinEtiquetasTapadas(disenarDiagrama(TRES_CLASES));
  });

  function sinEtiquetasTapadas(d: ReturnType<typeof disenarDiagrama>) {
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
  }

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
      'público area sin parámetros, const, no cambia el objeto, abstracta, devuelve double',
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
    structuredClone({ ...leerMeta(RUTA), uml: umlDe(RUTA) }) as Record<string, unknown> &
      ReturnType<typeof leerMeta> & { uml: Uml };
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

  it('un ejercicio normal sigue pidiendo 2 archivos y un núcleo (solo el ejemplo se libra)', () => {
    expect(campos({ ...valido(), archivos: ['main.cpp'] })).toEqual(['archivos']);
    expect(campos({ ...valido(), nucleo: [] })).toEqual(['nucleo']);
  });

  it('un ejemplo es solo main.cpp, sin núcleo ni diagrama y con un caso', () => {
    const ejemplo = {
      titulo: 'Ejemplo',
      nivel: 'basico',
      ejemplo: true,
      enunciado: 'Un ejemplo de la teoría.',
      archivos: ['main.cpp'],
      nucleo: [],
      casos: [{ id: '1', descripcion: 'Sin entrada.' }],
    };
    expect(campos(ejemplo)).toEqual([]);
    expect(campos({ ...ejemplo, archivos: ['Nodo.h', 'main.cpp'] })).toEqual(['archivos']);
    expect(campos({ ...ejemplo, nucleo: ['Nodo'] })).toEqual(['nucleo']);
    expect(
      campos({ ...ejemplo, casos: [...ejemplo.casos, { id: '2', descripcion: 'Otro.' }] }),
    ).toEqual(['casos']);
    expect(campos({ ...ejemplo, uml: umlDe(RUTA) })).toEqual(['uml']);
    expect(campos({ ...ejemplo, ejemplo: false })).toEqual(['ejemplo']);
  });

  it('rechaza un núcleo o una relación que no están en el diagrama', () => {
    expect(campos({ ...valido(), nucleo: ['Nodo::borrar'] })).toEqual(['nucleo.0']);
    const m = valido();
    m.uml.relaciones = [
      { tipo: 'asociacion', desde: 'Nodo', hasta: 'Lista', rol: 'x', multiplicidadHasta: '1' },
    ];
    expect(campos(m)).toEqual(['uml.relaciones.0.hasta']);
  });

  it('reglas de las relaciones: rol, multiplicidad, composición y reflexiva', () => {
    const conRelacion = (relacion: Record<string, unknown>) => {
      const m = valido() as unknown as { uml: { relaciones: unknown[] } };
      m.uml.relaciones = [relacion];
      return campos(m);
    };
    const asociacion = { tipo: 'asociacion', desde: 'Nodo', hasta: 'Nodo' };
    expect(conRelacion({ ...asociacion, rol: 'sig', multiplicidadHasta: '0..1' })).toEqual([]);
    // Estructural sin rol ni multiplicidad de destino.
    expect(conRelacion(asociacion)).toEqual([
      'uml.relaciones.0.rol',
      'uml.relaciones.0.multiplicidadHasta',
    ]);
    // El mínimo no pasa del máximo; formato válido.
    expect(conRelacion({ ...asociacion, rol: 'sig', multiplicidadHasta: '5..2' })).toEqual([
      'uml.relaciones.0.multiplicidadHasta',
    ]);
    expect(conRelacion({ ...asociacion, rol: 'sig', multiplicidadHasta: '1..' })).toEqual([
      'uml.relaciones.0.multiplicidadHasta',
    ]);
    // Dependencia y herencia sin rol ni multiplicidad; solo la asociación es reflexiva.
    expect(conRelacion({ tipo: 'dependencia', desde: 'Nodo', hasta: 'Nodo', rol: 'sig' })).toEqual([
      'uml.relaciones.0.rol',
      'uml.relaciones.0.hasta',
    ]);
    expect(
      conRelacion({
        tipo: 'generalizacion',
        desde: 'Nodo',
        hasta: 'Nodo',
        multiplicidadDesde: '1',
      }),
    ).toEqual(['uml.relaciones.0.multiplicidadDesde', 'uml.relaciones.0.hasta']);
    // En una composición, el todo es 1 o 0..1.
    const composicion = {
      tipo: 'composicion',
      desde: 'Nodo',
      hasta: 'Nodo',
      rol: 'sig',
      multiplicidadHasta: '0..*',
    };
    expect(conRelacion({ ...composicion, multiplicidadDesde: '1..*' })).toEqual([
      'uml.relaciones.0.multiplicidadDesde',
      'uml.relaciones.0.hasta',
    ]);
  });

  it('multiplicidadOrdenada', () => {
    expect(['1', '*', '0..1', '0..*', '2..2', '0..10'].every(multiplicidadOrdenada)).toBe(true);
    expect(['5..2', '10..9'].some(multiplicidadOrdenada)).toBe(false);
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
