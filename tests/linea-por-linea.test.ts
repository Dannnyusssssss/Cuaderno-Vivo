// «Línea por línea»: el registro de explicaciones contra los archivos reales de
// cpp/, las comprobaciones que detienen el build y el HTML del componente (solo
// build, sin JS, con las dos notaciones).

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import LineaPorLinea from '../src/components/LineaPorLinea.astro';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import { EXPLICACIONES, esIdExplicacion } from '../src/explicaciones/index.ts';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import {
  esLineaDeCodigo,
  normalizarLinea,
  prepararLineaPorLinea,
  segmentosDe,
  type DefinicionLineaPorLinea,
} from '../src/lib/linea-por-linea.ts';
import { etiquetas } from '../scripts/lib/dist.ts';

describe('registro de explicaciones', () => {
  it.each(Object.keys(EXPLICACIONES))('«%s» cuadra con sus archivos reales', (id) => {
    if (!esIdExplicacion(id)) throw new Error('id');
    const def = EXPLICACIONES[id];
    const { archivos } = prepararLineaPorLinea(def, id);
    for (const a of archivos) {
      const lineas = leerArchivo(def.ejercicio, a.archivo).replace(/\n$/, '').split('\n');
      expect(a.filas).toHaveLength(lineas.length);
      // Toda línea de código tiene su explicación; las demás, ninguna.
      for (const f of a.filas) {
        expect(f.explicacion !== undefined, `${a.archivo}:${String(f.numero)}`).toBe(
          esLineaDeCodigo(lineas[f.numero - 1] ?? ''),
        );
      }
    }
  });

  it('explica exactamente las líneas de código de cada archivo (cuentas hechas a mano)', () => {
    const cuentas = (id: 'nodo' | 'arreglo') =>
      prepararLineaPorLinea(EXPLICACIONES[id], id).archivos.map(
        (a) => a.filas.filter((f) => f.explicacion !== undefined).length,
      );
    expect(cuentas('nodo')).toEqual([14, 18]);
    expect(cuentas('arreglo')).toEqual([19, 59]);
  });

  it('cubre Nodo.h, Nodo.cpp, Arreglo.h y Arreglo.cpp', () => {
    expect(EXPLICACIONES.nodo.archivos.map((a) => a.archivo)).toEqual(['Nodo.h', 'Nodo.cpp']);
    expect(EXPLICACIONES.arreglo.archivos.map((a) => a.archivo)).toEqual([
      'Arreglo.h',
      'Arreglo.cpp',
    ]);
  });

  it('el registro solo conoce sus ids', () => {
    expect(esIdExplicacion('nodo')).toBe(true);
    for (const malo of ['toString', '__proto__', 'constructor', '', 'otra', 1, null]) {
      expect(esIdExplicacion(malo)).toBe(false);
    }
  });

  it('LineaPorLinea está en el registro cerrado de MDX', () => {
    expect(COMPONENTES_MDX).toContain('LineaPorLinea');
  });
});

describe('comprobaciones que detienen el build', () => {
  const base = EXPLICACIONES.nodo;
  const conLineas = (lineas: DefinicionLineaPorLinea['archivos'][number]['lineas']) =>
    prepararLineaPorLinea({ ...base, archivos: [{ archivo: 'Nodo.h', lineas }] }, 'prueba');
  const nodoH = base.archivos[0];
  if (nodoH === undefined) throw new Error('falta Nodo.h');

  it('una línea cuyo texto cambió', () => {
    const cambiadas = nodoH.lineas.map((l) => (l.linea === 7 ? { ...l, texto: 'int valor;' } : l));
    expect(() => conLineas(cambiadas)).toThrow(/la línea 7 cambió/);
  });

  it('realinear el comentario de una línea no detiene el build; cambiar la sangría sí', () => {
    expect(normalizarLinea('    *(v + i) = 0;      // v[i] = 0;')).toBe(
      '    *(v + i) = 0; // v[i] = 0;',
    );
    const sinSangria = nodoH.lineas.map((l) =>
      l.linea === 7 ? { ...l, texto: l.texto.trimStart() } : l,
    );
    expect(() => conLineas(sinSangria)).toThrow(/la línea 7 cambió/);
  });

  it('números de línea que no son enteros positivos', () => {
    for (const malo of [0, -1, 1.5, Number.NaN]) {
      expect(() => conLineas([...nodoH.lineas, { linea: malo, texto: 'x', explica: 'x' }])).toThrow(
        /no existe/,
      );
    }
  });

  it('una línea de código sin explicación', () => {
    expect(() => conLineas(nodoH.lineas.filter((l) => l.linea !== 8))).toThrow(
      /la línea 8 .*no tiene explicación/,
    );
  });

  it('una línea explicada dos veces, una que no existe, un comentario y una explicación vacía', () => {
    const l7 = nodoH.lineas.find((l) => l.linea === 7);
    if (l7 === undefined) throw new Error('falta la 7');
    expect(() => conLineas([...nodoH.lineas, l7])).toThrow(/se explica dos veces/);
    expect(() => conLineas([...nodoH.lineas, { linea: 99, texto: 'x', explica: 'x' }])).toThrow(
      /no existe/,
    );
    const comentario = {
      linea: 4,
      texto: '// Un nodo guarda un dato y un puntero al siguiente nodo de la cadena.',
      explica: 'x',
    };
    expect(() => conLineas([...nodoH.lineas, comentario])).toThrow(/no tiene código/);
    expect(() =>
      conLineas(nodoH.lineas.map((l) => (l.linea === 7 ? { ...l, explica: ' ' } : l))),
    ).toThrow(/vacía o es demasiado larga/);
    expect(() =>
      conLineas(nodoH.lineas.map((l) => (l.linea === 7 ? { ...l, explica: 'x'.repeat(401) } : l))),
    ).toThrow(/vacía o es demasiado larga/);
  });

  it('comillas invertidas: pares → código; sin cerrar → error', () => {
    expect(segmentosDe('usa `p->sig` aquí', 'x')).toEqual([
      { texto: 'usa ', codigo: false },
      { texto: 'p->sig', codigo: true },
      { texto: ' aquí', codigo: false },
    ]);
    expect(() => segmentosDe('sin `cerrar', 'x')).toThrow(/sin cerrar/);
    expect(() => segmentosDe('vacío `` aquí', 'x')).toThrow(/código vacío/);
  });

  it('un archivo fuera del ejercicio o un ejercicio inexistente', () => {
    expect(() =>
      prepararLineaPorLinea(
        { ...base, archivos: [{ archivo: '../main.cpp', lineas: [] }] },
        'prueba',
      ),
    ).toThrow(/no está en la lista de archivos de meta\.json/);
    expect(() =>
      prepararLineaPorLinea({ ...base, ejercicio: '../../package.json' }, 'prueba'),
    ).toThrow(/Ruta de ejercicio inválida/);
    expect(() =>
      prepararLineaPorLinea(
        { ...base, archivos: [...base.archivos, ...base.archivos, ...base.archivos] },
        'prueba',
      ),
    ).toThrow(/archivos/);
    expect(() => prepararLineaPorLinea({ ...base, archivos: [] }, 'prueba')).toThrow(/archivos/);
  });
});

describe('LineaPorLinea (build)', () => {
  let contenedor: AstroContainer;
  beforeAll(async () => {
    contenedor = await AstroContainer.create();
  });

  it('una fila por línea, con número, código y explicación; sin estilos en línea ni JS', async () => {
    const html = await contenedor.renderToString(LineaPorLinea, {
      props: { explicacion: 'nodo' },
    });
    const todas = etiquetas(html);
    expect(todas.some((e) => e.atributos.has('style'))).toBe(false);
    expect(html).not.toContain('<script');
    expect(html).toContain('La clase Nodo, línea por línea');
    const filas = todas.filter((e) => e.nombre === 'li');
    const total = ['Nodo.h', 'Nodo.cpp'].reduce(
      (n, a) =>
        n + leerArchivo(EXPLICACIONES.nodo.ejercicio, a).replace(/\n$/, '').split('\n').length,
      0,
    );
    expect(filas).toHaveLength(total);
    // Las comillas invertidas salen como <code>, nunca como HTML del texto.
    expect(html).toMatch(/<code[^>]*>NODO_H<\/code>/);
  });

  it('solo las líneas con *(a + i) traen su vista con corchetes; las demás, una sola', async () => {
    const html = await contenedor.renderToString(LineaPorLinea, {
      props: { explicacion: 'arreglo' },
    });
    const vistas = etiquetas(html)
      .filter((e) => e.nombre === 'code')
      .map((e) => e.atributos.get('data-vista'))
      .filter((v) => v !== undefined);
    const cpp = leerArchivo(EXPLICACIONES.arreglo.ejercicio, 'Arreglo.cpp').split('\n');
    const conPunteros = cpp.filter((l) => /\*\(\w+(\.\w+)? \+ /.test(l)).length;
    expect(vistas.filter((v) => v === 'punteros')).toHaveLength(conPunteros);
    expect(vistas.filter((v) => v === 'corchetes')).toHaveLength(conPunteros);
    expect(html).toMatch(/datos\[i\]/);
  });

  it('dos veces en la misma página: sin ids, con su nombre y la lista con su rol', async () => {
    const html = await contenedor.renderToString(LineaPorLinea, {
      props: { explicacion: 'nodo' },
    });
    const todas = etiquetas(html);
    expect(todas.some((e) => e.atributos.has('id'))).toBe(false);
    expect(todas.find((e) => e.nombre === 'section')?.atributos.get('aria-label')).toBe(
      'La clase Nodo, línea por línea',
    );
    expect(
      todas.filter((e) => e.nombre === 'ol').every((e) => e.atributos.get('role') === 'list'),
    ).toBe(true);
    expect(html).toContain('Línea ');
    // Las líneas en blanco no se anuncian.
    expect(todas.filter((e) => e.atributos.get('aria-hidden') === 'true').length).toBeGreaterThan(
      0,
    );
  });

  it('un id desconocido o una prop de más detienen el build', async () => {
    await expect(
      contenedor.renderToString(LineaPorLinea, { props: { explicacion: 'toString' } }),
    ).rejects.toThrow(/explicación desconocida/);
    await expect(
      contenedor.renderToString(LineaPorLinea, { props: { explicacion: 'nodo', extra: 1 } }),
    ).rejects.toThrow();
  });
});
