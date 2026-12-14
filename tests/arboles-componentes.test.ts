// Bloques vivos de la 2.4 (ArbolBinario.astro y ArbolMultivia.astro): el paso 0
// del primer ejemplo en la cara viva con los controles inactivos, la línea del
// .cpp bajo el mensaje (con la plantilla de resumen; el B+ sin línea), el árbol
// final en la cara estática, los enganches que busca la isla, ids que no se
// repiten y props fuera de la lista blanca rechazadas.

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import ArbolBinario from '../src/components/ArbolBinario.astro';
import ArbolMultivia from '../src/components/ArbolMultivia.astro';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import { ORDENES_ARBOL_B } from '../src/engines/arbol-b.ts';
import { lineasDeArbol } from '../src/lib/lineas-arboles.ts';
import {
  EJEMPLOS_BINARIO,
  EJEMPLOS_MULTIVIA,
  NOMBRES_LINEA,
  OPERACIONES_FORMULARIO,
  TIPOS_BINARIO,
  TIPOS_MULTIVIA,
  pasosBinario,
  pasosMultivia,
} from '../src/lib/vista-arbol.ts';

const pintar = async (
  componente: Parameters<AstroContainer['renderToString']>[0],
  props: Record<string, unknown>,
): Promise<string> => {
  const contenedor = await AstroContainer.create();
  return contenedor.renderToString(componente, { props });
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
  'data-rec-entrada',
  'data-rec-datos',
  'data-rec-error',
  'data-orden-variables',
  'data-orden-aviso',
  'data-arboles-lienzo="ancho"',
  'data-arboles-lienzo="estrecho"',
  'data-rec-accion="anterior"',
  'data-rec-accion="siguiente"',
  'data-rec-accion="reproducir"',
];

function comprobarComun(html: string, propios: readonly string[], ejemplos: number): void {
  const todas = etiquetas(html);
  expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
  const { vivo, estatico } = caras(html);
  for (const enganche of [...ENGANCHES, ...propios]) {
    expect(vivo.split(enganche).length - 1, enganche).toBe(1);
    expect(estatico, enganche).not.toContain(enganche);
  }
  expect(contar(vivo, /data-orden-ejemplo="\d+"/g)).toBe(ejemplos);
  // Todo inactivo hasta montar: botones, campos y selectores.
  const controles = todas.filter((e) => ['button', 'input', 'select'].includes(e.nombre));
  expect(controles.every((c) => c.atributos.get('aria-disabled') === 'true')).toBe(true);
  expect(controles.every((c) => c.atributos.get('tabindex') === '-1')).toBe(true);
  // Dos dibujos por cara (el CSS muestra uno), con su descripción.
  for (const cara of [vivo, estatico]) {
    expect(contar(cara, /<svg class="arboles__dibujo"/g)).toBe(2);
    expect(contar(cara, /role="img" aria-label="[^"]+"/g)).toBe(2);
  }
  // Ningún id se repite en el bloque (las puntas de flecha del B+ incluidas).
  const ids = todas.flatMap((e) => (e.atributos.has('id') ? [e.atributos.get('id')] : []));
  expect(new Set(ids).size).toBe(ids.length);
}

describe('ArbolBinario', () => {
  it.each(TIPOS_BINARIO)(
    '%s: paso 0 del primer ejemplo, operación y clave, línea del .cpp y árbol final',
    async (tipo) => {
      const html = await pintar(ArbolBinario, { titulo: `Prueba ${tipo}`, tipo });
      const ejemplos = EJEMPLOS_BINARIO[tipo];
      comprobarComun(
        html,
        ['data-orden-codigo', 'data-orden-lineas', 'data-orden-operacion', 'data-orden-buscado'],
        ejemplos.length,
      );
      const id = `abin-${tipo}-prueba-${tipo}`;
      const ejemplo = ejemplos[0];
      const pasos = pasosBinario(tipo, ejemplo?.claves, ejemplo?.operaciones);
      const { vivo, estatico } = caras(html);
      expect(html).toContain('Experimenta · Árbol binario de búsqueda');
      expect(html).toContain(`data-tipo-arbol="${tipo}"`);
      expect(vivo).toContain(`Paso 0 de ${String(pasos.length - 1)}`);
      expect(vivo).toContain('hasta 12 claves de 0 a 99');
      expect(vivo).toContain(`value="${(ejemplo?.claves ?? []).join(' ')}"`);
      expect(vivo).toMatch(new RegExp(`<label[^>]*for="${id}-operacion"[^>]*>\\s*Operación\\s*<`));
      expect(vivo).toMatch(new RegExp(`<label[^>]*for="${id}-buscado"[^>]*>\\s*Clave\\s*<`));
      const todas = etiquetas(html);
      const opciones = todas.filter((e) => e.nombre === 'option');
      expect(opciones.map((o) => o.atributos.get('value'))).toEqual(
        OPERACIONES_FORMULARIO.map((o) => o.valor),
      );
      const campos = todas.filter((e) => e.nombre === 'input');
      expect(campos).toHaveLength(2);
      for (const c of campos) {
        expect(c.atributos.get('inputmode')).toBe('numeric');
        expect(c.atributos.get('aria-describedby')).toBe(`${id}-error ${id}-aviso`);
      }
      // El paso 0 es un resumen: la línea dice que no corre una nueva.
      expect(pasos[0]?.linea).toBeNull();
      const archivo = tipo === 'abb' ? 'ABB.cpp' : 'AVL.cpp';
      expect(vivo).toContain(`${archivo} · paso de resumen, sin línea nueva`);
      // Una plantilla por nombre del motor y la del resumen, con sus números reales.
      expect(contar(vivo, /<p data-linea="/g)).toBe(NOMBRES_LINEA[tipo].length + 1);
      for (const l of lineasDeArbol(tipo)) {
        expect(vivo).toContain(`data-linea="${l.nombre}"`);
        expect(vivo).toContain(`${archivo} · línea ${String(l.numero)}`);
      }
      // Paso 0: el árbol vacío con el hueco del primero en la raíz.
      expect(vivo).toContain('data-estado="hueco"');
      // Estática: el árbol final con todas sus claves y el último mensaje.
      expect(estatico).toContain(`Al terminar: ${String(pasos.length - 1)} pasos`);
      expect(estatico).toContain(pasos.at(-1)?.mensaje ?? 'x');
      for (const k of ejemplo?.claves ?? []) {
        expect(contar(estatico, new RegExp(`>\\s*${String(k)}\\s*</text>`, 'g'))).toBe(2);
      }
      expect(estatico).not.toContain('data-estado="hueco"');
    },
  );

  it('el AVL dibuja el factor de equilibrio; el ABB no', async () => {
    const avl = await pintar(ArbolBinario, { titulo: 'a', tipo: 'avl' });
    const abb = await pintar(ArbolBinario, { titulo: 'b', tipo: 'abb' });
    expect(caras(avl).estatico).toContain('class="arboles__fe"');
    expect(abb).not.toContain('class="arboles__fe"');
  });

  it.each([
    { titulo: 'x', tipo: 'rojinegro' },
    { titulo: 'x', tipo: 'ABB' },
    { titulo: 'x' },
    { titulo: '', tipo: 'abb' },
    { titulo: '¡¡¡!!!', tipo: 'avl' },
    { titulo: 'x', tipo: 'abb', claves: [1, 2] },
    { titulo: 'x', tipo: 'avl', esencial: 'si' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(ArbolBinario, props)).rejects.toThrow();
  });
});

describe('ArbolMultivia', () => {
  it.each(TIPOS_MULTIVIA)(
    '%s: paso 0 del primer ejemplo, orden m, línea (solo el B) y árbol final',
    async (tipo) => {
      const html = await pintar(ArbolMultivia, { titulo: `Prueba ${tipo}`, tipo });
      const ejemplos = EJEMPLOS_MULTIVIA[tipo];
      const conCodigo = tipo === 'b';
      comprobarComun(
        html,
        ['data-orden-tamano', ...(conCodigo ? ['data-orden-codigo', 'data-orden-lineas'] : [])],
        ejemplos.length,
      );
      const id = `arbolm-${tipo}-prueba-${tipo}`;
      const ejemplo = ejemplos[0];
      const pasos = pasosMultivia(tipo, ejemplo?.m, ejemplo?.claves, ejemplo?.operaciones);
      const { vivo, estatico } = caras(html);
      expect(html).toContain('Experimenta · Árbol B y B+');
      expect(html).toContain(`data-id="${id}"`);
      expect(vivo).toContain(`Paso 0 de ${String(pasos.length - 1)}`);
      expect(vivo).toMatch(new RegExp(`<label[^>]*for="${id}-tamano"[^>]*>\\s*Orden m\\s*<`));
      const todas = etiquetas(html);
      const opciones = todas.filter((e) => e.nombre === 'option');
      expect(opciones.map((o) => o.atributos.get('value'))).toEqual(ORDENES_ARBOL_B.map(String));
      expect(
        opciones.filter((o) => o.atributos.has('selected')).map((o) => o.atributos.get('value')),
      ).toEqual([String(ejemplo?.m)]);
      expect(todas.filter((e) => e.nombre === 'input')).toHaveLength(1);
      expect(vivo).toContain(`m = ${String(ejemplo?.m)} · máx. 2 claves · mín. 1`);
      if (conCodigo) {
        expect(vivo).toContain('ArbolB.cpp · paso de resumen, sin línea nueva');
        expect(contar(vivo, /<p data-linea="/g)).toBe(NOMBRES_LINEA.b.length + 1);
      } else {
        expect(html).not.toContain('data-orden-codigo');
        expect(html).not.toContain('ArbolB.cpp');
        expect(vivo).toContain('hojas mín. 1');
        // Las hojas enlazadas: una flecha con su punta en cada dibujo final.
        expect(contar(estatico, /class="arboles__enlace"/g)).toBeGreaterThan(0);
        expect(contar(estatico, /data-guia/g)).toBeGreaterThan(0);
      }
      expect(estatico).toContain(`Al terminar: ${String(pasos.length - 1)} pasos · m = 3`);
      expect(estatico).toContain(pasos.at(-1)?.mensaje ?? 'x');
    },
  );

  it.each([
    { titulo: 'x', tipo: 'b*' },
    { titulo: 'x', tipo: 'B' },
    { titulo: 'x' },
    { titulo: 'x', tipo: 'b', m: 5 },
    { titulo: '...', tipo: 'bmas' },
  ])('rechaza props fuera de la lista blanca (%o)', async (props) => {
    await expect(pintar(ArbolMultivia, props)).rejects.toThrow();
  });
});

describe('árboles: la isla pinta lo mismo que el build', () => {
  const binaria = readFileSync('src/islands/arbol-binario.ts', 'utf8');
  const multivia = readFileSync('src/islands/arbol-multivia.ts', 'utf8');
  const escena = readFileSync('src/components/EscenaArbol.astro', 'utf8');
  const svgIsla = readFileSync('src/islands/svg.ts', 'utf8');

  it('los dos lados arman el dibujo con las mismas funciones de vista-arbol.ts', () => {
    expect(readFileSync('src/components/ArbolBinario.astro', 'utf8')).toContain(
      'svgBinario(inicio, marco, MEDIDAS_ANCHO)',
    );
    expect(binaria).toContain('svgBinario(vista, corrida.marco, MEDIDAS_ANCHO)');
    expect(binaria).toContain('svgBinario(vista, corrida.marco, MEDIDAS_ESTRECHO)');
    expect(multivia).toContain("svgMultivia(paso, 'arriba', corrida.marco");
    expect(multivia).toContain("svgMultivia(paso, 'lado', corrida.marco");
    expect(escena).toContain("data-arboles-lienzo={viva ? 'ancho' : undefined}");
    expect(escena).toContain("data-arboles-lienzo={viva ? 'estrecho' : undefined}");
  });

  it('la isla pinta con createElementNS, setAttribute y textContent, y revisa las listas blancas', () => {
    expect(svgIsla).toContain('document.createElementNS(NS, el.etiqueta)');
    expect(svgIsla).toContain('ATRIBUTOS_SVG.has(nombre)');
    expect(svgIsla).toContain('nodo.textContent = el.texto');
    for (const texto of [binaria, multivia, svgIsla]) {
      expect(texto).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML/);
    }
  });

  it('el id de las puntas de flecha que usa la isla es el del build', () => {
    expect(readFileSync('src/components/ArbolMultivia.astro', 'utf8')).toContain(
      '`${id}-${cara}-${modo}-punta`',
    );
    expect(multivia).toContain('`${id}-vivo-${modo}-punta`');
  });
});

describe('registro', () => {
  it('no chocan con el árbol de llamadas de la 1.2 (su script toma todo [data-arbol] y usa clases arbol__)', async () => {
    for (const html of [
      await pintar(ArbolBinario, { titulo: 'a', tipo: 'abb' }),
      await pintar(ArbolMultivia, { titulo: 'b', tipo: 'bmas' }),
    ]) {
      const todas = etiquetas(html);
      expect(todas.filter((e) => e.atributos.has('data-arbol'))).toEqual([]);
      expect(html).not.toMatch(/class="[^"]*\barbol__/);
    }
  });

  it('los dos están en el MDX cerrado y ninguno se llama como su clase de C++', () => {
    expect(COMPONENTES_MDX).toContain('ArbolBinario');
    expect(COMPONENTES_MDX).toContain('ArbolMultivia');
    for (const clase of ['ABB', 'AVL', 'ArbolB', 'NodoArbol', 'NodoAVL', 'NodoB']) {
      expect(COMPONENTES_MDX as readonly string[]).not.toContain(clase);
    }
  });

  it('arboles.css solo pinta estados que existen', () => {
    const hoja = readFileSync('src/styles/arboles.css', 'utf8');
    const estados = [...hoja.matchAll(/data-estado='([a-z]+)'/g)].map((m) => m[1]);
    expect(new Set(estados)).toEqual(
      new Set(['camino', 'nueva', 'hueco', 'actual', 'encontrado', 'problema']),
    );
  });
});
