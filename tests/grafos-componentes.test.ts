// Bloques vivos de grafos de la 2.5 (GrafoVivo.astro y ControlesGrafo.astro): el
// paso 0 del primer ejemplo en la cara viva con los controles inactivos, el
// editor «Tu grafo» con el estado del ejemplo (fichas, selectores, contador,
// «Peso» solo con pesos, «Origen» solo si el bloque lo usa), la línea de
// GrafoMatriz.cpp o GrafoLista.cpp de cada paso, el resultado final en la cara
// estática, los enganches que busca la isla, ids que no se repiten y props
// fuera de la lista blanca.

import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import GrafoVivo from '../src/components/GrafoVivo.astro';
import Html from '../src/components/Html.astro';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import { componentesMdx } from '../src/components/mdx.ts';
import { contador, editorDesdeEjemplo, fichaArista } from '../src/lib/editor-grafo.ts';
import { comprobarHtml, html, type ElementoHtml } from '../src/lib/html-datos.ts';
import { lineasDeGrafo } from '../src/lib/lineas-grafos.ts';
import { NOMBRES_LINEA_GRAFO } from '../src/lib/nombres-grafo.ts';
import {
  CON_ORIGEN,
  EJEMPLOS_GRAFO,
  ETIQUETA_GRAFO,
  TIPOS_GRAFO,
  correrEjemplo,
} from '../src/lib/vista-grafo.ts';

const pintar = async (props: Record<string, unknown>): Promise<string> => {
  const contenedor = await AstroContainer.create();
  return contenedor.renderToString(GrafoVivo, { props });
};

const caras = (html: string) => ({
  vivo: html.slice(
    html.indexOf('data-orden-cara="vivo"'),
    html.indexOf('data-orden-cara="estatico"'),
  ),
  estatico: html.slice(html.indexOf('data-orden-cara="estatico"')),
});

const contar = (texto: string, patron: RegExp) => texto.match(patron)?.length ?? 0;

/** Los enganches que busca la isla: uno de cada en la cara viva y ninguno en la estática. */
const ENGANCHES = [
  'data-rec-cuenta',
  'data-rec-mensaje',
  'data-rec-datos',
  'data-rec-error',
  'data-orden-variables',
  'data-orden-codigo',
  'data-orden-lineas',
  'data-grafo-escena',
  'data-grafo-dirigido',
  'data-grafo-contador',
  'data-grafo-vertices',
  'data-grafo-form-vertice',
  'data-grafo-etiqueta',
  'data-grafo-form-arista',
  'data-grafo-desde',
  'data-grafo-hacia',
  'data-grafo-campo-peso',
  'data-grafo-peso',
  'data-grafo-aristas',
  'data-grafo-aviso',
  'data-grafo-error="dirigido"',
  'data-grafo-error="vertice"',
  'data-grafo-error="arista"',
  'data-rec-accion="anterior"',
  'data-rec-accion="siguiente"',
  'data-rec-accion="reproducir"',
];

describe.each(TIPOS_GRAFO)('GrafoVivo %s', (tipo) => {
  const ejemplo = EJEMPLOS_GRAFO[tipo][0];
  if (ejemplo === undefined) throw new Error(tipo);
  const corrida = correrEjemplo(tipo, ejemplo);
  const estado = editorDesdeEjemplo(ejemplo);
  const id = `grafo-${tipo}-prueba-${tipo}`;

  it('enganches, todo inactivo hasta montar, sin estilos en línea e ids únicos', async () => {
    const html = await pintar({ titulo: `Prueba ${tipo}`, tipo });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
    const { vivo, estatico } = caras(html);
    for (const enganche of [...ENGANCHES, ...(CON_ORIGEN[tipo] ? ['data-grafo-origen'] : [])]) {
      expect(vivo.split(enganche).length - 1, enganche).toBe(1);
      expect(estatico, enganche).not.toContain(enganche);
    }
    if (!CON_ORIGEN[tipo]) expect(html).not.toContain('data-grafo-origen');
    expect(contar(vivo, /data-orden-ejemplo="\d+"/g)).toBe(EJEMPLOS_GRAFO[tipo].length);
    const controles = todas.filter((e) => ['button', 'input', 'select'].includes(e.nombre));
    expect(controles.every((c) => c.atributos.get('aria-disabled') === 'true')).toBe(true);
    expect(controles.every((c) => c.atributos.get('tabindex') === '-1')).toBe(true);
    // Un dibujo por cara, con su descripción.
    for (const cara of [vivo, estatico]) {
      expect(contar(cara, /<svg class="grafos__dibujo"/g)).toBe(1);
      expect(contar(cara, /role="img" aria-label="Grafo [^"]+"/g)).toBe(1);
    }
    const ids = todas.flatMap((e) => (e.atributos.has('id') ? [e.atributos.get('id')] : []));
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of ids) expect(x?.startsWith(id)).toBe(true);
    // Cada error y el aviso, anunciados; cada campo describe su error.
    expect(contar(vivo, /class="rec__error"[^>]*aria-live="polite"/g)).toBe(4);
    expect(vivo).toMatch(/data-grafo-aviso aria-live="polite"|aria-live="polite" data-grafo-aviso/);
  });

  it('cabecera, paso 0 y el editor con el estado del primer ejemplo', async () => {
    const html = await pintar({ titulo: `Prueba ${tipo}`, tipo });
    const { vivo } = caras(html);
    expect(html).toContain(`Experimenta · ${ETIQUETA_GRAFO[tipo]}`);
    expect(html).toContain(`data-tipo-grafo="${tipo}"`);
    expect(vivo).toContain(`Paso 0 de ${String(corrida.total)}`);
    expect(vivo).toContain(contador(estado));
    expect(vivo).toContain(`aria-pressed="${String(estado.dirigido)}"`);
    for (const v of estado.vertices) expect(vivo).toContain(`aria-label="Quitar el vértice ${v}"`);
    for (const a of estado.aristas) expect(vivo).toContain(fichaArista(a, estado.dirigido));
    const todas = etiquetas(vivo);
    // «Desde», «Hacia» y «Origen»: una opción por vértice.
    const selectores = CON_ORIGEN[tipo] ? 3 : 2;
    expect(todas.filter((e) => e.nombre === 'select')).toHaveLength(selectores);
    expect(todas.filter((e) => e.nombre === 'option')).toHaveLength(
      selectores * estado.vertices.length,
    );
    // Sin caja de texto libre: solo la etiqueta (3 letras) y el peso (3 cifras).
    const campos = todas.filter((e) => e.nombre === 'input');
    expect(campos).toHaveLength(2);
    for (const c of campos) expect(c.atributos.get('maxlength')).toBe('3');
    // Cada campo con su id (el navegador lo pide para autocompletar y para las etiquetas).
    for (const c of todas.filter((e) => e.nombre === 'input' || e.nombre === 'select'))
      expect(c.atributos.get('id')).toMatch(
        /^grafo-[a-z0-9-]+-(etiqueta|desde|hacia|peso|origen)$/,
      );
    // Sin pesos, el campo «Peso» está oculto (decisión (a) de C1).
    const peso = todas.find((e) => e.atributos.has('data-grafo-campo-peso'));
    expect(peso?.atributos.has('hidden')).toBe(!estado.ponderado);
    // La línea del paso 0 (o el resumen) y una plantilla por nombre del motor más
    // la del resumen, con los números reales de su archivo.
    const { archivo, lineas } = lineasDeGrafo(tipo);
    const inicial = corrida.paso(0).linea;
    const donde = (n: string) => {
      const l = lineas.find((x) => x.nombre === n);
      return `${archivo} · línea ${String(l?.numero)}`;
    };
    const codigo = vivo.slice(vivo.indexOf('data-orden-codigo'), vivo.indexOf('data-orden-lineas'));
    expect(codigo).toContain(
      inicial === null ? `${archivo} · paso de resumen, sin línea nueva` : donde(inicial),
    );
    expect(contar(vivo, /<p data-linea="/g)).toBe(NOMBRES_LINEA_GRAFO[tipo].length + 1);
    for (const l of lineas) {
      expect(vivo).toContain(`data-linea="${l.nombre}"`);
      expect(vivo).toContain(donde(l.nombre));
    }
    expect(vivo).toContain(corrida.paso(0).mensaje.slice(0, 40));
  });

  it('la cara estática: el último paso y su mensaje', async () => {
    const html = await pintar({ titulo: `Prueba ${tipo}`, tipo });
    const { estatico } = caras(html);
    expect(estatico).toContain(`${ejemplo.nombre} · `);
    expect(estatico).toContain(`(paso ${String(corrida.total)})`);
    expect(estatico).toContain(corrida.paso(corrida.total).mensaje.slice(0, 60));
    expect(estatico).not.toContain('<button');
    expect(estatico).not.toContain('<input');
  });
});

describe('GrafoVivo: props', () => {
  it.each([
    { titulo: 'x', tipo: 'prim' },
    { titulo: 'x', tipo: 'bfs', extra: 1 },
    { titulo: '!!!', tipo: 'bfs' },
    { titulo: 'x'.repeat(121), tipo: 'bfs' },
    { titulo: 'x', tipo: 'bfs', esencial: 'si' },
  ])('rechaza %j', async (props) => {
    await expect(pintar(props)).rejects.toThrow();
  });

  it('está en la lista cerrada del MDX', () => {
    expect(COMPONENTES_MDX).toContain('GrafoVivo');
    expect(componentesMdx.GrafoVivo).toBe(GrafoVivo);
  });

  it('dos bloques del mismo tipo con distinto título no comparten ids', async () => {
    const a = await pintar({ titulo: 'Uno', tipo: 'dijkstra' });
    const b = await pintar({ titulo: 'Dos', tipo: 'dijkstra' });
    const ids = [...etiquetas(a), ...etiquetas(b)].flatMap((e) =>
      e.atributos.has('id') ? [e.atributos.get('id')] : [],
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});

// Las listas blancas del HTML descrito como datos: lo mismo rechaza html() al
// armarlo que Html.astro al pintarlo (la isla usa el mismo comprobarHtml).
describe('listas blancas de html-datos', () => {
  it('rechaza etiquetas y atributos fuera de la lista', () => {
    for (const etiqueta of ['script', 'img', 'a', 'style', 'iframe', 'form', 'svg', 'SPAN'])
      expect(() => {
        comprobarHtml(etiqueta, {});
      }, etiqueta).toThrow(/etiqueta/);
    for (const nombre of ['onclick', 'onload', 'style', 'href', 'src', 'srcdoc', 'data-x', 'CLASS'])
      expect(() => {
        comprobarHtml('span', { [nombre]: 'x' });
      }, nombre).toThrow(/atributo/);
    expect(() => {
      comprobarHtml('td', { class: 'a', 'data-marca': 'ya', scope: 'col' });
    }).not.toThrow();
  });

  it('html() calla los atributos undefined y los hijos null', () => {
    const el = html('p', { class: 'a', id: undefined }, [null, html('b', {}, [], 'x')], 't');
    expect(el.atributos).toEqual({ class: 'a' });
    expect(el.hijos).toHaveLength(1);
  });

  it('Html.astro lanza con un objeto armado a mano fuera de la lista, también en un hijo', async () => {
    const contenedor = await AstroContainer.create();
    const malo = {
      etiqueta: 'span',
      atributos: { onclick: 'alert(1)' },
    } as unknown as ElementoHtml;
    await expect(contenedor.renderToString(Html, { props: { el: malo } })).rejects.toThrow(
      /atributo/,
    );
    const hijo = {
      etiqueta: 'script',
      atributos: {},
      texto: 'alert(1)',
    } as unknown as ElementoHtml;
    const padre: ElementoHtml = { etiqueta: 'div', atributos: {}, hijos: [hijo] };
    await expect(contenedor.renderToString(Html, { props: { el: padre } })).rejects.toThrow(
      /etiqueta/,
    );
  });

  it('Html.astro escapa el texto', async () => {
    const contenedor = await AstroContainer.create();
    const salida = await contenedor.renderToString(Html, {
      props: { el: html('span', {}, [], '<img src=x onerror=alert(1)>') },
    });
    expect(salida).not.toContain('<img');
    expect(salida).toContain('&lt;img');
  });
});
