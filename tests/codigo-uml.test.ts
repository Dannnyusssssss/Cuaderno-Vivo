// Componentes que leen los ejercicios reales en el build: Codigo y Uml.

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import Codigo from '../src/components/Codigo.astro';
import Uml from '../src/components/Uml.astro';
import { leerArchivo } from '../src/lib/ejercicios-cpp.ts';
import { etiquetas } from '../scripts/lib/dist.ts';

const RUTA = 'estructura-de-datos/00-bases/nodo-cadena';
let contenedor: AstroContainer;

beforeAll(async () => {
  contenedor = await AstroContainer.create();
});

type Componente = Parameters<AstroContainer['renderToString']>[0];
const pintar = (componente: Componente, props: Record<string, unknown>) =>
  contenedor.renderToString(componente, { props });

/** Texto visible de un fragmento HTML (sin etiquetas, entidades decodificadas). */
function textoDe(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

describe('Codigo', () => {
  it('muestra exactamente el archivo real, resaltado con clases y sin estilos en línea', async () => {
    for (const archivo of ['Nodo.h', 'Nodo.cpp', 'main.cpp']) {
      const html = await pintar(Codigo, { ejercicio: RUTA, archivo });
      const dentro = /<code[^>]*>([\s\S]*)<\/code>/.exec(html)?.[1] ?? '';
      expect(textoDe(dentro), archivo).toBe(leerArchivo(RUTA, archivo).replace(/\n$/, ''));
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
      expect(todas.some((e) => e.atributos.get('class')?.includes('c-keyword') === true)).toBe(
        true,
      );
    }
  });

  it('el bloque es enfocable y tiene nombre (se puede desplazar con el teclado)', async () => {
    const html = await pintar(Codigo, { ejercicio: RUTA, archivo: 'Nodo.h' });
    const [pre] = etiquetas(html).filter((e) => e.nombre === 'pre');
    expect(pre?.atributos.get('tabindex')).toBe('0');
    expect(pre?.atributos.get('aria-label')).toBe('Código de Nodo.h');
    expect(html).toContain('<figcaption');
  });

  it('una ruta o un archivo fuera de la lista detienen el build', async () => {
    await expect(pintar(Codigo, { ejercicio: '../../src', archivo: 'Nodo.h' })).rejects.toThrow(
      /Ruta de ejercicio inválida/,
    );
    await expect(pintar(Codigo, { ejercicio: RUTA, archivo: 'meta.json' })).rejects.toThrow(
      /no está en la lista/,
    );
  });
});

describe('Uml', () => {
  it('un SVG accesible, con título y descripción, sin estilos en línea', async () => {
    const html = await pintar(Uml, { ejercicio: RUTA });
    const todas = etiquetas(html);
    const [svg] = todas.filter((e) => e.nombre === 'svg');
    expect(svg?.atributos.get('role')).toBe('img');
    const id = 'uml-estructura-de-datos-00-bases-nodo-cadena';
    expect(svg?.atributos.get('aria-labelledby')).toBe(`${id}-titulo ${id}-desc`);
    expect(html).toContain(`<title id="${id}-titulo">Diagrama de clases: Nodo</title>`);
    expect(html).toContain('privado sig de tipo puntero a Nodo');
    expect(html).toContain('Nodo se asocia con sí misma por «sig» (multiplicidad 0..1).');
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
  });

  it('dibuja la caja, los miembros y el lazo con su flecha', async () => {
    const html = await pintar(Uml, { ejercicio: RUTA });
    const todas = etiquetas(html);
    expect(textoDe(html)).toContain('+ setSig(siguiente : Nodo*) : void');
    const trazo = todas.find((e) => e.atributos.get('class')?.includes('uml__trazo') === true);
    expect(trazo?.atributos.get('marker-end')).toBe(
      'url(#uml-estructura-de-datos-00-bases-nodo-cadena-flecha-abierta)',
    );
    // Cada marcador referenciado existe.
    const ids = new Set(todas.map((e) => e.atributos.get('id')).filter((v) => v !== undefined));
    for (const e of todas) {
      for (const atributo of ['marker-start', 'marker-end']) {
        const ref = /^url\(#(.+)\)$/.exec(e.atributos.get(atributo) ?? '')?.[1];
        if (ref !== undefined) expect(ids.has(ref), ref).toBe(true);
      }
    }
  });

  it('la figura lleva su materia y su tapa, y es una región enfocable con nombre', async () => {
    const html = await pintar(Uml, { ejercicio: RUTA });
    const [figura] = etiquetas(html).filter((e) => e.nombre === 'figure');
    expect(figura?.atributos.get('data-materia')).toBe('estructura-de-datos');
    // La tapa da el color del encabezado (materias.css).
    expect(figura?.atributos.get('data-tapa')).toBe('petroleo');
    // Región enfocable con nombre: si no cabe, se desplaza con el teclado.
    expect(figura?.atributos.get('tabindex')).toBe('0');
    expect(figura?.atributos.get('aria-label')).toBe(
      'Diagrama de clases de Nodo (se desplaza si no cabe)',
    );
  });

  it('un ejercicio sin clases dice que no tiene diagrama (sin SVG ni región vacía)', async () => {
    const html = await pintar(Uml, { ejercicio: 'estructura-de-datos/00-bases/intercambio' });
    expect(html).toContain(
      'Este ejercicio no tiene clases (solo funciones), así que no tiene diagrama de clases.',
    );
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<figure');
  });

  it('una materia desconocida o una ruta inválida detienen el build', async () => {
    await expect(pintar(Uml, { ejercicio: 'quimica/00-bases/nodo-cadena' })).rejects.toThrow(
      /materia desconocida «quimica»/,
    );
    await expect(pintar(Uml, { ejercicio: 'estructura-de-datos/x' })).rejects.toThrow(
      /Ruta de ejercicio inválida/,
    );
  });

  it('rechaza props desconocidas, pero no la marca de estilos con alcance', async () => {
    await expect(pintar(Uml, { ejercicio: RUTA, esencial: true })).rejects.toThrow(
      /prop desconocida «esencial»/,
    );
    await expect(
      pintar(Uml, { ejercicio: RUTA, 'data-astro-cid-abc123': true }),
    ).resolves.toContain('class="uml"');
  });

  // Desde MDX (0.6) la prop llega sin comprobación de tipos.
  it.each([[{}], [{ ejercicio: 5 }], [{ ejercicio: ['estructura-de-datos'] }]])(
    'una prop «ejercicio» que falta o no es texto detiene el build (%j)',
    async (props) => {
      await expect(pintar(Uml, props)).rejects.toThrow(/falta la prop «ejercicio»/);
    },
  );
});
