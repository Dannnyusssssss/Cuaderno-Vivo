// Papel de noche (DESIGN.md §2): el modo oscuro automático de las páginas de
// papel. Los valores y el contraste los miden tokens.test.ts y contraste.test.ts;
// aquí, que la hoja esté armada como dice el diseño.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listarArchivos } from '../scripts/lib/dist.ts';
import { declaracionesNoche, MEDIA_NOCHE, variablesCss } from '../src/lib/tokens-css.ts';

const leer = (archivo: string): string => readFileSync(archivo, 'utf8');
const baseCss = leer('src/styles/base.css');
const materiasCss = leer('src/styles/materias.css');

/** Hojas y componentes publicados (sin las páginas de desarrollo). */
const fuentes = listarArchivos('src')
  .map((a) => join('src', a).split(/[\\/]/).join('/'))
  .filter((a) => /\.(astro|css)$/.test(a) && !a.startsWith('src/dev/'));

/** Texto desde una consulta de medios hasta el cierre de su bloque (llaves equilibradas). */
function bloqueDe(css: string, inicio: number): string {
  let nivel = 0;
  for (let i = css.indexOf('{', inicio); i < css.length; i++) {
    if (css[i] === '{') nivel++;
    if (css[i] === '}' && --nivel === 0) return css.slice(inicio, i + 1);
  }
  throw new Error('Bloque sin cerrar');
}

const bloqueNoche = bloqueDe(baseCss, baseCss.indexOf(`@media ${MEDIA_NOCHE}`));

describe('bloque del papel de noche en base.css', () => {
  it('solo en pantalla y solo en las páginas de papel', () => {
    expect(bloqueNoche).toContain('.ambiente-papel {');
    expect(bloqueNoche).not.toContain('.ambiente-ink');
    expect(bloqueNoche).toMatch(/\.ambiente-papel\s*\{[^}]*color-scheme:\s*dark;/);
  });

  it('las sombras pasan a la sombra sobre ink y el filete de los bloques sobre ink se ve', () => {
    const noche = declaracionesNoche(baseCss);
    expect(noche.get('--sombra-suave')).toBe('var(--sombra-suave-ink)');
    expect(noche.get('--sombra-ligera')).toBe('var(--sombra-suave-ink)');
    expect(noche.get('--filete-codigo')).toBe('var(--color-paper-line-noche)');
    expect(variablesCss(baseCss.slice(0, baseCss.indexOf('}'))).get('--filete-codigo')).toBe(
      'transparent',
    );
  });

  it('la nota adhesiva y el libro recuperan cada color que cambia el papel de noche', () => {
    const raiz = variablesCss(baseCss.slice(0, baseCss.indexOf('}')));
    // El [data-tapa] interior da (0,3,0): gana a `.ambiente-papel [data-tapa]` de
    // materias.css (0,2,0) sin depender del orden de las hojas.
    const objetos =
      /\.ambiente-papel :is\(\.nota, \.libro, :is\(\.nota, \.libro\) \[data-tapa\]\)\s*\{([^}]*)\}/.exec(
        bloqueNoche,
      )?.[1];
    expect(objetos, 'regla de los objetos').toBeDefined();
    const restaurados = variablesCss(objetos ?? '');
    const cambiados = [...declaracionesNoche(baseCss).keys()].filter((n) =>
      n.startsWith('--color-'),
    );
    expect(cambiados.length).toBeGreaterThan(0);
    for (const token of cambiados) {
      const claro = token.replace(/^--color-/, '--claro-');
      expect(restaurados.get(token), token).toBe(`var(${claro})`);
      // El valor claro se resuelve en la raíz, antes de que el papel de noche lo cambie.
      expect(raiz.get(claro), claro).toBe(`var(${token})`);
    }
    expect(restaurados.get('--materia-texto')).toBe('var(--materia-oscuro)');
    expect(objetos).toMatch(/color-scheme:\s*light;/);
  });

  it('la impresión sale en claro: su bloque no toca el papel de noche y fija tinta sin fondo', () => {
    const impresion = bloqueDe(baseCss, baseCss.indexOf('@media print'));
    expect(impresion).not.toMatch(/prefers-color-scheme|ink-soft|-noche|--color-paper:/);
    expect(impresion).toMatch(
      /\.ambiente-papel,\s*\.ambiente-ink\s*\{\s*background: none;\s*color: var\(--color-text-dark\);/,
    );
    // El bloque de noche no se aplica al imprimir: solo pantalla.
    expect(baseCss).not.toMatch(/@media \(prefers-color-scheme/);
  });
});

describe('consultas de modo oscuro', () => {
  it('toda consulta prefers-color-scheme del sitio es la del papel de noche (solo pantalla)', () => {
    const consultas = fuentes.flatMap((archivo) =>
      [...leer(archivo).matchAll(/@media([^{]*prefers-color-scheme[^{]*)\{/g)].map((m) => ({
        archivo,
        media: (m[1] ?? '').trim(),
      })),
    );
    expect(consultas.length).toBeGreaterThanOrEqual(3);
    for (const { archivo, media } of consultas) expect(media, archivo).toBe(MEDIA_NOCHE);
  });
});

describe('color de la materia: texto frente a fondo', () => {
  it('materias.css define materia-texto: oscuro en claro, sobre ink en el papel de noche', () => {
    expect(materiasCss).toMatch(
      /\[data-tapa\]\s*\{\s*--materia-texto:\s*var\(--materia-oscuro\);\s*\}/,
    );
    const inicio = materiasCss.indexOf(`@media ${MEDIA_NOCHE}`);
    expect(inicio).toBeGreaterThan(0);
    expect(bloqueDe(materiasCss, inicio)).toMatch(
      /\.ambiente-papel \[data-tapa\]\s*\{\s*--materia-texto:\s*var\(--materia-sobre-ink\);\s*\}/,
    );
  });

  // En el papel de noche, el oscuro de la tapa casi no se distingue del papel:
  // solo vale como fondo (con text-light); texto, bordes y trazos van en materia-texto.
  //
  // Excepciones, cada una en un solo selector y una sola propiedad:
  // - El relleno de la barra «ya en su sitio» de las barras de ordenación (Hito
  //   6, DESIGN.md §5, D2). Es un gráfico sin texto dentro (el valor va encima,
  //   sobre el panel) y su contraste frente a la escena, en claro y en noche, lo
  //   mide src/config/contraste.ts («relleno «ya en su sitio»»).
  // - El vértice terminado de los grafos y el del grupo 1 del bipartito (Hito 7,
  //   DESIGN.md §5, fila «Grafo»): relleno de la materia con el nombre en
  //   surface; ese par lo mide src/config/contraste.ts en las 12 tapas, en claro
  //   y en noche («nombre del vértice terminado sobre su relleno»), y el test de
  //   abajo ata la regla del nombre a surface.
  // - La punta de flecha de una arista de la materia (la misma fila): un gráfico
  //   sin texto, del color del trazo de su arista; frente a la escena es el mismo
  //   par que el relleno «ya en su sitio».
  const EXCEPCIONES_RELLENO = [
    {
      archivo: 'src/styles/ordenacion.css',
      selector: ".orden__barra[data-estado='fijo'] .orden__relleno {",
      propiedad: 'background',
    },
    {
      archivo: 'src/styles/grafos.css',
      selector:
        ".grafos__vertice:is([data-estado='terminado'], [data-estado='grupo1']) .grafos__forma {",
      propiedad: 'fill',
    },
    {
      archivo: 'src/styles/grafos.css',
      selector: '.grafos__punta--materia path {',
      propiedad: 'fill',
    },
  ];
  it('el nombre del vértice relleno va en surface (el par medido en contraste.ts)', () => {
    const css = leer('src/styles/grafos.css');
    const regla =
      /\.grafos__vertice:is\(\[data-estado='terminado'\], \[data-estado='grupo1'\]\) text \{([^}]*)\}/.exec(
        css,
      );
    expect(regla?.[1]).toMatch(/fill: var\(--color-surface\);/);
  });
  it('--materia-oscuro solo pinta fondos; --materia-texto nunca', () => {
    const malos: string[] = [];
    const excepciones: number[] = EXCEPCIONES_RELLENO.map(() => 0);
    for (const archivo of fuentes.filter((a) => !a.endsWith('materias.css'))) {
      let propiedad = '';
      let selector = '';
      leer(archivo)
        .split('\n')
        .forEach((linea, i) => {
          if (linea.trimEnd().endsWith('{')) selector = linea.trim();
          else if (linea.includes('}')) selector = '';
          const decl = /^\s*((?:--)?[a-z][a-z-]*)\s*:/.exec(linea)?.[1];
          if (decl !== undefined) propiedad = decl;
          const fondo = /^(background(-color|-image)?|fill|--fondo-boton)$/.test(propiedad);
          // Asignar el papel (la nota y el libro recuperan el texto oscuro) no pinta nada.
          const asignaTexto = propiedad === '--materia-texto';
          if (linea.includes('var(--materia-oscuro') && !fondo && !asignaTexto) {
            malos.push(`${archivo}:${String(i + 1)} ${propiedad} usa materia-oscuro`);
          }
          // En SVG, fill también pinta texto: solo el encabezado de clase del diagrama.
          if (
            linea.includes('var(--materia-oscuro') &&
            propiedad === 'fill' &&
            archivo !== 'src/components/DiagramaClases.astro'
          ) {
            malos.push(`${archivo}:${String(i + 1)} fill con materia-oscuro fuera del diagrama`);
          }
          if (linea.includes('var(--materia-texto') && fondo) {
            const k = EXCEPCIONES_RELLENO.findIndex(
              (x) => archivo === x.archivo && selector === x.selector && propiedad === x.propiedad,
            );
            if (k >= 0) excepciones[k] = (excepciones[k] ?? 0) + 1;
            else malos.push(`${archivo}:${String(i + 1)} ${propiedad} usa materia-texto`);
          }
          if (linea.includes(';')) propiedad = '';
        });
    }
    expect(malos).toEqual([]);
    // Cada excepción se usa una sola vez: si desaparece o se copia, hay que revisarla.
    expect(excepciones).toEqual(EXCEPCIONES_RELLENO.map(() => 1));
  });

  it('el único fill con materia-oscuro es el encabezado de clase, con su nombre en text-light', () => {
    const diagrama = leer('src/components/DiagramaClases.astro');
    const conFill = [...diagrama.matchAll(/\n  ([^\n{}]+) \{([^}]*)\}/g)].filter((m) =>
      /fill:\s*var\(--materia-oscuro\)/.test(m[2] ?? ''),
    );
    expect(conFill.map((m) => (m[1] ?? '').trim())).toEqual(['.uml__encabezado']);
    expect(diagrama).toMatch(/\.uml__texto--nombre \{[^}]*fill: var\(--color-text-light\);/);
  });

  it('el reparto se usa de verdad (el test anterior no corre en vacío)', () => {
    const todo = fuentes.map(leer).join('\n');
    expect(todo.match(/var\(--materia-texto/g)?.length ?? 0).toBeGreaterThan(20);
    expect(todo.match(/var\(--materia-oscuro/g)?.length ?? 0).toBeGreaterThan(8);
  });
});

describe('piezas del papel de noche en los componentes', () => {
  // Bloques sobre ink dentro del papel: filete de 1 px (invisible en claro).
  const BLOQUES_SOBRE_INK = [
    ['src/components/Codigo.astro', '.codigo__bloque'],
    ['src/components/Estudio.astro', '.estudio__codigo'],
    ['src/components/SimuladorMemoria.astro', '.sim__caja'],
    ['src/components/Traza.astro', '.traza__pre'],
    ['src/components/Huecos.astro', '.huecos__codigo'],
    ['src/components/PaginaUnidad.astro', '.teoria :global(pre)'],
    ['src/components/PrimeraVictoria.astro', '.victoria .victoria__codigo'],
  ] as const;

  it.each(BLOQUES_SOBRE_INK)('%s %s lleva el filete del papel de noche', (archivo, selector) => {
    const css = leer(archivo);
    const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regla = new RegExp(`\\n  ${escapado} \\{([^}]*)\\}`).exec(css)?.[1] ?? '';
    expect(regla).toContain('background: var(--color-ink);');
    expect(regla).toContain('box-shadow: 0 0 0 1px var(--filete-codigo);');
  });

  it('ningún otro bloque de las páginas de papel pinta ink sin el filete', () => {
    const sinFilete = fuentes
      .filter((a) => a.startsWith('src/components/') || a.startsWith('src/pages/materias/'))
      .flatMap((archivo) =>
        [...leer(archivo).matchAll(/\n  ([^\n{}]+) \{([^}]*)\}/g)]
          .filter((m) => /\n\s*background: var\(--color-ink\);/.test(m[2] ?? ''))
          .filter((m) => !(m[2] ?? '').includes('var(--filete-codigo)'))
          .map((m) => `${archivo} ${(m[1] ?? '').trim()}`),
      );
    // Barra, menú, pie y el botón de la portada: no son bloques de lectura del papel.
    const FUERA = /^src\/components\/(Navegacion|Pie|Boton)\.astro /;
    expect(sinFilete.filter((s) => !FUERA.test(s))).toEqual([]);
  });

  it('la pestaña publicada lleva en el papel de noche un borde en materia-texto', () => {
    const css = leer('src/components/Pestana.astro');
    const inicio = css.indexOf(`@media ${MEDIA_NOCHE}`);
    expect(inicio).toBeGreaterThan(0);
    expect(bloqueDe(css, inicio)).toMatch(
      /:global\(\.ambiente-papel\) \.pestana\[data-estado='publicada'\]\s*\{\s*border-color:\s*var\(--materia-texto\);\s*\}/,
    );
    // En claro, el borde es transparente: no cambia nada.
    expect(css).toMatch(/\.pestana \{[^}]*border: 2px solid transparent;/);
  });

  it('la parada publicada del mapa tiene su borde de 2 px en materia-texto', () => {
    const css = leer('src/pages/materias/[materia]/abrir/index.astro');
    expect(css).toMatch(/\.parada__marca \{[^}]*border: 2px solid var\(--materia-texto\);/);
  });

  it('Base declara claro y oscuro en las páginas de papel, con su color de tema por modo', () => {
    const base = leer('src/layouts/Base.astro');
    expect(base).toContain(`content={ambiente === 'ink' ? 'dark' : 'light dark'}`);
    expect(base).toContain('media="(prefers-color-scheme: light)"');
    expect(base).toContain('media="(prefers-color-scheme: dark)"');
    expect(base).toContain("tokens.get('--color-paper-noche')");
  });
});
