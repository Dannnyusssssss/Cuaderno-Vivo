// Páginas de unidad de Estadística en dist/ (además del contrato común de
// sitio.test.ts): una por archivo de la colección, enlazadas desde el índice del
// cuaderno; sin código escrito a mano (solo el de los ejercicios de R); MathML
// con etiquetas de la lista blanca; las funciones de R tras la idea; los
// propuestos con sus tres pistas en orden; y la hoja de fórmulas solo en Repaso,
// tras las tarjetas. También la hoja del parcial, con las fórmulas y las funciones
// de R de sus unidades, y los bloques que se maquetan después del primer pintado.

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { etiquetas, leerTexto, listarArchivos } from '../../scripts/lib/dist.ts';
import { BLOQUES_DIFERIDOS } from '../../src/lib/bloques-diferidos.ts';
import { ETIQUETAS_CAJA, ETIQUETAS_HOJA } from '../../src/lib/estadistica/mathml.ts';

const DIST = join(process.cwd(), 'dist');
const CARPETA_UNIDADES = join(process.cwd(), 'src', 'content', 'estadistica', 'unidades');
const PAGINA = /^materias\/estadistica\/[1-9][0-9]?-[1-9][0-9]?\/index\.html$/;

const paginas = existsSync(DIST)
  ? listarArchivos(DIST)
      .map((p) => p.split(/[\\/]/).join('/'))
      .filter((p) => PAGINA.test(p))
  : [];
const archivos = existsSync(CARPETA_UNIDADES)
  ? readdirSync(CARPETA_UNIDADES).filter((n) => n.endsWith('.mdx'))
  : [];

describe('páginas de unidad de Estadística', () => {
  // Corre siempre, también sin unidades publicadas.
  it('una página por archivo de la colección, y el índice del cuaderno enlaza a todas', () => {
    expect(paginas).toHaveLength(archivos.length);
    if (paginas.length === 0) return;
    const indice = etiquetas(leerTexto(DIST, 'materias/estadistica/abrir/index.html'));
    const enlaces = indice
      .filter((e) => e.atributos.get('class')?.split(' ').includes('indice__enlace') === true)
      .map((e) => (e.atributos.get('href') ?? '').replace(/^\/Cuaderno-Vivo\//, ''));
    for (const p of paginas) expect(enlaces).toContain(p.replace(/index\.html$/, ''));
  });

  it.each(paginas)('%s: sin código escrito a mano; MathML de la lista blanca', (p) => {
    const html = leerTexto(DIST, p);
    const todas = etiquetas(html);
    const pre = todas.filter((e) => e.nombre === 'pre');
    for (const e of pre) {
      expect(e.atributos.get('class') ?? '', p).toMatch(
        /\b(codigo-r__(bloque|salida)|calculadora__codigo|explorador__codigo)\b/,
      );
    }
    const permitidas = new Set<string>(['math', ...ETIQUETAS_HOJA, ...ETIQUETAS_CAJA]);
    const formulas = [...html.matchAll(/<math\b[\s\S]*?<\/math>/g)].map((m) => m[0]);
    expect(formulas.length).toBeGreaterThan(0);
    for (const formula of formulas) {
      for (const e of etiquetas(formula)) expect(permitidas.has(e.nombre), e.nombre).toBe(true);
    }
  });

  it.each(paginas)('%s: funciones de R, propuestos con tres pistas y hoja de fórmulas', (p) => {
    const html = leerTexto(DIST, p);
    const todas = etiquetas(html);
    if (html.includes('class="funciones-r')) {
      expect(html.indexOf('class="funciones-r')).toBeGreaterThan(html.indexOf('id="la-idea"'));
      expect(html.indexOf('class="funciones-r')).toBeLessThan(html.indexOf('id="teoria"'));
    }
    const niveles = todas
      .filter((e) => e.nombre === 'details' && e.atributos.has('data-nivel'))
      .map((e) => e.atributos.get('data-nivel'));
    expect(niveles.length).toBeGreaterThan(0);
    for (let i = 0; i < niveles.length; i += 3) {
      expect(niveles.slice(i, i + 3)).toEqual(['identifica', 'planteo', 'enR']);
    }
    const hoja = todas.filter((e) => e.atributos.get('id') === 'hoja-formulas');
    if (hoja.length > 0) {
      expect(hoja).toHaveLength(1);
      expect(hoja[0]?.atributos.get('data-modos')).toBe('repaso');
      expect(html.indexOf('id="hoja-formulas"')).toBeGreaterThan(html.indexOf('id="tarjetas"'));
    }
    // Las partes de C++ no aparecen en una unidad de Estadística.
    expect(todas.some((e) => e.atributos.get('id') === 'hoja-nucleo')).toBe(false);
    expect(todas.some((e) => e.atributos.has('data-huecos-vivo'))).toBe(false);
  });
});

// Maquetarlos antes del primer pintado retrasaba el título. Sus reglas solo pueden
// alcanzar a Estadística: la hoja diferido.css también la cargan las otras unidades.
describe('bloques de Estadística que se maquetan después del primer pintado', () => {
  const PROPIOS = [
    'codigo-r',
    'grafico',
    'calculadora',
    'explorador',
    'funciones-r',
    'formulas',
  ] as const;
  const clasesDe = (p: string): Set<string> =>
    new Set(
      etiquetas(leerTexto(DIST, p)).flatMap((e) => e.atributos.get('class')?.split(' ') ?? []),
    );
  const usadas = new Set(paginas.flatMap((p) => [...clasesDe(p)]));

  it.each(PROPIOS)('«%s» está en la lista y en alguna unidad', (clase) => {
    expect(BLOQUES_DIFERIDOS).toContain(clase);
    expect(usadas.has(clase)).toBe(true);
  });

  it('las fórmulas sueltas no se aplazan: van entre el texto y al dibujarse lo movían', () => {
    expect(usadas.has('mat')).toBe(true);
    expect(BLOQUES_DIFERIDOS).not.toContain('mat');
  });

  it('el código de una solución plegada no se aplaza: al abrirla no da un salto', () => {
    const reglas = listarArchivos(join(DIST, '_astro'))
      .filter((a) => a.endsWith('.css'))
      .flatMap((a) => [
        ...leerTexto(join(DIST, '_astro'), a).matchAll(
          /([^{}]*\.codigo-r[^{}]*)\{content-visibility:/g,
        ),
      ])
      .map((m) => m[1] ?? '');
    expect(reglas.length).toBeGreaterThan(0);
    for (const r of reglas) expect(r).toContain(':not(.propuesto__solucion .codigo-r)');
    // La excepción solo sirve si el HTML usa esa clase: cada solución con código R la lleva.
    for (const p of paginas) {
      const soluciones = leerTexto(DIST, p)
        .split(/<details(?=[\s>])/)
        .slice(1)
        .map((x) => x.slice(0, x.indexOf('</details>')))
        .filter((x) => /class="codigo-r[ "]/.test(x));
      expect(soluciones.length, p).toBeGreaterThan(0);
      for (const s of soluciones)
        expect(s.slice(0, s.indexOf('>')), p).toContain('propuesto__solucion');
    }
  });

  it('una página sin la isla que los dibuja no carga la regla que los aplaza', () => {
    const aplaza = (a: string): boolean =>
      leerTexto(DIST, a).includes(':not([data-dibujado]){content-visibility:');
    const cargan = listarArchivos(DIST)
      .map((p) => p.split(/[\\/]/).join('/'))
      .filter((p) => p.endsWith('.html'))
      .filter((p) => {
        const html = leerTexto(DIST, p);
        const hojas = [...html.matchAll(/_astro\/[\w.@-]+\.css/g)].map((m) => m[0]);
        return html.includes(':not([data-dibujado])') || hojas.some(aplaza);
      });
    expect(cargan).toEqual(expect.arrayContaining(paginas));
    for (const p of cargan) expect(leerTexto(DIST, p), p).toContain('data-modos-control');
  });

  it('ninguna página de otra materia usa sus clases', () => {
    const otras = listarArchivos(DIST)
      .map((p) => p.split(/[\\/]/).join('/'))
      .filter((p) => p.endsWith('.html') && !p.startsWith('materias/estadistica/'));
    expect(otras.some((p) => p.startsWith('materias/estructura-de-datos/'))).toBe(true);
    for (const p of otras) {
      const clases = clasesDe(p);
      const ajenas = PROPIOS.filter((c) => clases.has(c));
      expect(ajenas, p).toEqual([]);
    }
  });
});

describe('hoja de parcial de Estadística', () => {
  const HOJA = /^materias\/estadistica\/repaso\/parcial-([1-9])\/index\.html$/;
  const hojas = existsSync(DIST)
    ? listarArchivos(DIST)
        .map((p) => p.split(/[\\/]/).join('/'))
        .filter((p) => HOJA.test(p))
    : [];

  it('hay al menos una si hay unidades', () => {
    expect(hojas.length > 0).toBe(archivos.length > 0);
  });

  it.each(hojas)('%s: las fórmulas y funciones de cada unidad, y nada de C++', (p) => {
    const html = leerTexto(DIST, p);
    const parcial = HOJA.exec(p)?.[1] ?? '';
    const contar = (texto: string, patron: RegExp) => [...texto.matchAll(patron)].length;
    const deUnidades = paginas.filter((u) => u.startsWith(`materias/estadistica/${parcial}-`));
    let formulas = 0;
    let funciones = 0;
    for (const u of deUnidades) {
      const unidad = leerTexto(DIST, u);
      const desde = unidad.indexOf('id="hoja-formulas"');
      const seccion = unidad.slice(desde, unidad.indexOf('</section>', desde));
      expect(html, u).toContain(`id="formulas-${u.split('/')[2] ?? ''}"`);
      formulas += contar(seccion, /<math\b/g);
      funciones += contar(seccion, /<li\b/g);
    }
    expect(formulas).toBeGreaterThan(5);
    const propia = html.slice(html.indexOf('id="formulas"'), html.indexOf('</article>'));
    expect(contar(propia, /<math\b/g)).toBe(formulas);
    expect(contar(propia, /<li\b/g)).toBe(funciones);
    expect(html.includes('class="hoja__codigo')).toBe(false);
    expect(html.includes('Código núcleo')).toBe(false);
  });
});
