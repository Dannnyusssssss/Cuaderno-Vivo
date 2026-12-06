// Precarga de la isla de modos (Hito 4 P3): lectura de las importaciones
// estáticas de un chunk minificado, cierre del grafo, módulos de una página e
// inserción tras la meta de la CSP. Las entradas raras detienen el build.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cierreEstatico,
  importsEstaticos,
  insertarPrecargas,
  MARCA_MODOS,
  modulosDePagina,
} from '../src/integraciones/precarga-modos.ts';

describe('importsEstaticos', () => {
  it('las formas minificadas de import estático, en orden y sin repetir', () => {
    const codigo =
      'import{n as e}from"./validation.B1.js";import"./efecto.C2.js";' +
      'import*as m from\'./todo.D3.js\';import{a}from"./validation.B1.js";var x=1;';
    expect(importsEstaticos(codigo)).toEqual(['validation.B1.js', 'efecto.C2.js', 'todo.D3.js']);
  });

  it('también las reexportaciones de Rollup (export … from)', () => {
    expect(
      importsEstaticos(
        'export{a as b}from"./uno.F1.js";export*from"./dos.F2.js";export const c=1;',
      ),
    ).toEqual(['uno.F1.js', 'dos.F2.js']);
  });

  it('no cuenta las importaciones dinámicas ni las palabras sueltas', () => {
    expect(importsEstaticos('const m=import("./perezoso.E4.js");var important=1;')).toEqual([]);
    // «important» o «exported» no son import/export, aunque detrás haya un from.
    expect(importsEstaticos('var important=a,b=x from"./no.js"')).toEqual([]);
    expect(importsEstaticos('let exported={},c=y from"./no.js"')).toEqual([]);
    expect(importsEstaticos('x.then(()=>import(`./plantilla.js`))')).toEqual([]);
  });

  it('un nombre fuera de la lista blanca detiene el build', () => {
    expect(() => importsEstaticos('import{a}from"./../fuera.js";')).toThrow(/import inesperado/);
    expect(() => importsEstaticos('import{a}from"./x.js?v=1";')).toThrow(/import inesperado/);
    expect(() => importsEstaticos('import"./<script>.js";')).toThrow(/import inesperado/);
  });
});

describe('cierreEstatico', () => {
  const chunks: Record<string, string> = {
    'entrada.A.js': 'import{a}from"./storage.S.js";import{b}from"./validation.V.js";',
    'storage.S.js': 'import{b}from"./validation.V.js";export const a=1;',
    'validation.V.js': 'export const b=2;const c=import("./lejos.L.js");',
  };
  const leer = (n: string): string => {
    const codigo = chunks[n];
    if (codigo === undefined) throw new Error(`no existe ${n}`);
    return codigo;
  };

  it('la entrada y todo lo que importa, una vez cada uno, sin las dinámicas', () => {
    expect(cierreEstatico('entrada.A.js', leer)).toEqual([
      'entrada.A.js',
      'storage.S.js',
      'validation.V.js',
    ]);
  });

  it('un chunk que se importa a sí mismo no entra en bucle', () => {
    expect(cierreEstatico('entrada.A.js', () => 'import"./entrada.A.js";')).toEqual([
      'entrada.A.js',
    ]);
  });

  it('un ciclo no se repite y un chunk que falta detiene el build', () => {
    const ciclo: Record<string, string> = {
      'a.js': 'import"./b.js";',
      'b.js': 'import"./a.js";',
    };
    expect(cierreEstatico('a.js', (n) => ciclo[n] ?? '')).toEqual(['a.js', 'b.js']);
    expect(() =>
      cierreEstatico('entrada.A.js', (n) => {
        if (n === 'entrada.A.js') return 'import"./falta.js";';
        throw new Error('no existe');
      }),
    ).toThrow(/no existe/);
    expect(() => cierreEstatico('../fuera.js', () => '')).toThrow(/chunk inválido/);
  });
});

describe('modulosDePagina', () => {
  it('solo los <script type="module" src> del prefijo y con nombre válido', () => {
    const html =
      '<script type="module" src="/Cuaderno-Vivo/_astro/A.x1.js"></script>' +
      '<script type="module">inline()</script>' +
      '<script type="module" src="https://otro.example/_astro/B.js"></script>' +
      '<script type="module" src="/Cuaderno-Vivo/_astro/../C.js"></script>' +
      '<script type="module" src="/Cuaderno-Vivo/_astro/D_y-2.js"></script>';
    expect(modulosDePagina(html, '/Cuaderno-Vivo/_astro/')).toEqual(['A.x1.js', 'D_y-2.js']);
  });
});

describe('insertarPrecargas', () => {
  const html =
    '<head><meta charset="utf-8"><meta http-equiv="content-security-policy" content="script-src \'self\'">' +
    '<link rel="stylesheet" href="/a.css"></head>';

  it('justo después de la meta de la CSP, en orden', () => {
    const salida = insertarPrecargas(html, ['/_astro/a.js', '/_astro/b.js']);
    expect(salida).toContain(
      '\'self\'"><link rel="modulepreload" href="/_astro/a.js"><link rel="modulepreload" href="/_astro/b.js"><link rel="stylesheet"',
    );
  });

  it('una sola vez aunque se aplique dos veces', () => {
    const dos = insertarPrecargas(insertarPrecargas(html, ['/_astro/a.js']), ['/_astro/a.js']);
    expect(dos.match(/modulepreload/g)).toHaveLength(1);
  });

  it('sin la meta de la CSP, detiene el build', () => {
    expect(() => insertarPrecargas('<head></head>', ['/_astro/a.js'])).toThrow(/meta de la CSP/);
  });

  it('un href fuera de la lista blanca detiene el build (nada de HTML ni rutas raras)', () => {
    for (const malo of [
      '/_astro/a.js"><script>',
      'https://otro.example/a.js',
      '/_astro/a.css',
      '_astro/a.js',
    ])
      expect(() => insertarPrecargas(html, [malo]), malo).toThrow(/href inesperado/);
  });
});

describe('la marca coincide con la isla de modos', () => {
  it('la isla marca <html data-modo-listo> con la misma clave', () => {
    expect(readFileSync('src/islands/modos.ts', 'utf8')).toContain(`dataset['${MARCA_MODOS}']`);
  });

  it('astro.config usa la integración', () => {
    expect(readFileSync('astro.config.mjs', 'utf8')).toMatch(
      /integrations: \[[^\]]*precargaModos\(\)/,
    );
  });
});
