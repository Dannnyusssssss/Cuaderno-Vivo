// Bloques de una unidad (DESIGN.md §4.4) y anclas de subtema: validación de
// props con lista blanca, marca `esencial` y el HTML que generan.

import { globSync, readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Definicion from '../src/components/Definicion.astro';
import Esencial from '../src/components/Esencial.astro';
import Figura from '../src/components/Figura.astro';
import Formula from '../src/components/Formula.astro';
import Margen from '../src/components/Margen.astro';
import NotaAdhesiva from '../src/components/NotaAdhesiva.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import { componentesMdx } from '../src/components/mdx.ts';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import { idParaTitulo } from '../src/integraciones/anclas-subtema.ts';
import { anclaDeSubtema } from '../src/lib/anclas.ts';
import {
  marcaEsencial,
  sinPropsDesconocidas,
  textoDeProp,
  textoEnPalabras,
} from '../src/lib/bloques.ts';

let contenedor: AstroContainer;
beforeAll(async () => {
  contenedor = await AstroContainer.create();
});

type Componente = Parameters<AstroContainer['renderToString']>[0];
const pintar = (c: Componente, props: Record<string, unknown> = {}, texto = 'Texto') =>
  contenedor.renderToString(c, { props, slots: { default: texto } });

describe('anclas de subtema', () => {
  it.each([
    ['1.3.2 Operaciones básicas', '1-3-2'],
    ['0.4 Memoria dinámica', '0-4'],
    ['  2.1.6 Radix', '2-1-6'],
    ['2.15.3 Algo', '2-15-3'],
  ])('«%s» → #%s', (titulo, id) => {
    expect(anclaDeSubtema(titulo)).toBe(id);
  });

  it.each([
    'Operaciones',
    '1 Uno',
    '1.3.2',
    '1.3.2Pegado',
    '01.3 x',
    '1.0 x',
    '1.3.2.1 x',
    'a1.3 x',
  ])('«%s» no es un subtema', (titulo) => {
    expect(anclaDeSubtema(titulo)).toBeNull();
  });

  it('el plugin respeta un id ya puesto', () => {
    expect(idParaTitulo(undefined, '1.3.1 Tipos')).toBe('1-3-1');
    expect(idParaTitulo('propio', '1.3.1 Tipos')).toBeNull();
    expect(idParaTitulo(undefined, 'Sin número')).toBeNull();
  });
});

describe('comprobaciones de props', () => {
  it('marcaEsencial', () => {
    expect(marcaEsencial(undefined, 'X')).toBeUndefined();
    expect(marcaEsencial(false, 'X')).toBeUndefined();
    expect(marcaEsencial(true, 'X')).toBe('');
    for (const malo of ['true', 1, 'si', null, {}]) {
      expect(() => marcaEsencial(malo, 'X')).toThrow(/va sin valor/);
    }
  });

  it('textoDeProp', () => {
    expect(textoDeProp('  Lista  ', 10, 'X')).toBe('Lista');
    for (const malo of [undefined, 3, '', '   ', 'x'.repeat(11), 'a‮b']) {
      expect(() => textoDeProp(malo, 10, 'X')).toThrow();
    }
  });

  it('sinPropsDesconocidas', () => {
    expect(() => {
      sinPropsDesconocidas({ termino: 'a' }, ['termino'], 'X');
    }).not.toThrow();
    expect(() => {
      sinPropsDesconocidas({ termno: 'a' }, ['termino'], 'X');
    }).toThrow(/«termno»/);
  });
});

describe('bloques', () => {
  const marcado = async (c: Componente, props: Record<string, unknown>) =>
    etiquetas(await pintar(c, props)).some((e) => e.atributos.has('data-esencial'));

  it('el registro MDX y su mapa tienen los mismos componentes', () => {
    expect(Object.keys(componentesMdx).sort()).toEqual([...COMPONENTES_MDX].sort());
  });

  it('Definicion: término en <dfn> y marca esencial opcional', async () => {
    const html = await pintar(Definicion, { termino: 'Nodo', esencial: true }, 'Caja con dato.');
    expect(html).toMatch(/<dfn[^>]*>Nodo<\/dfn>/);
    expect(await marcado(Definicion, { termino: 'Nodo', esencial: true })).toBe(true);
    expect(await marcado(Definicion, { termino: 'Nodo' })).toBe(false);
  });

  it('Formula y Figura: un <figure> con su descripción o pie', async () => {
    const f = await pintar(Formula, { descripcion: 'Suma de n términos' }, 'S = n(n+1)/2');
    expect(f).toMatch(/<figure[^>]*class="formula"/);
    expect(f).toContain('Suma de n términos');
    const g = await pintar(Figura, { pie: 'Tipos de listas', esencial: true });
    expect(g).toMatch(/<figcaption[^>]*>Tipos de listas<\/figcaption>/);
    expect(await marcado(Figura, { pie: 'p', esencial: true })).toBe(true);
  });

  it('Formula: la expresión, oculta al lector de pantalla; la descripción, a la vista', async () => {
    const f = await pintar(
      Formula,
      { descripcion: 'T de n es igual a 2 T de n medios más n' },
      'T(n) = 2T(n/2) + n',
    );
    const clase = (c: string) => etiquetas(f).find((e) => e.atributos.get('class') === c);
    expect(clase('formula__texto')?.atributos.get('aria-hidden')).toBe('true');
    // El contenedor con scroll no va oculto: si la fórmula no cabe, Chrome lo deja
    // enfocar con Tab, y el foco no puede caer dentro de algo con aria-hidden.
    expect(clase('formula__expresion')?.atributos.has('aria-hidden')).toBe(false);
    expect(f).toMatch(/<div class="formula__expresion"[^>]*>\s*<div class="formula__texto"/u);
    const pie = etiquetas(f).find((e) => e.nombre === 'figcaption');
    expect(pie?.atributos.has('aria-hidden')).toBe(false);
    expect(f).toMatch(/<figcaption[^>]*>T de n es igual a 2 T de n medios más n<\/figcaption>/u);
  });

  it.each([
    ['T(n) = 2T(n/2) + n'],
    ['n² comparaciones'],
    ['log₂ de n'],
    ['es Θ de n'],
    ['Σ de los términos'],
    ['n menor o igual ≤ m'],
    ['piso ⌊n medios⌋'],
    ['a · b'],
    ['n − 1'],
    ['2 ^ n'],
    ['n * m'],
    ['cumple ⇒ vale'],
    ['phi φ'],
    ['x ∈ A'],
    ['nᵏ'],
    ['n - 1'],
    ['más o menos ± 2'],
    ['un ángulo de 90°'],
  ])('Formula rechaza una descripción con símbolos: «%s»', async (descripcion) => {
    await expect(pintar(Formula, { descripcion }, 'x')).rejects.toThrow(/en palabras/u);
  });

  it('el guion de una palabra compuesta no es un menos', () => {
    expect(textoEnPalabras('un costo pseudo-polinomial', 200, 'x')).toBe(
      'un costo pseudo-polinomial',
    );
  });

  it('las descripciones de todas las fórmulas del contenido van en palabras', () => {
    const archivos = [...globSync('src/content/**/*.mdx'), ...globSync('src/dev/**/*.mdx')];
    let vistas = 0;
    for (const archivo of archivos) {
      const texto = readFileSync(archivo, 'utf8');
      for (const m of texto.matchAll(/<Formula\s+descripcion="([^"]*)"/gu)) {
        expect(() => textoEnPalabras(m[1], 200, archivo)).not.toThrow();
        vistas++;
      }
    }
    expect(vistas).toBeGreaterThanOrEqual(7);
  });

  it('Margen: un <details> con su título (sin JS se abre igual)', async () => {
    const html = await pintar(Margen, { titulo: '¿Por qué?' });
    expect(html).toMatch(/<details[^>]*class="margen"/);
    expect(html).toMatch(/<summary[^>]*>¿Por qué\?<\/summary>/);
  });

  it('Esencial y NotaAdhesiva esencial llevan la marca', async () => {
    expect(await marcado(Esencial, {})).toBe(true);
    expect(await marcado(NotaAdhesiva, { esencial: true })).toBe(true);
    expect(await marcado(NotaAdhesiva, {})).toBe(false);
  });

  it.each([
    ['Definicion sin término', Definicion, {}],
    ['Definicion con prop mal escrita', Definicion, { termino: 'a', esencal: true }],
    ['Formula sin descripción', Formula, {}],
    ['Figura con pie vacío', Figura, { pie: '  ' }],
    ['Margen con título largo', Margen, { titulo: 'x'.repeat(61) }],
    ['Esencial con props', Esencial, { clase: 'a' }],
    ['NotaAdhesiva con giro raro', NotaAdhesiva, { giro: 'arriba' }],
    ['esencial con valor', Definicion, { termino: 'a', esencial: 'si' }],
  ])('rechaza %s', async (_caso, c, props) => {
    await expect(pintar(c, props)).rejects.toThrow();
  });

  it('ningún bloque emite estilos en línea ni manejadores', async () => {
    for (const [c, props] of [
      [Definicion, { termino: 'a' }],
      [Formula, { descripcion: 'd' }],
      [Figura, { pie: 'p' }],
      [Margen, { titulo: 't' }],
      [Esencial, {}],
    ] as const) {
      for (const e of etiquetas(await pintar(c, props))) {
        expect(e.atributos.has('style')).toBe(false);
        for (const n of e.atributos.keys()) expect(n).not.toMatch(/^on[a-z]+$/);
      }
    }
  });
});
