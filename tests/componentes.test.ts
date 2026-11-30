// HTML que genera cada componente base (contenedor de Astro, sin navegador).

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Boton from '../src/components/Boton.astro';
import Libro from '../src/components/Libro.astro';
import NotaAdhesiva from '../src/components/NotaAdhesiva.astro';
import Pestana from '../src/components/Pestana.astro';
import Resaltador from '../src/components/Resaltador.astro';
import Sello from '../src/components/Sello.astro';
import Tarjeta from '../src/components/Tarjeta.astro';
import { etiquetas } from '../scripts/lib/dist.ts';
import { esSlugMateria, SITE } from '../src/config/site.ts';
import { portadaDe, slugsConPortada } from '../src/lib/portadas.ts';
import { tapaDe } from '../src/lib/tapas-materias.ts';

let contenedor: AstroContainer;

beforeAll(async () => {
  contenedor = await AstroContainer.create();
});

type Componente = Parameters<AstroContainer['renderToString']>[0];

const pintar = (componente: Componente, props: Record<string, unknown> = {}, texto = 'Texto') =>
  contenedor.renderToString(componente, { props, slots: { default: texto } });

const ED = { materia: 'estructura-de-datos' } as const;

describe('Boton', () => {
  it('sin enlace es un <button type="button">', async () => {
    const html = await pintar(Boton, { variante: ED }, 'Abrir cuaderno');
    const [boton] = etiquetas(html).filter((e) => e.nombre === 'button');
    expect(boton?.atributos.get('type')).toBe('button');
    expect(boton?.atributos.get('data-materia')).toBe('estructura-de-datos');
    expect(html).toContain('Abrir cuaderno');
  });

  // El color que pinta esa tapa (su versión oscura) lo prueban estilos-componentes y contraste.
  it('acepta cualquier materia visible y emite su tapa', async () => {
    for (const materia of SITE.materiasVisibles) {
      const html = await pintar(Boton, { variante: { materia } });
      const [boton] = etiquetas(html).filter((e) => e.nombre === 'button');
      expect(boton?.atributos.get('data-tapa'), materia).toBe(tapaDe(materia));
    }
  });

  it('con ruta es un enlace interno que pasa por url.ts', async () => {
    const html = await pintar(Boton, { variante: 'portada', ruta: 'materias/' });
    const [enlace] = etiquetas(html).filter((e) => e.nombre === 'a');
    // En Vitest la base es «/». Que unirRuta añada /Cuaderno-Vivo/ lo prueba
    // tests/escape-url.test.ts; que el build la use, el test de dist/.
    expect(import.meta.env.BASE_URL).toBe('/');
    expect(enlace?.atributos.get('href')).toBe('/materias/');
    expect(enlace?.atributos.get('data-variante')).toBe('portada');
    expect(enlace?.atributos.has('rel')).toBe(false);
  });

  it('un enlace externo https lleva rel="noopener noreferrer"', async () => {
    const html = await pintar(Boton, { variante: ED, enlaceExterno: 'https://es.wikipedia.org/' });
    const [enlace] = etiquetas(html).filter((e) => e.nombre === 'a');
    expect(enlace?.atributos.get('rel')).toBe('noopener noreferrer');
  });

  it.each([
    ['enlace externo http', { variante: ED, enlaceExterno: 'http://ejemplo.com/' }, /solo https/],
    [
      'enlace externo javascript:',
      { variante: ED, enlaceExterno: ['javascript', 'x'].join(':') },
      /solo https/,
    ],
    [
      'ruta y enlace a la vez',
      { variante: ED, ruta: 'a/', enlaceExterno: 'https://x.com/' },
      /no los dos/,
    ],
    ['enlace deshabilitado', { variante: ED, ruta: 'a/', deshabilitado: true }, /deshabilitar/],
    ['ruta que sale del sitio', { variante: ED, ruta: '//x.com/' }, /Ruta interna inválida/],
    ['materia inexistente', { variante: { materia: 'no-existe' } }, /variante no permitida/],
    ['materia que no es texto', { variante: { materia: 3 } }, /variante no permitida/],
    ['variante vacía', {}, /variante no permitida/],
    ['tipo en un enlace', { variante: ED, ruta: 'a/', tipo: 'submit' }, /tipo/],
  ])('rechaza %s (detiene el build)', async (_caso, props, mensaje) => {
    await expect(pintar(Boton, props)).rejects.toThrow(mensaje);
  });

  it('rechaza un botón sin texto', async () => {
    await expect(contenedor.renderToString(Boton, { props: { variante: ED } })).rejects.toThrow(
      /falta el texto/,
    );
  });

  it('deshabilitado es un <button disabled>', async () => {
    const html = await pintar(Boton, { variante: ED, deshabilitado: true });
    const [boton] = etiquetas(html).filter((e) => e.nombre === 'button');
    expect(boton?.atributos.has('disabled')).toBe(true);
  });
});

describe('Libro', () => {
  it('con nombre muestra la etiqueta y no es decorativo', async () => {
    const html = await pintar(Libro, {
      materia: 'estructura-de-datos',
      nombre: 'Estructura de Datos',
    });
    const [tapa] = etiquetas(html).filter((e) => e.atributos.get('class')?.includes('libro'));
    expect(tapa?.atributos.get('data-materia')).toBe('estructura-de-datos');
    expect(tapa?.atributos.get('data-tapa')).toBe('petroleo');
    expect(tapa?.atributos.get('data-tamano')).toBe('estante');
    expect(tapa?.atributos.has('aria-hidden')).toBe(false);
    expect(html).toContain('Estructura de Datos');
  });

  it('la tapa (y su color) sale del JSON de cada materia', async () => {
    for (const materia of SITE.materiasVisibles) {
      const html = await pintar(Libro, { materia });
      const [tapa] = etiquetas(html).filter((e) => e.atributos.get('class')?.includes('libro'));
      expect(tapa?.atributos.get('data-tapa'), materia).toBe(tapaDe(materia));
    }
  });

  it('sin nombre es decorativo', async () => {
    const html = await pintar(Libro, { materia: 'usabilidad', tamano: 'menu' });
    const [tapa] = etiquetas(html).filter((e) => e.atributos.get('class')?.includes('libro'));
    expect(tapa?.atributos.get('aria-hidden')).toBe('true');
    expect(
      etiquetas(html)
        .find((e) => e.nombre === 'img')
        ?.atributos.get('alt'),
    ).toBe('');
    expect(tapa?.atributos.get('data-tamano')).toBe('menu');
  });

  it.each([
    ['materia inexistente', { materia: 'no-existe' }, /materia desconocida/],
    ['materia sin valor', {}, /materia desconocida/],
    ['tamaño inexistente', { materia: 'estadistica', tamano: 'gigante' }, /tamaño desconocido/],
  ])('rechaza %s (detiene el build)', async (_caso, props, mensaje) => {
    await expect(pintar(Libro, props)).rejects.toThrow(mensaje);
  });

  it('escapa el nombre (no interpreta HTML)', async () => {
    const html = await pintar(Libro, {
      materia: 'estadistica',
      nombre: '<img src=x onerror=1>',
    });
    // La portada es un <img> legítimo con el nombre en alt (entre comillas, el
    // texto no se interpreta); lo que no puede aparecer es una etiqueta salida
    // del nombre.
    const imagenes = etiquetas(html).filter((e) => e.nombre === 'img');
    expect(imagenes).toHaveLength(1);
    expect(imagenes[0]?.atributos.get('alt')).toBe('<img src=x onerror=1>');
    expect(etiquetas(html).some((e) => e.atributos.has('onerror'))).toBe(false);
  });

  it('usa la portada ilustrada en WebP, del tamaño del libro y sin estilos en línea', async () => {
    const html = await pintar(Libro, { materia: 'estadistica', nombre: 'Estadística' });
    const [imagen] = etiquetas(html).filter((e) => e.nombre === 'img');
    expect(imagen?.atributos.get('alt')).toBe('Estadística');
    expect(imagen?.atributos.get('width')).toBe('240');
    expect(imagen?.atributos.get('srcset')).toMatch(/240w.*480w/);
    expect(imagen?.atributos.get('src')).toMatch(/\.webp|f=webp/);
    expect(imagen?.atributos.has('width')).toBe(true);
    expect(imagen?.atributos.has('height')).toBe(true);
    expect(html).not.toMatch(/\sstyle=/);
  });

  it('el lomo lleva el nombre corto', async () => {
    const html = await pintar(Libro, {
      materia: 'estructura-de-datos',
      nombre: 'Estructura de Datos',
      nombreCorto: 'Estructura de Datos',
    });
    expect(html).toMatch(/class="libro__lomo-texto"[^>]*>Estructura de Datos</);
  });
});

describe('portadas', () => {
  it('cada archivo de portada corresponde a una materia visible (ninguno sobra)', () => {
    for (const slug of slugsConPortada()) expect(esSlugMateria(slug), slug).toBe(true);
  });

  it('una materia sin imagen usa la portada tipográfica con su nombre', () => {
    expect(portadaDe('no-existe')).toBeUndefined();
  });
});

describe('Sello', () => {
  it('escribe la fecha en español con <time>', async () => {
    const html = await pintar(Sello, { fecha: '2026-11-29' });
    expect(html).toContain('Última revisión:');
    expect(html).toContain('29 de noviembre de 2026');
    const [hora] = etiquetas(html).filter((e) => e.nombre === 'time');
    expect(hora?.atributos.get('datetime')).toBe('2026-11-29');
  });

  it.each(['29/11/2026', '2026-02-30', '2026-13-01', '', '2026-1-1'])(
    'rechaza la fecha «%s»',
    async (fecha) => {
      await expect(pintar(Sello, { fecha })).rejects.toThrow(/fecha inválida/);
    },
  );
});

describe('NotaAdhesiva, Tarjeta y Resaltador', () => {
  it('la nota es role="note" con su giro', async () => {
    const html = await pintar(NotaAdhesiva, { giro: 'derecha' }, 'Ojo con NULL');
    const [nota] = etiquetas(html).filter((e) => e.atributos.get('role') === 'note');
    expect(nota?.atributos.get('data-giro')).toBe('derecha');
  });

  it('la tarjeta usa la etiqueta pedida', async () => {
    const html = await pintar(Tarjeta, { etiqueta: 'article' });
    expect(etiquetas(html).some((e) => e.nombre === 'article')).toBe(true);
  });

  it('el resaltador es un <mark> que se ve pintado sin JavaScript', async () => {
    const html = await pintar(Resaltador, {}, 'idea clave');
    const [marca] = etiquetas(html).filter((e) => e.nombre === 'mark');
    expect(marca?.atributos.has('data-resaltador')).toBe(true);
    // Sin la clase «pendiente» de inicio: solo el script la añade.
    expect(marca?.atributos.get('class')).not.toContain('pendiente');
  });
});

const PESTANA = {
  materia: 'estructura-de-datos',
  numero: '1.3',
  titulo: 'Listas',
} as const;

describe('Pestana', () => {
  it('publicada: enlace a la unidad, con número visible y nombre accesible completo', async () => {
    const html = await pintar(Pestana, {
      ...PESTANA,
      estado: 'publicada',
      ruta: 'materias/estructura-de-datos/1-3/',
    });
    const [enlace] = etiquetas(html).filter((e) => e.nombre === 'a');
    expect(enlace?.atributos.get('href')).toMatch(/\/materias\/estructura-de-datos\/1-3\/$/);
    expect(enlace?.atributos.get('data-estado')).toBe('publicada');
    expect(enlace?.atributos.get('data-tapa')).toBe(tapaDe('estructura-de-datos'));
    expect(html).toContain('Unidad 1.3: Listas');
  });

  it('en preparación: sin enlace ni foco, y el estado en el nombre accesible', async () => {
    const html = await pintar(Pestana, { ...PESTANA, estado: 'en-preparacion' });
    const todas = etiquetas(html);
    expect(todas.some((e) => e.nombre === 'a')).toBe(false);
    expect(todas.some((e) => e.atributos.has('tabindex'))).toBe(false);
    expect(
      todas.find((e) => e.atributos.get('class') === 'pestana')?.atributos.get('data-estado'),
    ).toBe('en-preparacion');
    expect(html).toContain('Unidad 1.3: Listas (en preparación)');
  });

  it.each([
    [
      'materia desconocida',
      { ...PESTANA, materia: 'otra', estado: 'en-preparacion' },
      /materia desconocida/,
    ],
    ['estado desconocido', { ...PESTANA, estado: 'leida' }, /estado desconocido/],
    ['publicada sin ruta', { ...PESTANA, estado: 'publicada' }, /no tiene ruta/],
    [
      'en preparación con ruta',
      { ...PESTANA, estado: 'en-preparacion', ruta: 'materias/estructura-de-datos/1-3/' },
      /no lleva enlace/,
    ],
    ['ruta mal formada', { ...PESTANA, estado: 'publicada', ruta: '//otro.sitio/' }, /inválida/],
  ])('rechaza %s', async (_caso, props, error) => {
    await expect(pintar(Pestana, props)).rejects.toThrow(error);
  });
});

describe('ningún componente emite estilos en línea ni manejadores en atributos', () => {
  const casos: [string, Componente, Record<string, unknown>][] = [
    ['Boton', Boton, { variante: ED }],
    ['Boton enlace', Boton, { variante: 'portada', ruta: 'a/' }],
    ['Libro', Libro, { materia: 'estructura-de-datos', nombre: 'ED', tamano: 'ficha' }],
    ['Tarjeta', Tarjeta, {}],
    ['NotaAdhesiva', NotaAdhesiva, {}],
    ['Resaltador', Resaltador, {}],
    ['Sello', Sello, { fecha: '2026-11-29' }],
    ['Pestana', Pestana, { ...PESTANA, estado: 'publicada', ruta: 'a/' }],
    ['Pestana en preparación', Pestana, { ...PESTANA, estado: 'en-preparacion' }],
  ];

  it.each(casos)('%s', async (_nombre, componente, props) => {
    for (const e of etiquetas(await pintar(componente, props))) {
      expect(e.atributos.has('style'), `<${e.nombre} style>`).toBe(false);
      for (const nombre of e.atributos.keys()) {
        expect(nombre).not.toMatch(/^on[a-z]+$/);
      }
    }
  });
});
