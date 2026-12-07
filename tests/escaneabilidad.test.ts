// Escaneabilidad de la teoría, la portada y el índice (Hito 3.5 B): índice sin
// subrayado fijo, «La frase» en tarjeta, línea que explica el modo activo, código
// en línea en cápsula, rótulos de «La idea» en negrita, «Claves» como tarjeta y
// el dibujo de la memoria sin el margen de párrafo de la teoría.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listarArchivos } from '../scripts/lib/dist.ts';
import { DESCRIPCION_MODO, MODOS, NOMBRE_MODO } from '../src/lib/modos.ts';
import { modosDeSeccion } from '../src/lib/secciones-unidad.ts';
import { MAX_ENCABEZADO, partirVineta } from '../src/lib/vinetas.ts';

const leer = (archivo: string): string => readFileSync(archivo, 'utf8');
const PAGINA = leer('src/components/PaginaUnidad.astro');
const CLAVES = leer('src/styles/claves.css');
const MEMORIA = leer('src/styles/memoria.css');

/** Cuerpo de la primera regla cuyo selector es exactamente `selector`. */
function regla(css: string, selector: string): string {
  const i = css.indexOf(`${selector} {`);
  expect(i, selector).toBeGreaterThanOrEqual(0);
  return css.slice(i, css.indexOf('}', i));
}

describe('partirVineta', () => {
  it.each([
    ['Idea central: cada variable ocupa bytes.', 'Idea central', 'cada variable ocupa bytes.'],
    [
      'Cuándo usar el heap (new): cuando el tamaño…',
      'Cuándo usar el heap (new)',
      'cuando el tamaño…',
    ],
    ['Costo: casi gratis.', 'Costo', 'casi gratis.'],
    // Espacios de más alrededor: se recortan (el texto visible no cambia).
    [' Costo: casi gratis.', 'Costo', 'casi gratis.'],
    ['Costo:  casi gratis.', 'Costo', 'casi gratis.'],
  ])('«%s» → rótulo y resto', (linea, encabezado, resto) => {
    expect(partirVineta(linea)).toEqual({ encabezado, resto });
  });

  it.each([
    'Sin rótulo en esta viñeta.',
    ': empieza con dos puntos',
    'Una frase entera. Y luego: algo',
    'Primero; luego: algo',
    `${'x'.repeat(MAX_ENCABEZADO + 1)}: demasiado largo`,
    'Rótulo sin resto: ',
    'Hora 10:30 sin espacio tras los dos puntos',
  ])('«%s» va entera, sin rótulo', (linea) => {
    expect(partirVineta(linea)).toEqual({ encabezado: null, resto: linea });
  });

  it('no pierde texto: rótulo + «: » + resto rehace la viñeta', () => {
    const linea = 'Trampa principal: usar un puntero después de su delete.';
    const { encabezado, resto } = partirVineta(linea);
    expect(`${encabezado ?? ''}: ${resto}`).toBe(linea);
  });

  /** Viñetas de «La idea» del frontmatter de una unidad (una por línea, entre comillas simples). */
  const ideaDe = (archivo: string): string[] => {
    const mdx = leer(archivo).replaceAll('\r\n', '\n');
    const idea = /^idea:\n((?: *- .*\n)+)/m.exec(mdx)?.[1] ?? '';
    return idea
      .trim()
      .split('\n')
      .map((l) => l.trim().replace(/^- '(.*)'$/, '$1'));
  };

  it('las viñetas de «La idea» de la Unidad 0 tienen rótulo', () => {
    const lineas = ideaDe('src/content/unidades/estructura-de-datos/00-bases.mdx');
    expect(lineas.length).toBeGreaterThanOrEqual(4);
    for (const l of lineas) expect(partirVineta(l).encabezado, l).not.toBeNull();
  });

  // Aviso para las unidades nuevas: una viñeta suelta tipo «Por ejemplo: …» saldría
  // en negrita. En cada unidad, o todas las viñetas llevan rótulo o ninguna.
  it('en cada unidad, todas las viñetas de «La idea» llevan rótulo o ninguna', () => {
    const unidades = listarArchivos('src/content/unidades')
      .filter((a) => a.endsWith('.mdx'))
      .map((a) => join('src/content/unidades', a));
    expect(unidades.length).toBeGreaterThan(0);
    for (const archivo of unidades) {
      const conRotulo = ideaDe(archivo).map((l) => partirVineta(l).encabezado !== null);
      expect(new Set(conRotulo).size, archivo).toBeLessThanOrEqual(1);
    }
  });

  it('la página pinta el rótulo en <strong> con el peso fuerte', () => {
    expect(PAGINA).toContain('unidad.idea.map(partirVineta)');
    expect(PAGINA).toMatch(/<strong>\{`\$\{v\.encabezado\}:`\}<\/strong>/);
    expect(regla(PAGINA, '  .lista strong')).toContain('font-weight: var(--peso-texto-fuerte);');
  });
});

describe('índice lateral', () => {
  it('sin subrayado fijo; subrayado solo con el cursor o el foco de teclado', () => {
    expect(regla(PAGINA, '  .unidad__subtemas a')).toContain('text-decoration: none;');
    expect(regla(PAGINA, '  .unidad__subtemas a:is(:hover, :focus-visible)')).toContain(
      'text-decoration: underline;',
    );
  });

  it('conserva el ●, la ✓ y la barra de progreso', () => {
    expect(PAGINA).toContain("content: '●' / '';");
    expect(PAGINA).toContain("content: '✓' / '';");
    expect(PAGINA).toContain('data-progreso-barra');
  });
});

describe('respiro sobre «La frase» en escritorio (Hito 3.5 C)', () => {
  it('desde 64rem el primer bloque del cuerpo no suma su margen al del índice o el encabezado', () => {
    // Solo el bloque de la consulta (llaves equilibradas): por debajo de 64rem los
    // márgenes sí se colapsan y quitarlo dejaría «La frase» pegada al índice.
    const inicio = PAGINA.indexOf('@media (min-width: 64rem)');
    expect(inicio).toBeGreaterThan(0);
    let fin = PAGINA.indexOf('{', inicio);
    for (let nivel = 0; fin < PAGINA.length; fin++) {
      if (PAGINA[fin] === '{') nivel++;
      if (PAGINA[fin] === '}' && --nivel === 0) break;
    }
    const escritorio = PAGINA.slice(inicio, fin + 1);
    expect(escritorio).toMatch(/\.unidad__cuerpo \{\s*container-type: inline-size;\s*\}/);
    expect(escritorio).toMatch(/\.unidad__cuerpo > :first-child \{\s*margin-block-start: 0;\s*\}/);
    // Fuera de esa consulta no hay otra regla igual.
    expect(PAGINA.split('.unidad__cuerpo > :first-child {').length - 1).toBe(1);
    // Queda el margen del encabezado o del índice: espacio-7 (48 px).
    expect(regla(PAGINA, '  .unidad__encabezado')).toContain('margin-block-end: var(--espacio-7);');
  });
});

describe('«La frase» en tarjeta', () => {
  it('surface, filete y filete izquierdo de la materia, sin sombra', () => {
    const frase = regla(PAGINA, '  .frase');
    expect(frase).toContain('border-inline-start: 4px solid var(--materia-texto);');
    expect(frase).toContain('background: var(--color-surface);');
    expect(frase).toContain('border-radius: var(--radio);');
    expect(frase).not.toContain('box-shadow');
  });
});

describe('descripción del modo de lectura', () => {
  it('cada modo tiene una línea corta', () => {
    for (const m of MODOS) {
      const texto = `${NOMBRE_MODO[m]}: ${DESCRIPCION_MODO[m]}`;
      expect(texto.length, m).toBeLessThanOrEqual(100);
      expect(DESCRIPCION_MODO[m], m).toMatch(/\.$/);
    }
  });

  it('dice lo que ocultan los data-modos de la página', () => {
    // Esencial oculta la práctica y las tarjetas; Repaso, la teoría.
    // Las secciones fijas toman sus modos de una sola fuente (Hito 5 P2).
    expect(PAGINA).toMatch(/id="practica"[^>]*data-modos=\{modosDeSeccion\('practica'\)\}/);
    expect(PAGINA).toMatch(/id="tarjetas"[^>]*data-modos=\{modosDeSeccion\('tarjetas'\)\}/);
    expect(modosDeSeccion('practica')).toBe('completo');
    expect(modosDeSeccion('tarjetas')).toBe('completo repaso');
    expect(PAGINA).toMatch(/id="teoria"[^>]*data-modos="completo esencial"/);
    expect(DESCRIPCION_MODO.esencial).toMatch(/sin práctica ni tarjetas/);
    expect(DESCRIPCION_MODO.repaso).toMatch(/sin teoría/);
    // La hoja del código núcleo, solo en Repaso rápido (Hito 4 P4).
    expect(PAGINA).toMatch(/id="hoja-nucleo"[^>]*data-modos="repaso"/);
    expect(DESCRIPCION_MODO.repaso).toMatch(/el código núcleo/);
    expect(DESCRIPCION_MODO.completo).not.toMatch(/núcleo/);
  });

  it('las tres van en el HTML, en una celda, y solo la del modo activo se ve', () => {
    // Cada botón la toma como descripción (se lee al enfocarlo); el grupo no, para no repetirla.
    expect(PAGINA).toMatch(
      /class="modos__opcion"\s*type="button"\s*aria-describedby="modos-descripcion"/,
    );
    expect(PAGINA).not.toMatch(/role="group"\s*aria-label="Modo de lectura"\s*aria-describedby/);
    expect(PAGINA).toMatch(/<p class="modos__descripcion" id="modos-descripcion">/);
    expect(PAGINA).toContain('data-modo-texto={m}');
    expect(regla(PAGINA, '  .modos__texto')).toMatch(/grid-area: 1 \/ 1;\s*visibility: hidden;/);
    // «inherit»: si el contenedor se oculta, la línea también.
    expect(PAGINA).toMatch(
      /:global\(:root:not\(\[data-modo\]\)\) \.modos__texto\[data-modo-texto='completo'\],\s*:global\(:root\[data-modo='esencial'\]\) \.modos__texto\[data-modo-texto='esencial'\],\s*:global\(:root\[data-modo='repaso'\]\) \.modos__texto\[data-modo-texto='repaso'\] \{\s*visibility: inherit;/,
    );
  });

  it('va en su fila tras el selector y se oculta con él (sin JS no se ve)', () => {
    const controles = PAGINA.slice(
      PAGINA.indexOf('<div class="unidad__controles">'),
      PAGINA.indexOf('</header>'),
    );
    expect(controles.indexOf('data-claves-control')).toBeLessThan(
      controles.indexOf('class="modos__descripcion"'),
    );
    expect(regla(PAGINA, '  .modos__descripcion')).toContain('flex-basis: 100%;');
    // En celular, «Resaltar claves» baja de fila: la línea va antes, junto a sus botones.
    expect(PAGINA).toMatch(
      /@media \(max-width: 36rem\) \{\s*\.modos__descripcion \{\s*order: 1;\s*\}\s*\.claves-control \{\s*order: 2;/,
    );
    expect(PAGINA).toMatch(/ {2}\.modos\[hidden\] ~ \.modos__descripcion \{\s*display: none;/);
    expect(PAGINA).toMatch(/ {4}\.modos\[hidden\] ~ \.modos__descripcion \{\s*display: grid;\s*\}/);
  });

  // Hito 3.5 C (decisión del usuario): esperando ocultos a la isla, la línea del
  // modo se pintaba tarde y era el elemento LCP a 375 px (2,2 → 3,5 s en Slow 4G).
  it('con JS, el selector, su línea y «Resaltar claves» se pintan desde el principio', () => {
    const inicio = PAGINA.indexOf('@media (scripting: enabled)');
    expect(inicio).toBeGreaterThan(0);
    let fin = PAGINA.indexOf('{', inicio);
    for (let nivel = 0; fin < PAGINA.length; fin++) {
      if (PAGINA[fin] === '{') nivel++;
      if (PAGINA[fin] === '}' && --nivel === 0) break;
    }
    const conJs = PAGINA.slice(inicio, fin + 1);
    expect(conJs).toMatch(/\.modos\[hidden\] \{\s*display: grid;\s*\}/);
    expect(conJs).toMatch(/\.modos\[hidden\] ~ \.modos__descripcion \{\s*display: grid;\s*\}/);
    expect(conJs).toMatch(/\.claves-control\[hidden\] \{\s*display: flex;\s*\}/);
    // El cuerpo sí sigue esperando a la isla (sin saltos al aplicar el modo guardado).
    expect(conJs).toMatch(/\.unidad__cuerpo,\s*\.unidad__ir-subtemas \{\s*visibility: hidden;/);
  });

  it('la isla anuncia el modo con su descripción, con textContent', () => {
    const isla = leer('src/islands/modos.ts');
    expect(isla).toContain(
      'estado.textContent = `Modo ${NOMBRE_MODO[modo]}: ${DESCRIPCION_MODO[modo]}`;',
    );
  });
});

describe('código en línea en cápsula', () => {
  const capsula =
    /\.teoria\s+:global\(\s*:not\(pre\) > code:where\(:not\(:is\(\.sim, \.estudio, \.bloque-codigo, \.formula, \.memoria\) \*\)\)\s*\) \{([^}]*)\}/.exec(
      PAGINA,
    )?.[1] ?? '';

  it('fuera del código en bloque y de los bloques con fondo propio', () => {
    expect(capsula).not.toBe('');
  });

  it('surface con filete y relleno ligero; el texto conserva su color', () => {
    expect(capsula).toContain('padding: 0.2em 0.35em;');
    expect(capsula).toContain('border: 1px solid var(--color-paper-line);');
    expect(capsula).toContain('background: var(--color-surface);');
    // Nunca más ancha que la columna a 320 px.
    expect(capsula).toContain('overflow-wrap: break-word;');
    expect(capsula).not.toMatch(/(^|\s)color:/);
  });
});

describe('«Claves de este subtema» en tarjeta', () => {
  it('superficie, radio y sombra ligera de las tarjetas; sin fondo al imprimir', () => {
    const tarjeta = regla(CLAVES, '.claves-subtema');
    expect(tarjeta).toContain('background: var(--color-surface);');
    expect(tarjeta).toContain('border-radius: var(--radio);');
    expect(tarjeta).toContain('box-shadow: var(--sombra-ligera);');
    const impresion = CLAVES.slice(CLAVES.indexOf('@media print'));
    expect(impresion).toMatch(/\.claves-subtema \{\s*background: none;\s*box-shadow: none;/);
  });

  it('con «Resaltar claves», el código de una clave deja ver el resaltador', () => {
    expect(CLAVES).toMatch(
      /:root\[data-resaltar-claves\] \.teoria \.clave code \{\s*background: transparent;\s*\}/,
    );
  });
});

describe('impresión del selector de modo', () => {
  it('la línea del modo no se imprime, tampoco si la isla no llegó a mostrar el selector', () => {
    const impresion = PAGINA.slice(PAGINA.lastIndexOf('@media print'));
    expect(impresion).toMatch(
      /\.modos,\s*\.modos__descripcion,[^{]*\.modos\[hidden\] ~ \.modos__descripcion,/,
    );
  });
});

describe('dibujo de la memoria sin el margen de párrafo de la teoría', () => {
  it('el margen de la teoría no entra en el dibujo y no sube de especificidad', () => {
    expect(PAGINA).toContain(
      '.teoria :global(:is(p, ul, ol, table, pre, figure, .definicion, .nota):where(:not(.memoria *))) {',
    );
  });

  it('el dibujo parte de márgenes 0 por debajo de sus propias reglas', () => {
    expect(MEMORIA).toMatch(/\.memoria\.memoria :where\(p, ul, ol\) \{\s*margin: 0;\s*\}/);
    expect(regla(MEMORIA, '.memoria.memoria .marco__funcion')).toContain(
      'margin: 0 0 var(--espacio-1);',
    );
  });
});
