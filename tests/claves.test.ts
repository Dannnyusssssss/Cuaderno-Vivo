// Claves y bloques críticos (interruptor «Resaltar claves», Hito 3.1 E): revisión
// del marcado en el build, la lista «Claves de este subtema» que se genera y los
// componentes <Clave> y <Critico>.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getContainerRenderer } from '@astrojs/mdx/container-renderer';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { beforeAll, describe, expect, it } from 'vitest';
import { etiquetas } from '../scripts/lib/dist.ts';
import Clave from '../src/components/Clave.astro';
import Critico from '../src/components/Critico.astro';
import { componentesMdx } from '../src/components/mdx.ts';
import { COMPONENTES_MDX } from '../src/config/mdx.ts';
import { clavesSubtema } from '../src/integraciones/claves-subtema.ts';
import {
  TITULO_LISTA_CLAVES,
  TOPES_CLAVES,
  copiarTermino,
  listaDeClaves,
  normalizarTermino,
  revisarClaves,
  type NodoClaves,
} from '../src/lib/claves.ts';

type Componente = Parameters<AstroContainer['renderToString']>[0];

let contenedor: AstroContainer;
beforeAll(async () => {
  const renderers = await loadRenderers([getContainerRenderer()]);
  contenedor = await AstroContainer.create({ renderers });
});

// --- Árboles mdast de prueba ---
const texto = (value: string): NodoClaves => ({ type: 'text', value });
const titulo = (depth: number, value: string, linea = 1): NodoClaves => ({
  type: 'heading',
  depth,
  children: [texto(value)],
  position: { start: { line: linea } },
});
const clave = (termino: string, significa: unknown = 'Significado.', linea = 1): NodoClaves => ({
  type: 'mdxJsxTextElement',
  name: 'Clave',
  attributes: [{ type: 'mdxJsxAttribute', name: 'significa', value: significa }],
  children: [texto(termino)],
  position: { start: { line: linea } },
});
const parrafo = (...hijos: NodoClaves[]): NodoClaves => ({ type: 'paragraph', children: hijos });
const critico = (linea = 1): NodoClaves => ({
  type: 'mdxJsxFlowElement',
  name: 'Critico',
  attributes: [],
  children: [parrafo(texto('Importante.'))],
  position: { start: { line: linea } },
});
const raiz = (...hijos: NodoClaves[]): NodoClaves => ({ type: 'root', children: hijos });

describe('registro y plugin', () => {
  it('Clave y Critico están en el registro cerrado de MDX', () => {
    expect(COMPONENTES_MDX).toContain('Clave');
    expect(COMPONENTES_MDX).toContain('Critico');
    expect(componentesMdx.Clave).toBe(Clave);
    expect(componentesMdx.Critico).toBe(Critico);
  });

  it('el plugin pide las posiciones y corre antes de los visitantes', () => {
    expect(clavesSubtema.name).toBe('claves-subtema');
    expect(clavesSubtema.options.position).toBe(true);
    expect(clavesSubtema.before).toBeTypeOf('function');
  });

  it('va después del registro cerrado en la configuración', () => {
    const config = readFileSync('astro.config.mjs', 'utf8');
    expect(config).toMatch(/mdastPlugins:\s*\[mdxCerrado,\s*clavesSubtema\]/);
  });
});

describe('revisarClaves: subtemas', () => {
  it('reúne las claves por subtema y dice antes de qué nodo va cada lista', () => {
    const r = revisarClaves(
      raiz(
        titulo(2, '0.3 Punteros'),
        parrafo(texto('Un '), clave('puntero'), texto('.')),
        titulo(3, 'Aritmética'),
        parrafo(clave('desplazamiento')),
        titulo(2, '0.4 Memoria'),
        parrafo(texto('Sin claves.')),
        titulo(2, '0.5 Clases'),
        parrafo(clave('objeto')),
      ),
    );
    expect(r.problemas).toEqual([]);
    expect(r.hayMarcas).toBe(true);
    expect(r.secciones.map((s) => [s.ancla, s.antesDe, s.claves.map((c) => c.texto)])).toEqual([
      ['0-3', 4, ['puntero', 'desplazamiento']],
      ['0-5', null, ['objeto']],
    ]);
  });

  it('un h3 con número abre otro subtema; un h2 sin número cierra el actual', () => {
    const r = revisarClaves(
      raiz(
        titulo(2, '1.3 Listas'),
        parrafo(clave('nodo')),
        titulo(3, '1.3.1 Simples'),
        parrafo(clave('cabeza')),
        titulo(2, 'Ejercicio'),
        parrafo(clave('fuera', 'Algo.', 9)),
      ),
    );
    expect(r.secciones.map((s) => [s.ancla, s.antesDe])).toEqual([
      ['1-3', 2],
      ['1-3-1', 4],
    ]);
    expect(r.problemas).toEqual([
      { linea: 9, motivo: expect.stringContaining('fuera de un subtema') as unknown },
    ]);
  });

  it('un bloque crítico solo, sin claves, no genera lista pero cuenta como marca', () => {
    const r = revisarClaves(raiz(titulo(2, '0.1 Compilar'), critico()));
    expect(r.problemas).toEqual([]);
    expect(r.secciones).toEqual([]);
    expect(r.hayMarcas).toBe(true);
  });

  it('sin claves ni críticos no hay marcas', () => {
    const r = revisarClaves(raiz(titulo(2, '0.1 Compilar'), parrafo(texto('Texto.'))));
    expect(r).toEqual({ problemas: [], secciones: [], hayMarcas: false });
  });
});

describe('revisarClaves: topes', () => {
  it(`más de ${String(TOPES_CLAVES.clavesPorSubtema)} claves en un subtema detienen el build`, () => {
    const claves = Array.from({ length: TOPES_CLAVES.clavesPorSubtema + 1 }, (_, i) =>
      parrafo(clave(`término ${String(i)}`)),
    );
    const justo = claves.slice(0, TOPES_CLAVES.clavesPorSubtema);
    expect(revisarClaves(raiz(titulo(2, '0.3 Punteros'), ...justo)).problemas).toEqual([]);
    const r = revisarClaves(raiz(titulo(2, '0.3 Punteros', 4), ...claves));
    expect(r.problemas).toHaveLength(1);
    expect(r.problemas[0]?.linea).toBe(4);
    expect(r.problemas[0]?.motivo).toContain('si todo es clave, nada destaca');
  });

  it(`más de ${String(TOPES_CLAVES.criticosPorSubtema)} bloques críticos en un subtema detienen el build`, () => {
    const criticos = Array.from({ length: TOPES_CLAVES.criticosPorSubtema + 1 }, () => critico());
    expect(revisarClaves(raiz(titulo(2, '0.3 Punteros'), ...criticos.slice(1))).problemas).toEqual(
      [],
    );
    const r = revisarClaves(raiz(titulo(2, '0.3 Punteros'), ...criticos));
    expect(r.problemas.map((p) => p.motivo)).toEqual([expect.stringContaining('<Critico>')]);
  });

  it('el término y «significa» tienen tope y no admiten caracteres de control', () => {
    const casos: [NodoClaves, string][] = [
      [clave('t'.repeat(TOPES_CLAVES.termino + 1)), 'caracteres (máximo'],
      [clave('término', 's'.repeat(TOPES_CLAVES.significa + 1)), 'caracteres (máximo'],
      [clave('término', '   '), 'vacío'],
      [clave('   '), 'vacío'],
      [clave('término', 'con\u0007control'), 'caracteres de control'],
      [clave('término', 3), 'texto entre comillas'],
    ];
    for (const [nodo, motivo] of casos) {
      const r = revisarClaves(raiz(titulo(2, '0.3 Punteros'), parrafo(nodo)));
      expect(r.problemas.map((p) => p.motivo).join(' | '), motivo).toContain(motivo);
    }
    const justo = revisarClaves(
      raiz(
        titulo(2, '0.3 Punteros'),
        parrafo(clave('t'.repeat(TOPES_CLAVES.termino), 's'.repeat(TOPES_CLAVES.significa))),
      ),
    );
    expect(justo.problemas).toEqual([]);
  });

  it('una clave repetida en el mismo subtema se rechaza (sin mayúsculas ni espacios de más)', () => {
    const r = revisarClaves(
      raiz(titulo(2, '0.3 Punteros'), parrafo(clave('Puntero nulo'), clave(' puntero   NULO '))),
    );
    expect(r.problemas.map((p) => p.motivo)).toEqual([
      expect.stringContaining('ya es clave en 0.3'),
    ]);
    // En otro subtema, la misma clave sí vale.
    const otra = revisarClaves(
      raiz(
        titulo(2, '0.3 Punteros'),
        parrafo(clave('puntero')),
        titulo(2, '0.4 Memoria'),
        parrafo(clave('puntero')),
      ),
    );
    expect(otra.problemas).toEqual([]);
  });
});

describe('revisarClaves: más casos', () => {
  it('rechaza atributos {...} y «significa» repetido', () => {
    const conSpread: NodoClaves = {
      type: 'mdxJsxTextElement',
      name: 'Clave',
      attributes: [
        { type: 'mdxJsxAttribute', name: 'significa', value: 'Algo.' },
        { type: 'mdxJsxExpressionAttribute', value: '...props' },
      ],
      children: [texto('término')],
    };
    const repetido: NodoClaves = {
      type: 'mdxJsxTextElement',
      name: 'Clave',
      attributes: [
        { type: 'mdxJsxAttribute', name: 'significa', value: 'Uno.' },
        { type: 'mdxJsxAttribute', name: 'significa', value: 'Dos.' },
      ],
      children: [texto('otro')],
    };
    const r = revisarClaves(raiz(titulo(2, '0.3 Punteros'), parrafo(conSpread), parrafo(repetido)));
    expect(r.problemas.map((p) => p.motivo)).toEqual([
      expect.stringContaining('sobra «{…}»'),
      expect.stringContaining('repite «significa»'),
    ]);
  });

  it('admite una clave dentro de un bloque crítico y cuenta ambos', () => {
    const conClave: NodoClaves = { ...critico(), children: [parrafo(clave('nulo'))] };
    const r = revisarClaves(raiz(titulo(2, '0.3 Punteros'), conClave));
    expect(r.problemas).toEqual([]);
    expect(r.secciones[0]?.claves.map((c) => c.texto)).toEqual(['nulo']);
  });

  it('un h4 no cambia de subtema; un h1 lo cierra', () => {
    const r = revisarClaves(
      raiz(
        titulo(2, '0.3 Punteros'),
        titulo(4, 'Detalle'),
        parrafo(clave('dentro')),
        titulo(1, 'Otra cosa'),
        parrafo(clave('fuera', 'Algo.', 7)),
      ),
    );
    expect(r.secciones.map((s) => [s.ancla, s.antesDe, s.claves.length])).toEqual([['0-3', 3, 1]]);
    expect(r.problemas.map((p) => p.linea)).toEqual([7]);
  });
});

describe('ayudantes', () => {
  it('normalizarTermino quita mayúsculas y espacios de más', () => {
    expect(normalizarTermino('  Puntero   NULO ')).toBe('puntero nulo');
  });

  it('copiarTermino admite texto, código y énfasis; nada más', () => {
    expect(
      copiarTermino([
        texto('el '),
        { type: 'inlineCode', value: '&x' },
        { type: 'emphasis', children: [texto('sí')] },
      ]),
    ).toEqual([
      { type: 'text', value: 'el ' },
      { type: 'inlineCode', value: '&x' },
      { type: 'emphasis', children: [{ type: 'text', value: 'sí' }] },
    ]);
    expect(copiarTermino([{ type: 'strong', children: [texto('x')] }])).toBeNull();
    expect(
      copiarTermino([
        { type: 'emphasis', children: [{ type: 'emphasis', children: [texto('x')] }] },
      ]),
    ).toBeNull();
    expect(copiarTermino([{ type: 'link', children: [texto('x')] }])).toBeNull();
    expect(copiarTermino([{ type: 'mdxJsxTextElement', name: 'Resaltador' }])).toBeNull();
  });

  it('listaDeClaves arma la lista con título, términos y significados', () => {
    const lista = listaDeClaves([
      { texto: 'a', termino: [{ type: 'text', value: 'a' }], significa: 'Uno.' },
    ]);
    expect(lista.data).toEqual({
      hName: 'div',
      hProperties: { className: ['claves-subtema'], dataEsencial: '', dataClavesSubtema: '' },
    });
    expect(lista.children?.[0]?.children).toEqual([{ type: 'text', value: TITULO_LISTA_CLAVES }]);
    expect(lista.children?.[1]?.children?.map((n) => n.data?.hName)).toEqual(['dt', 'dd']);
  });
});

describe('compilación real (Vite con la configuración del sitio)', () => {
  async function pintarFixture(): Promise<string> {
    const modulo = (await import('./fixtures/mdx/claves.mdx')) as { default: Componente };
    return contenedor.renderToString(modulo.default, { props: { components: componentesMdx } });
  }

  it('añade una lista al final de cada subtema con claves, en orden y visible en Esencial', async () => {
    const html = await pintarFixture();
    const listas = etiquetas(html).filter((e) => e.atributos.has('data-claves-subtema'));
    expect(listas).toHaveLength(2);
    for (const lista of listas) {
      expect(lista.nombre).toBe('div');
      expect(lista.atributos.get('class')).toBe('claves-subtema');
      expect(lista.atributos.has('data-esencial')).toBe(true);
    }
    // La primera lista cierra 1.1: va antes del título de 1.2; la segunda, al final.
    const primera = html.indexOf('data-claves-subtema');
    expect(primera).toBeGreaterThan(html.indexOf('desreferencia'));
    expect(primera).toBeLessThan(html.indexOf('1.2 Segundo subtema'));
    expect(html.lastIndexOf('data-claves-subtema')).toBeGreaterThan(
      html.indexOf('1.3 Tercer subtema'),
    );
    expect(html.match(new RegExp(TITULO_LISTA_CLAVES, 'g'))).toHaveLength(2);
  });

  it('repite cada término con su formato y su significado escapado', async () => {
    const html = await pintarFixture();
    const inicio = html.indexOf('data-claves-subtema');
    const primeraLista = html.slice(inicio, html.indexOf('</dl>', inicio));
    expect(primeraLista).toContain('<dt>puntero</dt>');
    expect(primeraLista).toContain('<dd>Variable que guarda una dirección.</dd>');
    expect(primeraLista).toContain('<dt><code>&amp;x</code></dt>');
    expect(primeraLista).toContain('<dt><em>desreferencia</em></dt>');
    // El texto de «significa» es texto: el HTML que trae no se interpreta.
    expect(primeraLista).toContain('&amp; &lt;b&gt;sin&lt;/b&gt; HTML.');
    expect(etiquetas(html).filter((e) => e.nombre === 'b')).toEqual([]);
  });

  it('pinta las claves en su sitio y el bloque crítico con su etiqueta escrita', async () => {
    const html = await pintarFixture();
    const todas = etiquetas(html);
    expect(todas.filter((e) => e.atributos.has('data-clave'))).toHaveLength(4);
    expect(todas.filter((e) => e.atributos.has('data-clave')).map((e) => e.nombre)).toEqual([
      'strong',
      'strong',
      'strong',
      'strong',
    ]);
    const criticos = todas.filter((e) => e.atributos.has('data-critico'));
    expect(criticos).toHaveLength(1);
    expect(criticos[0]?.atributos.get('role')).toBe('note');
    expect(criticos[0]?.atributos.has('data-esencial')).toBe(true);
    expect(html).toContain('<p class="critico__etiqueta">Crítico</p>');
    expect(todas.filter((e) => e.atributos.has('style'))).toEqual([]);
  });

  it('un MDX con claves o críticos mal puestos detiene la compilación con cada línea', async () => {
    let mensaje = '';
    try {
      await import('./fixtures/mdx/claves-no-validas.mdx');
    } catch (error) {
      mensaje = error instanceof Error ? error.message : String(error);
    }
    expect(mensaje).toContain('Claves o bloques críticos no válidos en');
    expect(mensaje).toContain('claves-no-validas.mdx');
    const esperado = [
      'línea 1: <Clave> «suelta» está fuera de un subtema',
      'línea 5: <Clave> necesita «significa»',
      'línea 7: <Clave> solo admite «significa» (sobra «otro»)',
      'línea 9: <Clave> solo admite texto',
      'línea 11: <Clave> no va dentro de un enlace',
      'línea 13: <Clave> va dentro de una frase',
      'línea 15: <Clave> «puntero» ya es clave en 2.1',
      'línea 17: <Critico> va en su propio bloque',
      'línea 19: <Critico> está vacío',
      'línea 21: <Critico> no admite atributos (sobra «nivel»)',
      'línea 29: <Critico> no va en una nota',
      'línea 37: <Clave> no va dentro de <Resaltador>',
      'línea 39: <Clave> no va en un título',
      'línea 41: <Clave>: «significa» tiene 201 caracteres',
      'línea 43: <Clave>: el término tiene 61 caracteres',
      'línea 45: <Clave significa> debe ser un texto entre comillas',
      // El tope cuenta también los críticos mal puestos: en 2.1 hay cuatro.
      'línea 3: El subtema 2.1 tiene 4 bloques <Critico> (máximo 2)',
      'línea 49: <Clave> «fuera» está fuera de un subtema',
    ];
    for (const linea of esperado) expect(mensaje).toContain(linea);
    expect(mensaje.match(/línea \d+:/g)).toHaveLength(esperado.length);
  });
});

describe('componentes', () => {
  const pintar = (c: Componente, props: Record<string, unknown>, slot?: string) =>
    contenedor.renderToString(
      c,
      slot === undefined ? { props } : { props, slots: { default: slot } },
    );

  it('Clave: <strong> con data-clave y sin espacios añadidos', async () => {
    const html = await pintar(Clave, { significa: 'Algo.' }, 'puntero');
    expect(html).toMatch(/<strong class="clave" data-clave[^>]*>puntero<\/strong>/);
  });

  it('Critico: nota con la etiqueta «Crítico», visible en Esencial', async () => {
    const html = await pintar(Critico, {}, '<p>Importante.</p>');
    expect(html).toMatch(/<div class="critico" role="note" data-critico data-esencial/);
    expect(html).toContain('Crítico');
  });

  it.each([
    ['Clave sin significa', Clave, {}, 'x', /«significa»: debe ser un texto/],
    [
      'Clave con prop de más',
      Clave,
      { significa: 'Algo.', otra: 1 },
      'x',
      /prop desconocida «otra»/,
    ],
    ['Clave con significa largo', Clave, { significa: 's'.repeat(201) }, 'x', /más de 200/],
    ['Clave sin término', Clave, { significa: 'Algo.' }, undefined, /falta el término/],
    ['Critico con prop', Critico, { nivel: 'alto' }, '<p>x</p>', /prop desconocida «nivel»/],
    ['Critico vacío', Critico, {}, undefined, /Critico: está vacío/],
  ])('%s detiene el build', async (_, componente, props, slot, mensaje) => {
    await expect(pintar(componente, props, slot)).rejects.toThrow(mensaje);
  });
});

describe('hoja claves.css', () => {
  const css = readFileSync('src/styles/claves.css', 'utf8');

  it('atenúa con `muted-paper`, nunca con opacidad', () => {
    expect(css).toContain('color: var(--color-muted-paper)');
    expect(css).not.toMatch(/opacity|filter:/);
  });

  it('no atenúa lo que va sobre otro fondo ni lo que tiene que destacar', () => {
    // La regla del atenuado y la de impresión llevan las mismas exclusiones.
    const reglas = [...css.matchAll(/:not\(\s*:is\(([^)]*)\) \*,\s*([^)]*)\)/g)];
    expect(reglas).toHaveLength(2);
    for (const [, dentro = '', aparte = ''] of reglas) {
      for (const clase of [
        '.critico',
        '.claves-subtema',
        '.nota',
        '.sim',
        '.estudio',
        '.bloque-codigo',
        '.formula',
      ]) {
        expect(dentro, clase).toContain(clase);
      }
      expect(aparte).toContain('.definicion__termino');
    }
    expect(css.indexOf('@media print')).toBeLessThan(css.lastIndexOf(':not('));
  });

  it('la clave resaltada va en tinta sobre el amarillo; el crítico no lleva fondo', () => {
    const regla = /\.teoria \.clave \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(regla).toContain('background-color: var(--color-highlight)');
    expect(regla).toContain('color: var(--color-text-dark)');
    expect(css).not.toMatch(/\.critico \{[^}]*background/);
  });

  it('la importan Clave y Critico', () => {
    for (const archivo of ['src/components/Clave.astro', 'src/components/Critico.astro']) {
      expect(readFileSync(archivo, 'utf8')).toContain("import '../styles/claves.css';");
    }
  });
});

describe('claves solo en la teoría (pendiente del Hito 3.1 G, cerrado en el 3.2 B)', () => {
  // La Práctica (huecos, quiz, propuestos y sus soluciones), las trampas, el papel y
  // las tarjetas salen del frontmatter y se pintan como texto, fuera de `.teoria`: una
  // <Clave> o un <Critico> ahí se vería como texto literal y el atenuado no llega.
  const carpeta = 'src/content/unidades';
  const unidades = readdirSync(carpeta, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.mdx'))
    .map((f) => ({ archivo: f, texto: readFileSync(join(carpeta, f), 'utf8') }));

  it('hay unidades con claves en el cuerpo (el test no pasa en vacío)', () => {
    expect(unidades.length).toBeGreaterThan(0);
    expect(unidades.some((u) => u.texto.includes('<Clave '))).toBe(true);
  });

  it('ningún texto del frontmatter lleva <Clave> ni <Critico>', () => {
    for (const { archivo, texto } of unidades) {
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(texto)?.[1];
      expect(frontmatter, `${archivo}: sin frontmatter`).toBeDefined();
      expect(frontmatter, `${archivo}: <Clave> o <Critico> en el frontmatter`).not.toMatch(
        /<\s*(Clave|Critico)\b/,
      );
    }
  });

  it('la teoría es solo el cuerpo del MDX: la Práctica va fuera de `.teoria`', () => {
    const pagina = readFileSync('src/components/PaginaUnidad.astro', 'utf8');
    expect(pagina).toMatch(/<section class="teoria"[^>]*>\s*<slot \/>\s*<\/section>/);
    const finTeoria = pagina.indexOf('</section>', pagina.indexOf('class="teoria"'));
    for (const bloque of ['<Huecos', '<Quiz', '<Propuestos']) {
      expect(pagina.indexOf(bloque), bloque).toBeGreaterThan(finTeoria);
    }
  });
});

describe('interruptor en PaginaUnidad', () => {
  const pagina = readFileSync('src/components/PaginaUnidad.astro', 'utf8');

  it('[hidden] oculta en su propia regla: sin :has() no se descarta', () => {
    expect(pagina).toMatch(/\n {2}\.claves-control\[hidden\] \{\n {4}display: none;/);
  });

  it('la reserva de sitio no se aplica en Repaso (no depende del orden de las reglas)', () => {
    expect(pagina).toMatch(
      /:global\(:root:not\(\[data-modo='repaso'\]\)\)\s+\.unidad:global\(:has\(\.clave, \.critico\)\)\s+\.claves-control\[hidden\]/,
    );
  });

  it('el interruptor se oculta en Repaso y su isla va con la de modos', () => {
    expect(pagina).toMatch(/data-claves-control data-modos="completo esencial" hidden/);
    expect(pagina).toMatch(
      /import '\.\.\/islands\/modos\.ts';\s+import '\.\.\/islands\/resaltar-claves\.ts';/,
    );
  });
});
