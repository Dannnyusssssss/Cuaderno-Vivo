// Trabajos (DESIGN.md §4.6): orden, filtros, HTML de la galería y de la ficha con
// trabajos de ejemplo (el sitio todavía no tiene ninguno) y la isla del filtro.

import { readdirSync, readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import FichaTrabajo from '../src/components/FichaTrabajo.astro';
import GaleriaTrabajos from '../src/components/GaleriaTrabajos.astro';
import { montarFiltro } from '../src/islands/trabajos.ts';
import { esquemaMateria, esquemaTrabajo } from '../src/lib/esquemas-contenido.ts';
import { listaDeMaterias, type MateriaConSlug } from '../src/lib/materias.ts';
import { tapaDe } from '../src/lib/tapas-materias.ts';
import {
  listaDeTrabajos,
  materiasParaFiltrar,
  rutaTrabajo,
  type TrabajoConSlug,
} from '../src/lib/trabajos.ts';
import { leerElemento, type Elemento } from './fixtures/dom-minimo.ts';

const CARPETA = 'src/content/materias';
const materias = listaDeMaterias(
  readdirSync(CARPETA).map((archivo) => ({
    id: archivo.replace('.json', ''),
    data: esquemaMateria.parse(JSON.parse(readFileSync(`${CARPETA}/${archivo}`, 'utf8'))),
  })),
);

const entrada = (id: string, cambios: object = {}, body?: string) => ({
  id,
  body,
  data: esquemaTrabajo.parse({
    titulo: `Ejemplo ${id}`,
    materia: 'estructura-de-datos',
    fecha: '2026-11-29',
    descripcion: 'Un ejemplo <b>solo</b> para el test.',
    aprendido: 'Nada: es de mentira.',
    ...cambios,
  }),
});

const EJEMPLOS = [
  entrada('viejo', { fecha: '2026-01-10' }),
  entrada('nuevo', {
    materia: 'estadistica',
    fecha: '2026-12-01',
    enlaces: [{ texto: 'Código', url: 'https://example.com/a?b=1&c=2' }],
  }),
  entrada('otro-b'),
  entrada('otro-a'),
];
const trabajos = listaDeTrabajos(EJEMPLOS);

describe('listaDeTrabajos', () => {
  it('del más reciente al más antiguo y, el mismo día, por título; no toca la entrada', () => {
    const antes = EJEMPLOS.map((e) => e.id);
    expect(trabajos.map((t) => t.slug)).toEqual(['nuevo', 'otro-a', 'otro-b', 'viejo']);
    expect(EJEMPLOS.map((e) => e.id)).toEqual(antes);
    expect(listaDeTrabajos([])).toEqual([]);
  });

  it('un nombre de archivo raro o texto fuera del frontmatter detienen el build', () => {
    for (const id of ['Con-Mayusculas', 'con espacio', 'sub/carpeta', '..', '-a', 'a--b', '']) {
      expect(() => listaDeTrabajos([entrada(id)]), id).toThrow(/nombre de archivo/);
    }
    const conArchivo = (filePath: string) => [{ ...entrada('mi-trabajo'), filePath }];
    expect(listaDeTrabajos(conArchivo('src/content/trabajos/mi-trabajo.md'))).toHaveLength(1);
    expect(() => listaDeTrabajos(conArchivo('src/content/trabajos/Mi Trabajo.md'))).toThrow(
      /«Mi Trabajo» no sirve/,
    );
    expect(() => listaDeTrabajos([entrada('a', {}, '\nHola')])).toThrow(/fuera del frontmatter/);
    expect(listaDeTrabajos([entrada('a', {}, ' \n')])).toHaveLength(1);
  });
});

describe('materiasParaFiltrar', () => {
  it('solo las que tienen trabajos, en el orden del estante; con menos de dos, ninguna', () => {
    const slugs = materiasParaFiltrar(trabajos, materias).map((m) => m.slug);
    expect([...slugs].sort()).toEqual(['estadistica', 'estructura-de-datos']);
    expect(slugs).toEqual(materias.map((m) => m.slug).filter((s) => slugs.includes(s)));
    expect(materiasParaFiltrar(trabajos.slice(1), materias)).toEqual([]);
    expect(materiasParaFiltrar([], materias)).toEqual([]);
  });
});

async function galeria(lista: readonly TrabajoConSlug[]): Promise<string> {
  const contenedor = await AstroContainer.create();
  return contenedor.renderToString(GaleriaTrabajos, { props: { trabajos: lista, materias } });
}

describe('galería', () => {
  it('vacía: lo dice y enlaza el estante, sin filtros ni tarjetas', async () => {
    const html = await galeria([]);
    expect(html).toContain('Todavía no hay trabajos publicados');
    expect(html).not.toMatch(/<button|<li|role="status"/);
  });

  it('una tarjeta por trabajo, con la tapa de su materia y su enlace', async () => {
    const html = await galeria(trabajos);
    const todas = etiquetas(html);
    const items = todas.filter((e) => e.atributos.has('data-trabajo'));
    expect(
      items.map((e) => [e.atributos.get('data-materia'), e.atributos.get('data-tapa')]),
    ).toEqual(trabajos.map((t) => [t.materia, tapaDe(t.materia)]));
    const enlaces = todas.filter((e) => e.atributos.get('class') === 'galeria__enlace');
    expect(enlaces).toHaveLength(trabajos.length);
    trabajos.forEach((t, i) => {
      expect(enlaces[i]?.atributos.get('href')?.endsWith(`/${rutaTrabajo(t.slug)}`)).toBe(true);
    });
    expect(html).not.toContain('Todavía no hay');
    // El texto del contenido sale escapado: nunca como HTML.
    expect(html).not.toContain('<b>solo');
  });

  it('con una sola materia no hay filtro', async () => {
    expect(await galeria(trabajos.slice(1))).not.toContain('data-filtro');
  });

  it('una materia que no está visible detiene el build', async () => {
    const contenedor = await AstroContainer.create();
    await expect(
      contenedor.renderToString(GaleriaTrabajos, { props: { trabajos, materias: [] } }),
    ).rejects.toThrow(/no está visible/);
  });
});

describe('filtro (isla)', () => {
  async function montada(lista: readonly TrabajoConSlug[]): Promise<Elemento> {
    const html = await galeria(lista);
    const desde = html.indexOf('<div class="galeria"');
    const raiz = leerElemento(html.slice(desde, html.lastIndexOf('</div>') + '</div>'.length));
    montarFiltro(raiz as unknown as HTMLElement);
    return raiz;
  }

  it('muestra solo los de la materia, marca el botón y dice cuántos quedan', async () => {
    const raiz = await montada(trabajos);
    const visibles = (): (string | null)[] =>
      raiz
        .querySelectorAll('[data-trabajo]')
        .filter((t) => !t.hidden)
        .map((t) => t.getAttribute('data-materia'));
    const pulsados = (): (string | null)[] =>
      raiz
        .querySelectorAll('[data-filtro]')
        .filter((b) => b.getAttribute('aria-pressed') === 'true')
        .map((b) => b.getAttribute('data-filtro'));
    const estado = raiz.querySelector('[data-filtro-estado]');
    expect(visibles()).toHaveLength(4);
    expect(pulsados()).toEqual(['']);
    raiz.querySelector('[data-filtro="estadistica"]')?.click();
    expect(visibles()).toEqual(['estadistica']);
    expect(pulsados()).toEqual(['estadistica']);
    expect(estado?.textContent).toMatch(/: se muestra 1 trabajo\.$/);
    raiz.querySelector('[data-filtro="estructura-de-datos"]')?.click();
    expect(visibles()).toHaveLength(3);
    expect(estado?.textContent).toBe('Estructura de Datos: se muestran 3 trabajos.');
    raiz.querySelector('[data-filtro=""]')?.click();
    expect(visibles()).toHaveLength(4);
    expect(pulsados()).toEqual(['']);
  });

  it('en la galería vacía no hace nada ni falla', async () => {
    const raiz = await montada([]);
    expect(raiz.querySelectorAll('[data-filtro]')).toEqual([]);
  });
});

describe('ficha', () => {
  const [nuevo, otro] = trabajos;
  if (nuevo === undefined || otro === undefined) throw new Error('Faltan ejemplos.');
  const deMateria = (t: TrabajoConSlug): MateriaConSlug => {
    const m = materias.find((x) => x.slug === t.materia);
    if (m === undefined) throw new Error('Falta la materia.');
    return m;
  };
  const pintar = async (trabajo: TrabajoConSlug, materia = deMateria(trabajo)): Promise<string> =>
    (await AstroContainer.create()).renderToString(FichaTrabajo, { props: { trabajo, materia } });

  it('trae qué es, qué aprendí y sus enlaces con rel seguro', async () => {
    const html = await pintar(nuevo);
    expect(html).toContain('Qué aprendí');
    const enlace = etiquetas(html).find((e) =>
      e.atributos.get('href')?.startsWith('https://example.com/'),
    );
    expect(enlace?.atributos.get('rel')).toBe('noopener noreferrer');
    expect(html).not.toContain('<b>solo');
  });

  it('sin enlaces no deja el apartado vacío', async () => {
    expect(await pintar(otro)).not.toContain('trabajo-enlaces');
  });

  it('un enlace que no es https o una materia cruzada detienen el build', async () => {
    const malo = { ...nuevo, enlaces: [{ texto: 'X', url: 'http://example.com' }] };
    await expect(pintar(malo)).rejects.toThrow(/no es https/);
    await expect(pintar(nuevo, deMateria(otro))).rejects.toThrow(/no de/);
  });
});
