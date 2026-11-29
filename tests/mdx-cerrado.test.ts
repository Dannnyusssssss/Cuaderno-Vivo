// Registro cerrado de componentes MDX: el mapa coincide con la lista y el plugin
// de compilación rechaza todo lo que no sea Markdown o un componente registrado.

import { getContainerRenderer } from '@astrojs/mdx/container-renderer';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import { componentesMdx } from '../src/components/mdx.ts';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import {
  esDestinoDeEnlacePermitido,
  esFuenteDeImagenPermitida,
  esLiteralDeDatos,
  exigirMdxCerrado,
  mdxCerrado,
  revisarArbolMdx,
  soloComentarios,
  type NodoMdx,
} from '../src/integraciones/mdx-cerrado.ts';

describe('registro', () => {
  it('el mapa de componentes tiene exactamente los nombres registrados', () => {
    expect(Object.keys(componentesMdx).sort()).toEqual([...COMPONENTES_MDX].sort());
    for (const componente of Object.values(componentesMdx)) {
      expect(componente).toBeTruthy();
    }
  });
});

describe('plugin', () => {
  it('pide las posiciones (sin ellas no habría número de línea)', () => {
    expect(mdxCerrado.name).toBe('mdx-cerrado');
    expect(mdxCerrado.options.position).toBe(true);
    expect(mdxCerrado.before).toBeTypeOf('function');
  });
});

describe('compilación real (Vite con la configuración del sitio)', () => {
  it('la unidad de prueba completa compila', async () => {
    const modulo = (await import('./fixtures/contenido/unidad-completa.mdx')) as {
      default: unknown;
    };
    expect(modulo.default).toBeTypeOf('function');
  });

  it('pintada con el registro, no emite estilos en línea (CSP) y usa los componentes', async () => {
    const modulo = (await import('./fixtures/contenido/unidad-completa.mdx')) as {
      default: Parameters<AstroContainer['renderToString']>[0];
    };
    const renderers = await loadRenderers([getContainerRenderer()]);
    const contenedor = await AstroContainer.create({ renderers });
    const html = await contenedor.renderToString(modulo.default, {
      props: { components: componentesMdx },
    });
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
    expect(todas.some((e) => e.nombre === 'pre')).toBe(true);
    expect(todas.some((e) => e.nombre === 'mark' && e.atributos.has('data-resaltador'))).toBe(true);
    expect(todas.some((e) => e.atributos.get('role') === 'note')).toBe(true);
    // El comentario {/* … */} no llega al HTML.
    expect(html).not.toContain('Fixture de los tests');
  });

  it('un MDX con usos prohibidos detiene la compilación con el archivo y cada línea', async () => {
    let mensaje = '';
    try {
      await import('./fixtures/mdx/no-permitido.mdx');
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toContain('Contenido MDX no permitido en');
    expect(mensaje).toContain('no-permitido.mdx');
    const esperado = [
      'línea 1: import y export no se permiten',
      'línea 5: La etiqueta HTML <div> no se permite',
      'línea 7: <Desconocido> no está en el registro',
      'línea 9: Las expresiones {…} no se permiten',
      'línea 11: Las expresiones {…} no se permiten',
      'línea 13: Los fragmentos <>…</> no se permiten',
      'línea 15: <NotaAdhesiva> tiene un atributo {...}',
      'línea 17: <NotaAdhesiva> usa el atributo «class»',
      'línea 19: <NotaAdhesiva> usa el atributo «client:load»',
      'línea 21: <NotaAdhesiva giro={…}> solo admite datos literales',
      'línea 23: <NotaAdhesiva giro={…}> solo admite datos literales',
      'línea 25: <NotaAdhesiva.Parte> no está en el registro',
      'línea 27: La etiqueta HTML <span> no se permite',
      'línea 29: <NotaAdhesiva giro={…}> solo admite datos literales',
      'línea 31: El destino del enlace no se permite',
      'línea 33: La imagen debe ser un archivo propio',
      'línea 35: El destino del enlace no se permite',
    ];
    for (const linea of esperado) expect(mensaje).toContain(linea);
    expect(mensaje.match(/línea \d+:/g)).toHaveLength(esperado.length);
  });
});

describe('revisarArbolMdx', () => {
  const elemento = (atributos: readonly unknown[], name = 'NotaAdhesiva'): NodoMdx => ({
    type: 'root',
    children: [{ type: 'mdxJsxFlowElement', name, attributes: atributos, children: [] }],
  });
  const expresion = (value: string) => ({ type: 'mdxJsxAttributeValueExpression', value });

  it('acepta Markdown, texto en atributos y valores {…} que son JSON', () => {
    const arbol = elemento([
      { type: 'mdxJsxAttribute', name: 'giro', value: 'derecha' },
      { type: 'mdxJsxAttribute', name: 'a', value: expresion('2') },
      { type: 'mdxJsxAttribute', name: 'b', value: expresion('-1.5') },
      { type: 'mdxJsxAttribute', name: 'c', value: expresion('"texto"') },
      { type: 'mdxJsxAttribute', name: 'd', value: expresion('[1, 2, 3]') },
      { type: 'mdxJsxAttribute', name: 'e', value: expresion('{ "x": [true, null] }') },
      { type: 'mdxJsxAttribute', name: 'f', value: null },
    ]);
    expect(revisarArbolMdx(arbol)).toEqual([]);
  });

  it('rechaza valores {…} que ejecutan código o cambian prototipos', () => {
    for (const codigo of [
      'algo',
      'f()',
      '`x`',
      "'simple'",
      '[a]',
      '() => 1',
      '{ x: 1 }',
      '{"__proto__": {}}',
    ]) {
      const lista = revisarArbolMdx(
        elemento([{ type: 'mdxJsxAttribute', name: 'a', value: expresion(codigo) }]),
      );
      expect(lista, codigo).toHaveLength(1);
    }
  });

  it('respeta un registro dado', () => {
    expect(revisarArbolMdx(elemento([], 'Otro'), new Set(['Otro']))).toEqual([]);
    expect(revisarArbolMdx(elemento([]), new Set(['Otro']))).toHaveLength(1);
  });

  it('rechaza nodos html sueltos y revisa los hijos de un componente permitido', () => {
    const arbol: NodoMdx = {
      type: 'root',
      children: [
        { type: 'html', value: '<b>x</b>', position: { start: { line: 2 } } },
        {
          type: 'mdxJsxFlowElement',
          name: 'NotaAdhesiva',
          attributes: [],
          children: [
            {
              type: 'mdxJsxTextElement',
              name: 'em',
              attributes: [],
              position: { start: { line: 4 } },
            },
          ],
        },
      ],
    };
    expect(revisarArbolMdx(arbol).map((p) => p.linea)).toEqual([2, 4]);
  });
});

describe('ayudantes', () => {
  it('soloComentarios no deja pasar código entre dos comentarios', () => {
    expect(soloComentarios('/* uno */')).toBe(true);
    expect(soloComentarios(' /* uno */ /* dos */ ')).toBe(true);
    expect(soloComentarios('/* **raro** */')).toBe(true);
    expect(soloComentarios('')).toBe(true);
    expect(soloComentarios('/* a */ x /* b */')).toBe(false);
    expect(soloComentarios('// línea')).toBe(false);
    expect(soloComentarios('/* sin cerrar')).toBe(false);
    expect(soloComentarios(undefined)).toBe(false);
  });

  it('soloComentarios no se cuelga con entradas adversas', () => {
    const inicio = performance.now();
    soloComentarios(`/*${'*'.repeat(50_000)}`);
    soloComentarios(`${'/**/ '.repeat(20_000)}x`);
    expect(performance.now() - inicio).toBeLessThan(500);
  });

  it('esLiteralDeDatos revisa la clave ya decodificada (también con escapes Unicode)', () => {
    // «_» armado con fromCharCode para que el archivo guarde el escape tal cual.
    const escape = `${String.fromCharCode(92)}u005f`;
    expect(esLiteralDeDatos(`{"${escape}_proto__": {"x": 1}}`)).toBe(false);
    expect(esLiteralDeDatos(`[{"a": {"${escape}_proto__": 1}}]`)).toBe(false);
    expect(esLiteralDeDatos(`{"${escape}_otro": 1}`)).toBe(true);
    expect(esLiteralDeDatos('"__proto__"')).toBe(true);
  });

  it('destinos de enlaces: rutas, anclas, https y mailto; nada más', () => {
    for (const url of [
      '/Cuaderno-Vivo/materias/',
      '../otra',
      'pagina#a',
      '#1-3-2',
      'https://example.com',
      'mailto:a@example.com',
    ]) {
      expect(esDestinoDeEnlacePermitido(url), url).toBe(true);
    }
    const tab = String.fromCharCode(9);
    for (const url of [
      ['javascript', 'alert(1)'].join(':'),
      `java${tab}script:x`,
      ' JavaScript:x',
      'data:text/html,x',
      'vbscript:x',
      'http://example.com',
      '//example.com',
      'file:///C:/x',
    ]) {
      expect(esDestinoDeEnlacePermitido(url), url).toBe(false);
    }
  });

  it('fuentes de imágenes: solo archivos propios', () => {
    expect(esFuenteDeImagenPermitida('./figura.svg')).toBe(true);
    expect(esFuenteDeImagenPermitida('/Cuaderno-Vivo/figura.svg')).toBe(true);
    for (const url of [
      'https://example.com/x.png',
      '//example.com/x.png',
      'data:image/png;base64,AA',
      '',
    ]) {
      expect(esFuenteDeImagenPermitida(url), url).toBe(false);
    }
  });

  it('rechaza tipos de nodo fuera de la lista blanca (p. ej. directivas)', () => {
    const arbol: NodoMdx = {
      type: 'root',
      children: [
        {
          type: 'containerDirective',
          name: 'aviso',
          children: [],
          position: { start: { line: 3 } },
        },
      ],
    };
    expect(revisarArbolMdx(arbol)).toEqual([
      {
        linea: 3,
        motivo: 'El tipo de contenido «containerDirective» no está permitido en el contenido.',
      },
    ]);
  });

  it('esLiteralDeDatos', () => {
    expect(esLiteralDeDatos('0')).toBe(true);
    expect(esLiteralDeDatos('alert(1)')).toBe(false);
    expect(esLiteralDeDatos('{"a": {"__proto__": 1}}')).toBe(false);
  });

  it('el plugin informa la ruta del archivo y no lanza si no hay problemas', () => {
    const vacio: NodoMdx = { type: 'root', children: [] };
    expect(() => {
      exigirMdxCerrado(vacio, undefined);
    }).not.toThrow();
    const conDiv: NodoMdx = {
      type: 'root',
      children: [{ type: 'mdxJsxFlowElement', name: 'div' }],
    };
    expect(() => {
      exigirMdxCerrado(conDiv, new URL('file:///C:/x/unidad.mdx'));
    }).toThrow(/unidad\.mdx:\n {2}línea \?: La etiqueta HTML <div>/);
  });
});
