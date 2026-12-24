// Tests del sitio construido. Corren con `npm run test:dist` dentro de
// `npm run build:publish`, después de `astro build`.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  analizarHtml,
  type Etiqueta,
  cargasExternasDist,
  decodificarEntidades,
  etiquetas,
  hijosDirectos,
  leerTexto,
  listarArchivos,
  urlsDeSrcset,
} from '../../scripts/lib/dist.ts';
import { SITE } from '../../src/config/site.ts';
import { TRAMOS_ALTO } from '../../src/lib/reserva-alto.ts';
import {
  leerArchivo,
  leerHuecosDe,
  leerMeta,
  listarEjercicios,
  tieneHuecos,
} from '../../src/lib/ejercicios-cpp.ts';
import { hojaDeEjercicios } from '../../src/lib/hoja-nucleo.ts';
import {
  camposDeNivel,
  esperadasDeVistas,
  separarFormas,
  unirFormas,
  type HuecoLeido,
} from '../../src/lib/huecos-vivos.ts';
import { revisarHueco } from '../../src/lib/practica.ts';
import { formasAceptadas, lineasEsperadas } from '../../src/lib/practica-build.ts';
import { aCorchetes } from '../../src/lib/notacion-cpp.ts';
import { rutaDescarga } from '../../src/lib/notacion.ts';
import { ID_TARJETA } from '../../src/lib/tarjetas.ts';
import { CLASE_TOKEN, tokenizar } from '../../src/lib/tokenizador-cpp.ts';
import { SANGRIA_MAXIMA, sangriaDe } from '../../src/lib/lineas-cpp.ts';
import { TOPES_PRACTICA, validarTextoPractica } from '../../src/lib/validation.ts';
import { montarHuecos } from '../../src/islands/practica.ts';
import { Elemento, leerElemento } from '../fixtures/dom-minimo.ts';
import {
  cierreEstatico,
  MARCA_MODOS,
  modulosDePagina,
} from '../../src/integraciones/precarga-modos.ts';

const DIST = join(process.cwd(), 'dist');

if (!existsSync(DIST)) {
  throw new Error('No existe dist/: ejecuta `npm run build` antes de `npm run test:dist`.');
}

const paginas = listarArchivos(DIST).filter((a) => a.endsWith('.html'));

/**
 * ¿El enlace lleva fuera del sitio? Se resuelve como el navegador (quita espacios,
 * completa «//host» y rutas relativas) desde la página donde está.
 */
function esEnlaceDeFuera(href: string, pagina: string): boolean {
  const desde = new URL(`${SITE.base}${pagina.replaceAll('\\', '/')}`, SITE.origin);
  let destino: URL;
  try {
    destino = new URL(href, desde);
  } catch {
    return true;
  }
  return destino.origin !== SITE.origin || !destino.pathname.startsWith(SITE.base);
}

describe('esEnlaceDeFuera', () => {
  it.each([
    ['https://es.wikipedia.org/wiki/Pila', true],
    ['//example.com/x', true],
    [' http://example.com/y', true],
    ['HTTP://example.com', true],
    ['mailto:a@example.com', true],
    [`${SITE.origin}/otro-proyecto/`, true],
    ['/otro-proyecto/', true],
    ['../../../otro-proyecto/', true],
    ['/Cuaderno-Vivo/creditos/', false],
    [`${SITE.origin}/Cuaderno-Vivo/`, false],
    ['#contenido', false],
    ['../creditos/', false],
  ])('%s → %s', (href, esperado) => {
    expect(esEnlaceDeFuera(href, 'privacidad/index.html')).toBe(esperado);
  });
});

const DIRECTIVAS_OBLIGATORIAS = [
  "default-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
];

const DIRECTIVAS_CONOCIDAS = new Set([
  ...DIRECTIVAS_OBLIGATORIAS.map((d) => d.split(' ')[0]),
  'script-src',
  'style-src',
]);

/** Lista blanca de valores por directiva: cualquier otro hace fallar el test. */
function fuentePermitida(directiva: string, fuente: string): boolean {
  if (fuente === "'self'" || fuente === "'none'") {
    return true;
  }
  if (/^'sha(?:256|384|512)-[A-Za-z0-9+/]+={0,2}'$/.test(fuente)) {
    return directiva === 'script-src' || directiva === 'style-src';
  }
  return fuente === 'data:' && directiva === 'img-src';
}

/** Valor de una URL como la interpreta el navegador: sin tabuladores ni saltos de línea. */
const normalizar = (valor: string): string =>
  valor
    .replace(/[\t\n\r]/g, '')
    .trim()
    .toLowerCase();

/** Clases de resaltado (`c-*`) que usan los `<span>` de una página. */
function clasesDeResaltado(todas: readonly Etiqueta[]): Set<string> {
  return new Set(
    todas
      .filter((e) => e.nombre === 'span')
      .flatMap((e) => (e.atributos.get('class') ?? '').split(/\s+/))
      .filter((c) => /^c-[a-z]+$/.test(c)),
  );
}

/**
 * ¿Tiene el CSS una regla global (sin alcance de componente) que pinte `clase`
 * con `color: var(token)`? El selector puede ir al inicio, tras `{` (dentro de
 * `@media`), tras `}` o en una lista con comas. `color:` va justo tras la llave
 * o tras `;`/espacio (así no vale `background-color:`), dentro de la misma regla.
 */
function tieneReglaGlobal(css: string, clase: string, token: string): boolean {
  const regla = new RegExp(
    `(?:^|[{},])\\s*\\.${clase}\\s*(?:,[^{}]*)?\\{(?:[^}]*[;\\s])?color:\\s*var\\(${token}\\)`,
  );
  return regla.test(css);
}

describe('dist/', () => {
  it('tiene al menos una página', () => {
    expect(paginas.length).toBeGreaterThan(0);
  });

  // Las unidades son largas a propósito (teoría y práctica en una página), pero no
  // crecen sin límite: si una pasa el tope, se aligera; no se sube el tope sin más.
  it.each(paginas)('%s: su HTML no pasa del tope de peso (gzip)', (p) => {
    const ruta = normalizarRuta(p);
    // El repaso junta las preguntas y las tarjetas de todas las unidades de su materia.
    // La hoja de un parcial trae el código núcleo de todas las suyas.
    // Un simulacro trae sus 16 preguntas con el código de las trazas y las respuestas.
    const topes: readonly (readonly [RegExp, number])[] = [
      [PAGINA_UNIDAD, 150],
      [PAGINA_REPASO, 45],
      [PAGINA_PARCIAL, 30],
      [PAGINA_SIMULACRO, 20],
    ];
    const tope = (topes.find(([patron]) => patron.test(ruta))?.[1] ?? 10) * 1024;
    expect(gzipSync(leerTexto(DIST, p), { level: 9 }).length).toBeLessThanOrEqual(tope);
  });

  it('la portada enlaza cada una de las últimas unidades con su página publicada', () => {
    const portada = etiquetas(leerTexto(DIST, 'index.html'));
    const enlaces = portada
      .filter((e) => e.atributos.get('class')?.split(' ').includes('ultimas__enlace'))
      .map((e) => e.atributos.get('href') ?? '');
    expect(enlaces).toHaveLength(3);
    expect(new Set(enlaces).size).toBe(3);
    for (const href of enlaces) {
      const ruta = `${href.replace(SITE.base, '')}index.html`;
      expect(paginasDeUnidad, href).toContain(ruta);
    }
  });

  it.each(['estudio', 'huecos', 'bloque-codigo'])(
    'cada «%s» con código dice su tramo de alto',
    (clase) => {
      const bloques = paginas
        .flatMap((p) => etiquetas(leerTexto(DIST, p)))
        .filter((e) => e.atributos.get('class')?.split(' ').includes(clase))
        .filter((e) => e.atributos.get('data-estudio-tipo') !== 'uml');
      expect(bloques.length).toBeGreaterThan(0);
      for (const b of bloques) {
        const tramo = Number(b.atributos.get('data-tramo-alto'));
        expect(Number.isInteger(tramo) && tramo >= 1 && tramo <= TRAMOS_ALTO).toBe(true);
      }
    },
  );

  it('el sitio usa todas las clases de resaltado (el test por página no corre en vacío)', () => {
    const usadas = new Set(
      paginas.flatMap((p) => [...clasesDeResaltado(etiquetas(leerTexto(DIST, p)))]),
    );
    expect([...usadas].sort()).toEqual(Object.values(CLASE_TOKEN).sort());
  });

  it('no carga ningún recurso externo (no-external)', () => {
    expect(cargasExternasDist(DIST)).toEqual([]);
  });

  it('no incluye la página de estilos de desarrollo', () => {
    const archivos = listarArchivos(DIST);
    expect(archivos.filter((a) => a.startsWith('estilos'))).toEqual([]);
    expect(archivos.filter((a) => a.startsWith('unidad-de-prueba'))).toEqual([]);
    expect(archivos.filter((a) => a.startsWith('estudio-prototipo'))).toEqual([]);
    expect(archivos.filter((a) => a.startsWith('claves-prototipo'))).toEqual([]);
    expect(archivos.filter((a) => a.startsWith('c0-prototipo'))).toEqual([]);
    // Maqueta A0 del Hito 7: ni su página, ni su aviso, ni sus clases o su hoja.
    expect(archivos.filter((a) => a.startsWith('a0-hito7-prototipo'))).toEqual([]);
    // La vista previa de la 3.2 (Hito 10 B1) se retiró al publicarla (B2).
    expect(archivos.filter((a) => a.startsWith('unidad-3-2-previa'))).toEqual([]);
    // La vista previa de la 3.1 (Hito 11 B2) se retiró al publicarla (B3).
    expect(archivos.filter((a) => a.startsWith('unidad-3-1-previa'))).toEqual([]);
    // La maqueta del árbol del cambio de monedas (Hito 11 A0) se retiró en B1.
    expect(archivos.filter((a) => a.startsWith('arbol-cambio-prototipo'))).toEqual([]);
    for (const archivo of archivos.filter((a) => a.endsWith('.html') || a.endsWith('.css'))) {
      const texto = leerTexto(DIST, archivo);
      expect(texto, archivo).not.toContain('Página de estilos');
      expect(texto, archivo).not.toContain('Maqueta A0 del Hito 7');
      expect(texto, archivo).not.toContain('data-a7-maqueta');
      expect(texto, archivo).not.toMatch(/\.a7-[a-z]/);
    }
  });
});

describe.each(paginas)('%s', (pagina) => {
  const html = leerTexto(DIST, pagina);
  const todas = etiquetas(html);
  const metasCsp = todas.filter(
    (e) =>
      e.nombre === 'meta' &&
      e.atributos.get('http-equiv')?.toLowerCase() === 'content-security-policy',
  );
  const csp = metasCsp[0]?.atributos.get('content') ?? '';

  it('tiene exactamente una CSP en <meta>, con las directivas obligatorias', () => {
    expect(metasCsp).toHaveLength(1);
    for (const directiva of DIRECTIVAS_OBLIGATORIAS) {
      expect(csp).toContain(directiva);
    }
    expect(csp).toMatch(/script-src 'self'/);
    expect(csp).toMatch(/style-src 'self'/);
  });

  it('la CSP solo usa valores de la lista blanca (sin unsafe-*, hosts, comodines ni data: fuera de img-src)', () => {
    const vistas = new Set<string>();
    const noPermitidas: string[] = [];
    for (const parte of csp.split(';')) {
      const [directiva = '', ...fuentes] = parte.trim().split(/\s+/);
      if (directiva === '') {
        continue;
      }
      expect(DIRECTIVAS_CONOCIDAS.has(directiva), `directiva desconocida: ${directiva}`).toBe(true);
      expect(vistas.has(directiva), `directiva repetida: ${directiva}`).toBe(false);
      vistas.add(directiva);
      for (const fuente of fuentes) {
        if (!fuentePermitida(directiva, fuente)) {
          noPermitidas.push(`${directiva} ${fuente}`);
        }
      }
    }
    expect(noPermitidas).toEqual([]);
  });

  // La CSP por <meta> solo protege lo que viene después. Astro la inserta al
  // final de nuestro <head> (después del favicon, que la CSP no gobierna) y
  // antes de sus estilos y scripts: eso es lo que se comprueba.
  it('la CSP aparece antes de cualquier script, estilo u hoja de estilos', () => {
    const posicionCsp = metasCsp[0]?.posicion ?? Number.POSITIVE_INFINITY;
    const RELS_GOBERNADOS = new Set(['stylesheet', 'preload', 'modulepreload', 'prefetch']);
    const primeraCarga = todas.find(
      (e) =>
        e.nombre === 'script' ||
        e.nombre === 'style' ||
        (e.nombre === 'link' &&
          (e.atributos.get('rel') ?? '')
            .toLowerCase()
            .split(/\s+/)
            .some((r) => RELS_GOBERNADOS.has(r))),
    );
    expect(primeraCarga, 'la página debería tener al menos un estilo o script').toBeDefined();
    expect(posicionCsp).toBeLessThan(primeraCarga?.posicion ?? 0);
  });

  it('cada script en línea está cubierto por un hash de la CSP', () => {
    const scriptSrc = /script-src([^;]*)/.exec(csp)?.[1] ?? '';
    for (const contenido of analizarHtml(html).scripts) {
      const hash = `'sha256-${createHash('sha256').update(contenido).digest('base64')}'`;
      expect(scriptSrc, `script en línea sin hash: ${contenido.slice(0, 60)}`).toContain(hash);
    }
  });

  it('tiene la política de referencia', () => {
    const referrer = todas.find(
      (e) => e.nombre === 'meta' && e.atributos.get('name') === 'referrer',
    );
    expect(referrer?.atributos.get('content')).toBe('strict-origin-when-cross-origin');
  });

  it('está en español', () => {
    const raiz = todas.find((e) => e.nombre === 'html');
    expect(raiz?.atributos.get('lang')).toBe('es');
  });

  it('tiene un solo h1', () => {
    expect(todas.filter((e) => e.nombre === 'h1')).toHaveLength(1);
  });

  it('tiene un solo menú «Materias» (popover) y su botón', () => {
    const menus = todas.filter((e) => e.atributos.get('id') === 'menu-materias');
    expect(menus).toHaveLength(1);
    expect(menus[0]?.atributos.has('popover')).toBe(true);
    expect(
      todas.some(
        (e) => e.nombre === 'button' && e.atributos.get('popovertarget') === 'menu-materias',
      ),
    ).toBe(true);
  });

  it('cada libro con transición aparece una sola vez fuera del menú', () => {
    const inicioMenu = html.indexOf('id="menu-materias"');
    const finMenu = html.indexOf('</nav>', inicioMenu);
    const fuera = html.slice(0, inicioMenu) + html.slice(finMenu);
    const materias = [...fuera.matchAll(/data-materia="([a-z0-9-]+)"[^>]*data-transicion/g)].map(
      (m) => m[1],
    );
    // Si cambia el orden de los atributos, la búsqueda no encontraría nada: se exige alguno.
    // La portada, cada ficha y cada cuaderno abierto llevan la tapa compartida.
    if (pagina === 'index.html' || /^materias[\/][^\/]+[\/](abrir[\/])?index\.html$/.test(pagina)) {
      expect(materias.length).toBeGreaterThan(0);
    }
    expect(new Set(materias).size).toBe(materias.length);
  });

  it('las preferencias del pie nacen ocultas (sin JS no se ven)', () => {
    const preferencias = todas.filter((e) => e.atributos.has('data-preferencias'));
    expect(preferencias).toHaveLength(1);
    expect(preferencias[0]?.atributos.has('hidden')).toBe(true);
    const borrar = todas.find((e) => e.atributos.has('data-borrar-datos'));
    expect(borrar?.atributos.has('hidden')).toBe(true);
  });

  it('los enlaces externos son https y llevan noopener noreferrer', () => {
    for (const e of todas.filter((x) => x.nombre === 'a')) {
      const href = e.atributos.get('href') ?? '';
      if (esEnlaceDeFuera(href, pagina)) {
        // Escrito entero y sin espacios: «//host» o « http:» los completa el navegador.
        expect(href, 'enlace externo').toMatch(/^https:\/\/\S+$/);
        expect(e.atributos.get('rel'), href).toBe('noopener noreferrer');
      }
    }
  });

  it('marca como actual, como mucho, una materia del menú (la de su ficha)', () => {
    const actuales = todas.filter((e) => e.atributos.get('aria-current') === 'page');
    const ficha = /^materias\/([a-z0-9-]+)\/index\.html$/.exec(pagina.replaceAll('\\', '/'));
    if (ficha === null) {
      expect(actuales).toHaveLength(0);
    } else {
      expect(actuales).toHaveLength(1);
      expect(actuales[0]?.atributos.get('href')).toBe(`/Cuaderno-Vivo/materias/${ficha[1] ?? ''}/`);
    }
  });

  it('las rutas internas absolutas llevan la base del sitio', () => {
    for (const e of todas) {
      for (const atributo of ['href', 'src']) {
        const valor = e.atributos.get(atributo);
        if (valor?.startsWith('/') === true && !valor.startsWith('//')) {
          expect(valor, `<${e.nombre} ${atributo}>`).toMatch(/^\/Cuaderno-Vivo\//);
        }
      }
    }
  });

  // El resaltado vive en una hoja global: una regla con alcance de un componente
  // (`.c-keyword[data-astro-cid-…]`) no colorea el código de otro.
  // (Si la página no tiene código, no hay nada que comprobar; que el sitio sí use
  // las clases lo exige el test general de dist/.)
  it('cada clase de resaltado que usa la página tiene una regla global en sus estilos', () => {
    const usadas = clasesDeResaltado(todas);
    const hojas = todas
      .filter((e) => e.nombre === 'link' && e.atributos.get('rel') === 'stylesheet')
      .map((e) =>
        leerTexto(DIST, (e.atributos.get('href') ?? '').replace(/^\/Cuaderno-Vivo\//, '')),
      );
    const css = [...hojas, ...analizarHtml(html).estilos].join('\n');
    const tokenDe = new Map(
      Object.values(CLASE_TOKEN).map((c) => [c, `--color-code-${c.replace(/^c-/, '')}`]),
    );
    for (const clase of usadas) {
      const token = tokenDe.get(clase);
      expect(token, `${clase}: clase desconocida`).toBeDefined();
      expect(tieneReglaGlobal(css, clase, token ?? ''), `${clase} sin regla global`).toBe(true);
    }
  });

  // Papel de noche (DESIGN.md §2): las páginas de papel admiten claro y oscuro,
  // con su color de tema por modo, y traen el bloque oscuro solo para pantalla;
  // las de ink (portada y ficha) son oscuras siempre.
  it('modo de color: papel en claro y oscuro (solo en pantalla); ink, solo oscuro', () => {
    const cuerpo = todas.find((e) => e.nombre === 'body');
    const papel = cuerpo?.atributos.get('class')?.split(' ').includes('ambiente-papel') === true;
    const meta = (nombre: string) =>
      todas.filter((e) => e.nombre === 'meta' && e.atributos.get('name') === nombre);
    const css = [
      ...todas
        .filter((e) => e.nombre === 'link' && e.atributos.get('rel') === 'stylesheet')
        .map((e) =>
          leerTexto(DIST, (e.atributos.get('href') ?? '').replace(/^\/Cuaderno-Vivo\//, '')),
        ),
      ...analizarHtml(html).estilos,
    ].join('\n');
    const consultas = [...css.matchAll(/@media([^{]*prefers-color-scheme[^{]*)\{/g)].map((m) =>
      (m[1] ?? '').trim(),
    );
    for (const media of consultas)
      expect(media).toMatch(/^screen and \(prefers-color-scheme: ?dark\)$/);
    if (papel) {
      expect(meta('color-scheme')[0]?.atributos.get('content')).toBe('light dark');
      expect(meta('theme-color').map((e) => e.atributos.get('media'))).toEqual([
        '(prefers-color-scheme: light)',
        '(prefers-color-scheme: dark)',
      ]);
      expect(consultas.length, 'sin bloque del papel de noche').toBeGreaterThan(0);
      // La regla oscura va dentro del @media (fuera de él, el papel sería oscuro siempre).
      expect(css).toMatch(
        /@media screen and \(prefers-color-scheme: ?dark\)\{\.ambiente-papel\{[^}]*--color-paper:var\(--color-paper-noche\)/,
      );
      expect(css).not.toMatch(/\}\.ambiente-papel\{[^}]*--color-paper:var\(--color-paper-noche\)/);
    } else {
      expect(meta('color-scheme')[0]?.atributos.get('content')).toBe('dark');
      expect(meta('theme-color')).toHaveLength(1);
    }
  });

  it('los enlaces internos llevan a un archivo de dist/ y las anclas, a un id de la página', () => {
    const ids = new Set(todas.map((e) => e.atributos.get('id')).filter((id) => id !== undefined));
    for (const e of todas.filter((x) => x.nombre === 'a')) {
      const href = e.atributos.get('href') ?? '';
      if (href.startsWith('#')) {
        expect(ids.has(href.slice(1)), `ancla ${href}`).toBe(true);
      } else if (href.startsWith('/Cuaderno-Vivo/')) {
        const [camino = ''] = href.slice('/Cuaderno-Vivo/'.length).split('#');
        const archivo = camino === '' || camino.endsWith('/') ? `${camino}index.html` : camino;
        expect(existsSync(join(DIST, archivo)), `enlace ${href}`).toBe(true);
      }
    }
  });

  it('cada botón de popover abre un elemento popover de la misma página', () => {
    const popovers = todas.filter((e) => e.atributos.has('popover'));
    const ids = new Set(popovers.map((e) => e.atributos.get('id') ?? ''));
    for (const p of popovers) expect(p.atributos.get('id') ?? '', 'popover sin id').not.toBe('');
    for (const e of todas.filter((x) => x.atributos.has('popovertarget'))) {
      const destino = e.atributos.get('popovertarget') ?? '';
      expect(e.nombre).toBe('button');
      expect(destino, 'popovertarget vacío').not.toBe('');
      expect(ids.has(destino), destino).toBe(true);
    }
  });

  it('no tiene manejadores de eventos ni estilos en atributos', () => {
    for (const e of todas) {
      for (const nombre of e.atributos.keys()) {
        expect(nombre, `<${e.nombre} ${nombre}>`).not.toMatch(/^on[a-z]+$/);
      }
      expect(e.atributos.has('style'), `<${e.nombre} style>`).toBe(false);
    }
  });

  it('cada control de formulario tiene id o name', () => {
    const controles = todas.filter((e) => ['input', 'select', 'textarea'].includes(e.nombre));
    for (const c of controles) {
      const tiene = c.atributos.has('id') || c.atributos.has('name');
      expect(tiene, `<${c.nombre} class="${c.atributos.get('class') ?? ''}">`).toBe(true);
    }
  });

  it('no tiene URL javascript: ni data: (salvo imágenes data: en <img src>)', () => {
    const atributosUrl = [
      'href',
      'src',
      'action',
      'formaction',
      'xlink:href',
      'data',
      'poster',
      'ping',
    ];
    for (const e of todas) {
      const valores: [string, string][] = [];
      for (const atributo of atributosUrl) {
        const v = e.atributos.get(atributo);
        if (v !== undefined) {
          valores.push([atributo, v]);
        }
      }
      for (const atributo of ['srcset', 'imagesrcset']) {
        for (const url of urlsDeSrcset(e.atributos.get(atributo) ?? '')) {
          valores.push([atributo, url]);
        }
      }
      for (const [atributo, crudo] of valores) {
        const valor = normalizar(crudo);
        expect(valor, `<${e.nombre} ${atributo}>`).not.toMatch(/^javascript:/);
        if (valor.startsWith('data:')) {
          expect(
            e.nombre === 'img' && atributo === 'src' && valor.startsWith('data:image/'),
            `<${e.nombre} ${atributo}> con data:`,
          ).toBe(true);
        }
      }
    }
  });
});

// LCP móvil (Hito 3 A): la portada y cada ficha dan prioridad alta a una sola
// imagen (el libro que suele ser el LCP), sin carga diferida.
describe('prioridad de la imagen del LCP', () => {
  const conLibroPrincipal = paginas.filter(
    (p) => p === 'index.html' || /^materias[\/][^\/]+[\/]index\.html$/.test(p),
  );

  it('encuentra la portada y las fichas', () => {
    expect(conLibroPrincipal).toContain('index.html');
    expect(conLibroPrincipal.length).toBeGreaterThan(1);
  });

  it.each(conLibroPrincipal)('%s: una sola imagen con fetchpriority="high", y no diferida', (p) => {
    const altas = etiquetas(leerTexto(DIST, p)).filter(
      (e) => e.nombre === 'img' && e.atributos.get('fetchpriority') === 'high',
    );
    expect(altas).toHaveLength(1);
    expect(altas[0]?.atributos.get('loading')).toBe('eager');
  });

  it('index.html: el primer libro del estante es el de prioridad alta, el segundo eager y el resto lazy', () => {
    // Cada <li data-i> del estante va seguido de la imagen de su libro.
    const porLibro = new Map<number, Etiqueta>();
    let actual: number | undefined;
    for (const e of etiquetas(leerTexto(DIST, 'index.html'))) {
      if (e.nombre === 'li') {
        const i = e.atributos.get('data-i');
        actual = i === undefined ? undefined : Number(i);
      } else if (e.nombre === 'img' && actual !== undefined) {
        porLibro.set(actual, e);
        actual = undefined;
      }
    }
    expect(porLibro.size).toBeGreaterThan(2);
    for (const [i, img] of porLibro) {
      const fp = img.atributos.get('fetchpriority');
      const loading = img.atributos.get('loading');
      if (i === 0) expect([fp, loading]).toEqual(['high', 'eager']);
      else if (i === 1) expect([fp, loading]).toEqual([undefined, 'eager']);
      else expect([fp, loading]).toEqual([undefined, 'lazy']);
    }
  });
});

// Cuaderno abierto (Hito 3 B): existe para cada materia abierta, la ficha lleva a
// él y se lee sin JS (índice, pestañas, mapa con un panel por parada y selector).
describe('cuaderno abierto', () => {
  const abiertos = paginas.filter((p) => /^materias[\/][^\/]+[\/]abrir[\/]index\.html$/.test(p));

  it('existe al menos uno, y la ficha de su materia lleva a él con el botón principal', () => {
    expect(abiertos.length).toBeGreaterThan(0);
    for (const p of abiertos) {
      const slug = p.split(/[\\/]/)[1] ?? '';
      const boton = etiquetas(leerTexto(DIST, `materias/${slug}/index.html`)).find(
        (e) => e.nombre === 'a' && e.atributos.get('class')?.split(' ').includes('boton') === true,
      );
      expect(boton?.atributos.get('href')).toBe(`/Cuaderno-Vivo/materias/${slug}/abrir/`);
    }
  });

  it.each(abiertos)(
    '%s: índice, pestañas, paradas, paneles y selector con las mismas unidades',
    (p) => {
      const todas = etiquetas(leerTexto(DIST, p));
      const contar = (clase: string) =>
        todas.filter((e) => e.atributos.get('class')?.split(' ').includes(clase) === true).length;
      const unidades = contar('indice__renglon');
      expect(unidades).toBeGreaterThan(0);
      expect(contar('pestana')).toBe(unidades);
      expect(contar('parada')).toBe(unidades);
      expect(contar('panel')).toBe(unidades);
      expect(todas.filter((e) => e.nombre === 'details')).toHaveLength(1);
      // Cada panel: su botón de abrir, su «Cerrar» y su título, todos con su propio id.
      const ids = new Set(todas.map((e) => e.atributos.get('id')));
      for (const panel of todas.filter((e) => e.atributos.get('class') === 'panel')) {
        const id = panel.atributos.get('id') ?? '';
        expect(id).toMatch(/^parada-[0-9]+(-[0-9]+)?$/);
        const apuntan = todas.filter((e) => e.atributos.get('popovertarget') === id);
        expect(
          apuntan.map((e) => e.atributos.get('popovertargetaction') ?? 'abrir').sort(),
        ).toEqual(['abrir', 'hide']);
        expect(panel.atributos.get('aria-labelledby')).toBe(`${id}-titulo`);
        expect(ids.has(`${id}-titulo`)).toBe(true);
      }
    },
  );
});

// Páginas de unidad (Hito 3 C): selector de modo nacido oculto (sin JS, Completo),
// un id por subtema del índice y secciones marcadas con sus modos.
// Páginas de unidad del build: materias/<materia>/<0 | 1-1…>/index.html.
const PAGINA_UNIDAD = /^materias\/([a-z0-9-]+)\/(0|[1-9][0-9]?-[1-9][0-9]?)\/index\.html$/;
const PAGINA_REPASO = /^materias\/([a-z0-9-]+)\/repaso\/index\.html$/;
const PAGINA_PARCIAL = /^materias\/([a-z0-9-]+)\/repaso\/parcial-([1-9][0-9]?)\/index\.html$/;
const PAGINA_SIMULACRO = /^materias\/([a-z0-9-]+)\/repaso\/simulacro-([1-9])\/index\.html$/;
const normalizarRuta = (p: string): string => p.split(/[\\/]/).join('/');
const paginasDeUnidad = paginas.map(normalizarRuta).filter((p) => PAGINA_UNIDAD.test(p));
// Contrato de C++ (huecos, trazas, hoja del código núcleo): solo las unidades de las
// materias con ejercicios en cpp/. Las demás (Estadística) cumplen el contrato común.
const MATERIAS_CPP = new Set(listarEjercicios().map((e) => e.split('/')[0] ?? ''));
const paginasDeUnidadCpp = paginasDeUnidad.filter((p) =>
  MATERIAS_CPP.has(PAGINA_UNIDAD.exec(p)?.[1] ?? ''),
);

describe('páginas de unidad', () => {
  const unidades = paginasDeUnidad;

  // Corre siempre, también con 0 unidades publicadas (la suite nunca queda vacía).
  it('ni rotas ni huérfanas: el índice de cada materia y las páginas de unidad coinciden', () => {
    const abiertos = paginas
      .map(normalizarRuta)
      .filter((p) => /^materias\/[a-z0-9-]+\/abrir\/index\.html$/.test(p));
    expect(abiertos.length).toBeGreaterThan(0);
    const enlazadas = new Set<string>();
    for (const abierto of abiertos) {
      const slug = abierto.split('/')[1] ?? '';
      const todas = etiquetas(leerTexto(DIST, abierto));
      const enlaces = todas
        .filter(
          (e) =>
            e.nombre === 'a' &&
            e.atributos.get('class')?.split(' ').includes('indice__enlace') === true,
        )
        .map((e) => e.atributos.get('href') ?? '');
      // Cada unidad publicada del índice es un enlace, y cada enlace lleva a su página (sin rotas).
      const publicadas = todas.filter(
        (e) =>
          e.atributos.get('class')?.split(' ').includes('indice__renglon') === true &&
          e.atributos.get('data-estado') === 'publicada',
      );
      expect(enlaces, `${slug}: enlaces y renglones publicados`).toHaveLength(publicadas.length);
      for (const href of enlaces) {
        const archivo = `${href.replace(/^\/Cuaderno-Vivo\//, '')}index.html`;
        expect(PAGINA_UNIDAD.exec(archivo)?.[1], `${href}: ruta de unidad de ${slug}`).toBe(slug);
        expect(existsSync(join(DIST, archivo)), `${href}: página rota`).toBe(true);
        enlazadas.add(archivo);
      }
    }
    // Cada página de unidad está enlazada desde el índice de su materia (sin huérfanas).
    for (const p of paginasDeUnidad) {
      expect(enlazadas.has(p), `${p}: página de unidad huérfana`).toBe(true);
    }
    expect(enlazadas.size).toBe(paginasDeUnidad.length);
  });

  it.each(unidades)('%s: modos, anclas de subtema y secciones', (p) => {
    const todas = etiquetas(leerTexto(DIST, p));
    const control = todas.filter((e) => e.atributos.has('data-modos-control'));
    expect(control).toHaveLength(1);
    expect(control[0]?.atributos.has('hidden')).toBe(true);
    expect(todas.filter((e) => e.atributos.has('data-modo-opcion'))).toHaveLength(3);

    const ids = new Set(todas.map((e) => e.atributos.get('id')));
    const subtemas = todas
      .filter(
        (e) => e.nombre === 'a' && /^#[0-9]+(-[0-9]+){1,2}$/.test(e.atributos.get('href') ?? ''),
      )
      .map((e) => (e.atributos.get('href') ?? '').slice(1));
    expect(subtemas.length).toBeGreaterThan(0);
    for (const id of subtemas) expect(ids.has(id), `falta el título del subtema #${id}`).toBe(true);

    // Ids únicos: un título del MDX («## Trampas») no puede chocar con una sección fija.
    const todosLosIds = todas.map((e) => e.atributos.get('id')).filter((id) => id !== undefined);
    expect(new Set(todosLosIds).size, 'ids repetidos').toBe(todosLosIds.length);
    // data-modos solo con modos de la lista.
    for (const e of todas.filter((x) => x.atributos.has('data-modos'))) {
      for (const modo of (e.atributos.get('data-modos') ?? '').split(' ')) {
        expect(['completo', 'esencial', 'repaso']).toContain(modo);
      }
    }

    for (const id of [
      'la-frase',
      'la-idea',
      'teoria',
      'trampas',
      'papel',
      'recordar',
      'tarjetas',
    ]) {
      const seccion = todas.find((e) => e.atributos.get('id') === id);
      expect(seccion?.atributos.get('data-modos'), id).toMatch(/\bcompleto\b/);
    }
  });

  // Avance de la visita (Hito 3.4 A, DESIGN.md §4.4): nace en «0 de N», sin
  // subtema actual (lo marca la isla) y con la isla cargada.
  it.each(unidades)('%s: avance de la visita en el índice', (p) => {
    const html = leerTexto(DIST, p);
    const todas = etiquetas(html);
    const indice = html.slice(
      html.indexOf('class="unidad__subtemas'),
      html.indexOf('</nav>', html.indexOf('class="unidad__subtemas')),
    );
    const subtemas = [...indice.matchAll(/<a [^>]*href="#[0-9]+(-[0-9]+){1,2}"/g)].length;
    expect(subtemas).toBeGreaterThan(0);
    for (const atributo of ['data-progreso-donde', 'data-progreso-cuenta', 'data-progreso-barra']) {
      expect(
        todas.filter((e) => e.atributos.has(atributo)),
        atributo,
      ).toHaveLength(1);
    }
    expect(indice).toContain('Aún sin empezar');
    expect(indice).toContain(`0 de ${String(subtemas)} vistos en esta visita`);
    expect(todas.filter((e) => e.atributos.has('aria-current'))).toEqual([]);
    expect(todas.filter((e) => e.atributos.has('data-visto'))).toEqual([]);
  });

  // «Resaltar claves» (Hito 3.1 E, DESIGN.md §5): el interruptor nace oculto y se
  // oculta en Repaso; con claves, cada lista va antes del título siguiente y la
  // página carga la hoja que atenúa con `muted-paper` y no con opacidad.
  it.each(unidades)('%s: interruptor «Resaltar claves», listas de claves y su hoja', (p) => {
    const html = leerTexto(DIST, p);
    const todas = etiquetas(html);
    const control = todas.filter((e) => e.atributos.has('data-claves-control'));
    expect(control).toHaveLength(1);
    expect(control[0]?.atributos.has('hidden')).toBe(true);
    expect(control[0]?.atributos.get('data-modos')).toBe('completo esencial');
    const boton = todas.filter((e) => e.atributos.has('data-resaltar-claves-boton'));
    expect(boton).toHaveLength(1);
    expect(boton[0]?.nombre).toBe('button');
    expect(boton[0]?.atributos.get('type')).toBe('button');
    expect(boton[0]?.atributos.get('aria-pressed')).toBe('false');

    const claves = todas.filter((e) => e.atributos.has('data-clave'));
    const criticos = todas.filter((e) => e.atributos.has('data-critico'));
    const listas = todas.filter((e) => e.atributos.has('data-claves-subtema'));
    if (claves.length === 0) expect(listas).toEqual([]);
    else expect(listas.length).toBeGreaterThan(0);
    for (const lista of listas) expect(lista.atributos.has('data-esencial')).toBe(true);
    for (const critico of criticos) {
      expect(critico.atributos.get('role')).toBe('note');
      expect(critico.atributos.has('data-esencial')).toBe(true);
    }
    // Cada lista cierra su subtema: lo siguiente es un título (el del subtema siguiente o un
    // h1/h2 sin número, que también cierra) o el final de la teoría.
    for (const [i] of [...html.matchAll(/data-claves-subtema/g)].map((m) => [m.index])) {
      const despues = html.slice(html.indexOf('</div>', html.indexOf('</dl>', i)) + 6);
      expect(despues.trimStart(), `lista de claves en ${p}`).toMatch(
        /^(<h[23] id="[0-9]+(-[0-9]+){1,2}"|<h[12][\s>]|<\/section>)/,
      );
    }

    if (claves.length + criticos.length > 0) {
      const css = todas
        .filter((e) => e.nombre === 'link' && e.atributos.get('rel') === 'stylesheet')
        .map((e) =>
          leerTexto(DIST, (e.atributos.get('href') ?? '').replace(/^\/Cuaderno-Vivo\//, '')),
        )
        .join('\n');
      expect(css).toContain('[data-resaltar-claves]');
      expect(css).toMatch(/\[data-resaltar-claves\][^{]*\{color:var\(--color-muted-paper\)/);
      expect(css).toMatch(/:has\(\.clave,\s?\.critico\)/);
    }
  });

  // Hito 3.2 B: claves y críticos en 0.1–0.7 (el piloto del 3.1 E era solo 0.3).
  it('la Unidad 0 lleva sus claves y críticos por subtema, cada subtema con su lista, y nada fuera de la teoría', () => {
    const p = unidades.find((u) => u.startsWith('materias/estructura-de-datos/0/'));
    expect(p).toBeDefined();
    if (p === undefined) return;
    const html = leerTexto(DIST, p);
    const esperado = [
      { claves: 7, criticos: 1 },
      { claves: 6, criticos: 1 },
      { claves: 6, criticos: 2 },
      { claves: 5, criticos: 2 },
      { claves: 7, criticos: 2 },
      { claves: 5, criticos: 1 },
      { claves: 2, criticos: 0 },
    ];
    const cuenta = (texto: string, re: RegExp) => texto.match(re)?.length ?? 0;
    const finTeoria = html.indexOf('id="trampas"');
    expect(finTeoria).toBeGreaterThan(0);
    const inicios = esperado.map((_, i) => html.indexOf(`id="0-${String(i + 1)}"`));
    inicios.forEach((inicio, i) => {
      expect(inicio, `falta 0.${String(i + 1)}`).toBeGreaterThan(0);
      const tramo = html.slice(inicio, inicios[i + 1] ?? finTeoria);
      const donde = `0.${String(i + 1)}`;
      expect(cuenta(tramo, /data-clave(?=[\s>])/g), `${donde}: claves`).toBe(esperado[i]?.claves);
      expect(cuenta(tramo, /data-critico(?=[\s>])/g), `${donde}: críticos`).toBe(
        esperado[i]?.criticos,
      );
      expect(cuenta(tramo, /data-claves-subtema/g), `${donde}: lista`).toBe(1);
    });
    expect(html.slice(0, inicios[0])).not.toMatch(/data-(clave|critico)(?=[\s>])/);
    expect(html.slice(finTeoria)).not.toMatch(/data-(clave|critico)(?=[\s>])/);
  });

  // Navegación (Hito 3.1 B, DESIGN.md §4.4): un solo índice, fuera del encabezado
  // (la rejilla lo pasa a la columna fija), el enlace fijo lleva a él y cada
  // título de subtema enlazado recibe el foco al saltar (tabindex="-1").
  it.each(unidades)('%s: un solo índice de la unidad, enlace fijo y títulos enfocables', (p) => {
    const html = leerTexto(DIST, p);
    const todas = etiquetas(html);
    const indices = todas.filter(
      (e) => e.nombre === 'nav' && e.atributos.get('aria-label') === 'Índice de la unidad',
    );
    expect(indices).toHaveLength(1);
    expect(indices[0]?.atributos.get('id')).toBe('subtemas');

    const articulo = todas.find(
      (e) => e.nombre === 'article' && e.atributos.get('class')?.split(' ').includes('unidad'),
    );
    expect(articulo, 'falta el artículo de la unidad').toBeDefined();
    if (articulo === undefined) return;
    const hijos = hijosDirectos(html, articulo);
    expect(
      hijos.some((e) => e.atributos.get('id') === 'subtemas'),
      'índice fuera del artículo',
    ).toBe(true);
    expect(
      hijos.some((e) => e.atributos.get('class')?.split(' ').includes('unidad__cuerpo') === true),
      'falta el cuerpo',
    ).toBe(true);

    const fijos = todas.filter(
      (e) => e.atributos.get('class')?.split(' ').includes('unidad__ir-subtemas') === true,
    );
    expect(fijos).toHaveLength(1);
    expect(fijos[0]?.nombre).toBe('a');
    expect(fijos[0]?.atributos.get('href')).toBe('#subtemas');
    expect(fijos[0]?.atributos.get('data-modos')).toBe(indices[0]?.atributos.get('data-modos'));

    const destinos = todas
      .filter(
        (e) => e.nombre === 'a' && /^#[0-9]+(-[0-9]+){1,2}$/.test(e.atributos.get('href') ?? ''),
      )
      .map((e) => (e.atributos.get('href') ?? '').slice(1));
    expect(destinos.length).toBeGreaterThan(0);
    for (const id of destinos) {
      const titulo = todas.find((e) => e.atributos.get('id') === id);
      expect(titulo?.nombre, `#${id}`).toMatch(/^h[23]$/);
      expect(titulo?.atributos.get('tabindex'), `#${id} sin tabindex="-1"`).toBe('-1');
    }
  });

  // LCP: el cuerpo espera invisible a la isla de modos, y los módulos corren en el
  // orden del documento. Si otro módulo va antes, la isla espera a que cargue y corra.
  it.each(unidades)('%s: el primer módulo de la página es la isla de modos', (p) => {
    const modulos = etiquetas(leerTexto(DIST, p)).filter(
      (e) => e.nombre === 'script' && e.atributos.get('type') === 'module',
    );
    expect(modulos.length).toBeGreaterThan(0);
    expect(modulos[0]?.atributos.get('src') ?? '').toMatch(/\/PaginaUnidad\.astro_[^/]*\.js$/);
  });

  // Modo Esencial: en la teoría quedan los títulos y los bloques marcados. Un subtema
  // sin ningún bloque esencial dejaría su título solo (cada modo se lee solo).
  it.each(unidades)('%s: cada subtema tiene al menos un bloque esencial', (p) => {
    const html = leerTexto(DIST, p);
    const teoria = etiquetas(html).find((e) => e.atributos.get('id') === 'teoria');
    expect(teoria, 'falta la sección de teoría').toBeDefined();
    if (teoria === undefined) return;
    // Solo cuentan los hijos directos: el CSS oculta en Esencial todo hijo directo
    // sin la marca, aunque tenga dentro un bloque marcado.
    const hijos = hijosDirectos(html, teoria);
    const esSubtema = (e: Etiqueta) =>
      (e.nombre === 'h2' || e.nombre === 'h3') &&
      /^[0-9]+(-[0-9]+){1,2}$/.test(e.atributos.get('id') ?? '');
    const titulos = hijos.flatMap((e, i) => (esSubtema(e) ? [{ e, i }] : []));
    expect(titulos.length).toBeGreaterThan(0);
    titulos.forEach(({ e, i }, k) => {
      const hasta = titulos[k + 1]?.i ?? hijos.length;
      const esenciales = hijos.slice(i + 1, hasta).filter((x) => x.atributos.has('data-esencial'));
      expect(
        esenciales.length,
        `subtema #${e.atributos.get('id') ?? ''} sin bloque esencial`,
      ).toBeGreaterThan(0);
    });
  });

  // Lo mismo para cada apartado (h3) de la teoría, hasta el siguiente título. La lista
  // «Claves de este subtema» no cuenta: es esencial siempre y taparía un apartado vacío.
  it.each(unidades)('%s: cada apartado (h3) de la teoría tiene un bloque esencial', (p) => {
    const html = leerTexto(DIST, p);
    const teoria = etiquetas(html).find((e) => e.atributos.get('id') === 'teoria');
    if (teoria === undefined) throw new Error('falta la sección de teoría');
    const hijos = hijosDirectos(html, teoria);
    const esTitulo = (e: Etiqueta) => e.nombre === 'h2' || e.nombre === 'h3';
    const apartados = hijos.flatMap((e, i) => (e.nombre === 'h3' ? [{ e, i }] : []));
    expect(apartados.length).toBeGreaterThan(0);
    for (const { e, i } of apartados) {
      const fin = hijos.findIndex((x, j) => j > i && esTitulo(x));
      const tramo = hijos.slice(i + 1, fin === -1 ? hijos.length : fin);
      const esenciales = tramo.filter(
        (x) => x.atributos.has('data-esencial') && !x.atributos.has('data-claves-subtema'),
      );
      expect(
        esenciales.length,
        `apartado #${e.atributos.get('id') ?? ''} sin bloque esencial`,
      ).toBeGreaterThan(0);
    }
  });
});

// Simuladores (Hito 3 D): versión estática visible sin JS y parte viva nacida oculta.
describe('simuladores de memoria', () => {
  const conSimulador = paginas.filter((p) => leerTexto(DIST, p).includes('data-simulador='));

  // Corre siempre (la suite nunca queda vacía): un simulador solo vive en una página de unidad.
  it('solo hay simuladores en páginas de unidad', () => {
    for (const p of conSimulador) {
      expect(paginasDeUnidad, `${p}: simulador fuera de una unidad`).toContain(normalizarRuta(p));
    }
  });

  // Hito 3.3 A1: las dos caras están en el HTML sin hidden; el CSS elige (estática
  // sin JS, viva con JS desde el principio). Nada arranca solo.
  it.each(conSimulador)('%s: las dos caras sin hidden, código con caja, sin arranque', (p) => {
    const html = leerTexto(DIST, p);
    const todas = etiquetas(html);
    const con = (atributo: string) => todas.filter((e) => e.atributos.has(atributo));
    for (const cara of ['data-sim-estatico', 'data-sim-vivo', 'data-sim-controles']) {
      expect(con(cara).length, cara).toBeGreaterThan(0);
      expect(
        con(cara).every((e) => !e.atributos.has('hidden')),
        cara,
      ).toBe(true);
    }
    // Una caja enfocable por panel, con nombre.
    expect(con('data-sim-caja').length).toBe(con('data-sim-panel').length);
    expect(
      con('data-sim-caja').every(
        (e) => e.atributos.get('tabindex') === '0' && e.atributos.get('role') === 'region',
      ),
    ).toBe(true);
    // Cada tramo de relleno tiene su resumen, y cada resumen, sus líneas.
    const tramos = new Set(con('data-relleno').map((e) => e.atributos.get('data-relleno')));
    const resumenes = new Set(
      con('data-sim-resumen').map((e) => e.atributos.get('data-sim-resumen')),
    );
    expect([...tramos].sort()).toEqual([...resumenes].sort());
    // Nace con la etiqueta «Reproducir»: nunca arranca solo.
    expect(html).toMatch(/data-sim-accion="reproducir"[^>]*>\s*Reproducir\s*</);
  });

  it('la Unidad 0 tiene la vista enfocada en sus tres escenarios con relleno', () => {
    const u0 = conSimulador.find(
      (p) => normalizarRuta(p) === 'materias/estructura-de-datos/0/index.html',
    );
    expect(u0).toBeDefined();
    const html = u0 === undefined ? '' : leerTexto(DIST, u0);
    const resumenes = etiquetas(html)
      .filter((e) => e.atributos.has('data-sim-resumen'))
      .map((e) => e.atributos.get('data-sim-resumen'));
    expect(resumenes).toEqual(['30-39', '37-42', '27-36', '42-46', '56-65', '67-70']);
  });

  // Hito 3.3 A2: pausas de predicción en tres simuladores (tarjeta oculta para la
  // isla; sin JS, preguntas con la respuesta plegada).
  it('la Unidad 0 tiene nueve pausas de predicción, ninguna abierta', () => {
    const u0 = conSimulador.find(
      (p) => normalizarRuta(p) === 'materias/estructura-de-datos/0/index.html',
    );
    const html = u0 === undefined ? '' : leerTexto(DIST, u0);
    const todas = etiquetas(html);
    const cajas = todas.filter((e) => e.atributos.has('data-sim-pausa'));
    expect(cajas).toHaveLength(3);
    expect(cajas.every((e) => e.atributos.has('hidden'))).toBe(true);
    expect(todas.filter((e) => e.atributos.get('class') === 'sim__predice-item')).toHaveLength(9);
    const respuestas = todas.filter(
      (e) => e.nombre === 'details' && e.atributos.get('class') === 'sim__predice-respuesta',
    );
    expect(respuestas).toHaveLength(9);
    expect(respuestas.some((e) => e.atributos.has('open'))).toBe(false);
  });

  // Líneas largas partidas con sangría colgante (Hito 3.1 B): cada línea de código
  // lleva una sangría que codigo.css sabe pintar (par, de 0 al tope).
  it.each(conSimulador)('%s: cada línea de código se parte con una sangría conocida', (p) => {
    const lineas = etiquetas(leerTexto(DIST, p)).filter(
      (e) => e.nombre === 'code' && e.atributos.get('class')?.split(' ').includes('linea-partida'),
    );
    expect(lineas.length).toBeGreaterThan(0);
    for (const l of lineas) {
      const n = Number(l.atributos.get('data-sangria'));
      expect(Number.isInteger(n) && n >= 0 && n <= SANGRIA_MAXIMA && n % 2 === 0, String(n)).toBe(
        true,
      );
    }
    // Sin desplazamiento horizontal, la lista de código no es parada de Tab (las
    // flechas del teclado son del simulador).
    const listas = etiquetas(leerTexto(DIST, p)).filter(
      (e) => e.nombre === 'ol' && e.atributos.get('class')?.split(' ').includes('sim__lineas'),
    );
    expect(listas.length).toBeGreaterThan(0);
    expect(listas.filter((e) => e.atributos.has('tabindex'))).toEqual([]);
  });
});

// Andamiaje de la Unidad 0 (Hito 3.2 C): «Primera victoria» al inicio de 0.3,
// cinco fichas «Antes de tocar el teclado» (dos en la teoría, solo en Completo;
// una por propuesto) y las pistas por nivel. Todo estático, sin nada abierto.
describe('Primera victoria, Antes de tocar el teclado y pistas por nivel', () => {
  const u0 = paginas.find((p) => normalizarRuta(p) === 'materias/estructura-de-datos/0/index.html');
  const html = u0 === undefined ? '' : leerTexto(DIST, u0);
  const teoria = html.slice(html.indexOf('id="teoria"'), html.indexOf('id="practica"'));

  it('la Unidad 0 existe y tiene teoría y práctica', () => {
    expect(u0).toBeDefined();
    expect(teoria.length).toBeGreaterThan(0);
  });

  it('una Primera victoria, al inicio de 0.3 (antes de la definición de puntero) y visible en Esencial', () => {
    const victorias = etiquetas(html).filter(
      (e) => e.nombre === 'section' && (e.atributos.get('class') ?? '').startsWith('victoria'),
    );
    expect(victorias).toHaveLength(1);
    expect(victorias[0]?.atributos.has('data-esencial')).toBe(true);
    const inicio03 = teoria.indexOf('0.3 Punteros y referencias');
    const victoria = teoria.indexOf('Primera victoria · 60 segundos');
    expect(inicio03).toBeGreaterThan(0);
    expect(victoria).toBeGreaterThan(inicio03);
    expect(victoria).toBeLessThan(teoria.indexOf('definicion__termino', inicio03));
  });

  it('cinco fichas: Nodo y Arreglo en la teoría (sin esencial) y una en cada propuesto', () => {
    const fichas = etiquetas(html).filter((e) => e.atributos.has('data-antes-del-teclado'));
    expect(fichas).toHaveLength(5);
    expect(fichas.some((f) => f.atributos.has('data-esencial'))).toBe(false);
    expect(teoria.match(/data-antes-del-teclado/g)).toHaveLength(2);
    const practica = html.slice(html.indexOf('id="practica"'));
    const tarjetas = practica.split(/<article class="propuesto[ "]/).slice(1);
    expect(tarjetas).toHaveLength(3);
    for (const t of tarjetas) {
      const ficha = t.indexOf('data-antes-del-teclado');
      expect(ficha).toBeGreaterThan(t.indexOf('propuesto__enunciado'));
      expect(ficha).toBeLessThan(t.indexOf('Pista 1 de 3'));
    }
  });

  it('cada propuesto tiene sus tres pistas por nivel y la solución, todo cerrado', () => {
    const practica = html.slice(html.indexOf('id="practica"'));
    for (const n of ['En papel', 'En memoria', 'Estructura']) {
      expect(practica.match(new RegExp(` · ${n}`, 'g')), n).toHaveLength(3);
    }
    expect(practica.match(/Solución · código completo/g)).toHaveLength(3);
    expect(etiquetas(html).some((e) => e.nombre === 'details' && e.atributos.has('open'))).toBe(
      false,
    );
  });
});

// Estudio (Hito 3.1 C): sustituye a «línea por línea». Nace sin nada elegido y
// se lee entero sin JS; sus ids no chocan (los cubre el test de ids únicos).
describe('Estudio', () => {
  const conEstudio = paginas.filter((p) => leerTexto(DIST, p).includes('data-estudio'));

  // Corre siempre: un Estudio solo vive en una página de unidad, y la Unidad 0 tiene seis.
  it('solo en páginas de unidad, y la Unidad 0 tiene cinco archivos y dos diagramas', () => {
    for (const p of conEstudio) {
      expect(paginasDeUnidad, `${p}: Estudio fuera de una unidad`).toContain(normalizarRuta(p));
    }
    const u0 = paginas.find(
      (p) => normalizarRuta(p) === 'materias/estructura-de-datos/0/index.html',
    );
    expect(u0).toBeDefined();
    const bloques = etiquetas(leerTexto(DIST, u0 ?? '')).filter((e) =>
      e.atributos.has('data-estudio'),
    );
    expect(bloques.map((b) => b.atributos.get('data-estudio-tipo'))).toEqual([
      'codigo',
      'codigo',
      'codigo',
      'codigo',
      'codigo',
      'uml',
      'uml',
    ]);
  });

  it.each(conEstudio)(
    '%s: cada bloque nace sin nada elegido, con su ayuda sin hidden y una entrada por tramo',
    (p) => {
      const html = leerTexto(DIST, p);
      expect(etiquetas(html).some((e) => e.atributos.has('data-activa'))).toBe(false);
      // Un Estudio no tiene secciones dentro: el bloque va hasta su primer </section>.
      const bloques = html
        .split(/<section class="estudio"/)
        .slice(1)
        .map((parte) => parte.slice(0, parte.indexOf('</section>')));
      expect(bloques.length).toBeGreaterThan(0);
      for (const bloque of bloques) {
        const todas = etiquetas(bloque);
        const ayudas = todas.filter((e) => e.atributos.has('data-estudio-ayuda'));
        expect(ayudas).toHaveLength(1);
        // La muestra el CSS con JS desde el primer pintado (Hito 4 P1).
        expect(ayudas[0]?.atributos.has('hidden')).toBe(false);
        expect(todas.filter((e) => e.atributos.has('data-estudio-estado'))).toHaveLength(1);
        const tramos = new Set(
          todas
            // Líneas del código (<li>) o partes del diagrama (<g>).
            .filter((e) => (e.nombre === 'li' || e.nombre === 'g') && e.atributos.has('data-tramo'))
            .map((e) => e.atributos.get('data-tramo')),
        );
        const entradas = todas.filter((e) => e.atributos.has('data-entrada'));
        expect(tramos.size).toBeGreaterThan(0);
        expect(entradas).toHaveLength(tramos.size);
      }
    },
  );

  // Un bloque no debe repetir como título el encabezado del MDX que lo presenta.
  it.each(paginasDeUnidad)('%s: ningún título repite el encabezado que lo precede', (p) => {
    const html = leerTexto(DIST, p);
    const titulos = [...html.matchAll(/<(h[2-4])\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) =>
      (m[2] ?? '').replace(/<[^>]+>/g, '').trim(),
    );
    titulos.forEach((t, i) => {
      if (i > 0) expect(t, `«${t}» repetido`).not.toBe(titulos[i - 1]);
    });
  });
});

describe('práctica', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Corre siempre (la suite nunca queda vacía): los archivos de huecos no se publican.
  it('ningún archivo .huecos, .bug ni .bug2 llega a dist/, ni la marca de la culpable', () => {
    const archivos = listarArchivos(DIST);
    expect(
      archivos.filter((a) => a.endsWith('.huecos') || a.endsWith('.bug') || a.endsWith('.bug2')),
    ).toEqual([]);
    for (const p of paginas) expect(leerTexto(DIST, p), p).not.toContain('⟦culpable⟧');
  });

  it.each(paginasDeUnidad)('%s: práctica solo en Completo, con su parte viva lista', (p) => {
    const todas = etiquetas(leerTexto(DIST, p));
    const seccion = todas.find((e) => e.atributos.get('id') === 'practica');
    expect(seccion?.atributos.get('data-modos')).toBe('completo');
    // El quiz se pinta desde el build (Hito 4 P1), con «Comprobar» inactivo hasta montar.
    const quiz = todas.filter((e) => e.atributos.has('data-quiz-vivo'));
    expect(quiz.length).toBeGreaterThan(0);
    expect(quiz.some((e) => e.atributos.has('hidden'))).toBe(false);
    const comprobar = todas.filter((e) =>
      e.atributos.get('class')?.split(' ').includes('quiz__accion'),
    );
    expect(comprobar.length).toBe(quiz.length);
    expect(comprobar.every((e) => e.atributos.get('aria-disabled') === 'true')).toBe(true);
    // Sin JS, las respuestas y las preguntas del quiz se leen.
    expect(todas.filter((e) => e.atributos.has('data-quiz-respuesta')).length).toBeGreaterThan(4);
  });

  it.each(paginasDeUnidadCpp)('%s: práctica de C++ con huecos y trazas listos', (p) => {
    const todas = etiquetas(leerTexto(DIST, p));
    for (const vivo of ['data-huecos-vivo', 'data-traza-vivo']) {
      const partes = todas.filter((e) => e.atributos.has(vivo));
      expect(partes.length, vivo).toBeGreaterThan(0);
      expect(
        partes.every((e) => e.atributos.has('hidden')),
        vivo,
      ).toBe(true);
    }
    // Sin JS, cada parte se lee: los huecos del nivel 1, las respuestas y las preguntas.
    expect(todas.some((e) => e.atributos.has('data-huecos-estatico'))).toBe(true);
    expect(todas.filter((e) => e.atributos.has('data-quiz-respuesta')).length).toBeGreaterThan(4);
  });

  // La isla arma los tres niveles con lo que hay en el HTML estático: aquí se lee
  // igual que ella y se compara con los archivos de cpp/, hueco por hueco.
  const fuentesDeHuecos = new Map(
    listarEjercicios().flatMap((ruta) =>
      leerMeta(ruta)
        .archivos.filter((archivo) => tieneHuecos(ruta, archivo))
        .map((archivo) => [
          `huecos-${ruta.replaceAll('/', '-')}-${archivo.replace('.', '-').toLowerCase()}`,
          { ruta, archivo },
        ]),
    ),
  );
  /** Texto visible de un trozo de HTML del build: sin etiquetas y con las entidades resueltas. */
  const textoPlano = (html: string): string => decodificarEntidades(html.replace(/<[^>]*>/g, ''));

  it.each(paginasDeUnidadCpp)('%s: sus huecos, respuestas y etiquetas son los de cpp/', (p) => {
    const pagina = leerTexto(DIST, p);
    const bloques = etiquetas(pagina).filter((e) => e.atributos.has('data-huecos'));
    expect(bloques.length).toBeGreaterThan(0);
    for (const bloque of bloques) {
      const id = bloque.atributos.get('data-huecos') ?? '';
      const fuente = fuentesDeHuecos.get(id);
      expect(fuente, id).toBeDefined();
      if (fuente === undefined) continue;
      const html = pagina.slice(bloque.posicion, pagina.indexOf('</section>', bloque.posicion));
      const inicio = html.indexOf('<pre');
      const estatico = html.slice(inicio, html.indexOf('</pre>', inicio));
      const todas = etiquetas(estatico);
      const lineas = todas.filter((e) =>
        (e.atributos.get('class') ?? '').split(' ').includes('huecos__linea'),
      );
      const leidos = todas
        .filter((e) => e.atributos.has('data-hueco'))
        .map((e): HuecoLeido => ({
          nivel: e.atributos.get('data-hueco') === '1' ? 1 : 2,
          linea: lineas.filter((l) => l.posicion < e.posicion).length,
          respuesta: e.atributos.get('data-respuesta') ?? '',
          aceptadas: e.atributos.get('data-aceptadas') ?? '',
        }));

      const real = leerArchivo(fuente.ruta, fuente.archivo);
      const archivo = leerHuecosDe(fuente.ruta, fuente.archivo);
      const esperados = archivo.lineas.flatMap((segmentos, i) =>
        segmentos.flatMap((s) =>
          s.tipo === 'hueco'
            ? [
                {
                  nivel: s.nivel,
                  linea: i + 1,
                  respuesta: s.respuesta,
                  aceptadas: unirFormas(formasAceptadas(s.respuesta)),
                },
              ]
            : [],
        ),
      );
      expect(leidos, id).toEqual(esperados);
      expect(lineas, id).toHaveLength(archivo.lineas.length);
      for (const h of leidos) {
        expect(revisarHueco(h.respuesta, separarFormas(h.aceptadas)), `${id}: ${h.respuesta}`).toBe(
          'bien',
        );
      }

      // Las etiquetas, escritas aquí aparte: numeradas por nivel y con la línea del archivo.
      for (const nivel of [1, 2] as const) {
        const suyos = esperados.filter((h) => h.nivel <= nivel);
        const campos = camposDeNivel(leidos, nivel, id).filter((c) => c !== undefined);
        expect(
          campos.map((c) => [c.id, c.etiqueta, c.respuesta, c.aceptadas]),
          `${id}, nivel ${String(nivel)}`,
        ).toEqual(
          suyos.map((h, i) => [
            `${id}-n${String(nivel)}-h${String(i + 1)}`,
            `Hueco ${String(i + 1)} de ${String(suyos.length)}, línea ${String(h.linea)}`,
            h.respuesta,
            h.aceptadas,
          ]),
        );
      }

      // Nivel 3: las líneas esperadas salen del código de «Ver las respuestas».
      const vistas = [
        ...html.matchAll(/<pre[^>]* data-vista="([a-z]+)"[^>]*>([\s\S]*?)<\/pre>/g),
      ].map((m) => [m[1] ?? '', textoPlano(m[2] ?? '')] as const);
      const punteros = vistas.find(([v]) => v !== 'corchetes')?.[1] ?? '';
      const corchetes = vistas.find(([v]) => v === 'corchetes')?.[1] ?? punteros;
      expect(esperadasDeVistas(punteros, corchetes), id).toEqual(lineasEsperadas(real));

      // El HTML no repite el código: los campos y las líneas esperadas los arma la isla.
      expect(html).not.toContain('huecos__campo"');
      expect(html).not.toContain('data-esperadas');
    }
  });

  // Y la isla de verdad, montada sobre ese HTML: lo que ve y escribe el lector.
  it.each(paginasDeUnidadCpp)('%s: la isla arma los tres niveles de sus huecos', (p) => {
    vi.stubGlobal('document', { createElement: (nombre: string) => new Elemento(nombre) });
    vi.stubGlobal('HTMLElement', Elemento);
    const pagina = leerTexto(DIST, p);
    for (const { posicion, atributos } of etiquetas(pagina).filter((e) =>
      e.atributos.has('data-huecos'),
    )) {
      const id = atributos.get('data-huecos') ?? '';
      const fuente = fuentesDeHuecos.get(id);
      if (fuente === undefined) throw new Error(`${id}: sin archivo de huecos.`);
      const cierre = '</section>';
      const raiz = leerElemento(
        pagina.slice(posicion, pagina.indexOf(cierre, posicion) + cierre.length),
      );
      const uno = (selector: string, en = raiz): Elemento => {
        const e = en.querySelector(selector);
        if (e === null) throw new Error(`${id}: falta ${selector}.`);
        return e;
      };
      montarHuecos(raiz as unknown as HTMLElement);
      expect(raiz.hasAttribute('data-montado')).toBe(true);
      expect(uno('[data-huecos-estatico]').hidden).toBe(true);
      expect(uno('[data-huecos-vivo]').hidden).toBe(false);

      const reales = leerArchivo(fuente.ruta, fuente.archivo).replace(/\n$/, '').split('\n');
      const segmentos = leerHuecosDe(fuente.ruta, fuente.archivo).lineas;
      for (const nivel of [1, 2] as const) {
        uno(`[data-nivel="${String(nivel)}"]`).click();
        const panel = uno(`[data-huecos-panel="${String(nivel)}"]`);
        expect(panel.hidden).toBe(false);
        const lineas = uno('[data-huecos-lineas]', panel).children;
        expect(lineas).toHaveLength(reales.length);
        const campos = panel.querySelectorAll('input[data-aceptadas]');
        const suyos = segmentos.flatMap((l, i) =>
          l.flatMap((s) =>
            s.tipo === 'hueco' && s.nivel <= nivel
              ? [{ linea: i + 1, respuesta: s.respuesta, formas: formasAceptadas(s.respuesta) }]
              : [],
          ),
        );
        expect(campos).toHaveLength(suyos.length);
        // Cada campo, con la etiqueta que lo nombra justo antes y la marca justo después.
        expect(
          panel.querySelectorAll('label').map((l) => [l.getAttribute('for'), l.textContent]),
        ).toEqual(
          suyos.map((h, i) => [
            campos[i]?.id,
            `Hueco ${String(i + 1)} de ${String(suyos.length)}, línea ${String(h.linea)}`,
          ]),
        );
        expect(campos.every((c) => c.nextElementSibling?.hasAttribute('data-marca'))).toBe(true);
        expect(campos.every((c) => c.getAttribute('maxlength') === '120')).toBe(true);
        // Con las respuestas en su sitio, cada línea es la del archivo, con su sangría.
        lineas.forEach((linea, i) => {
          const copia = linea.cloneNode(true);
          for (const l of copia.querySelectorAll('label')) l.quitar();
          for (const c of copia.querySelectorAll('input')) {
            c.textContent = c.getAttribute('data-respuesta') ?? '';
          }
          expect(copia.textContent, `${id}, línea ${String(i + 1)}`).toBe(reales[i]);
          const sangria = sangriaDe([{ texto: reales[i] ?? '', clase: undefined }]);
          expect(linea.getAttribute('data-sangria')).toBe(sangria > 0 ? String(sangria) : null);
        });
        // Toda forma aceptada se da por buena, y otra cosa no.
        const resultado = uno('[data-resultado]', panel);
        const revisar = uno('[data-accion="revisar"]', panel);
        for (let k = 0; k < Math.max(...suyos.map((h) => h.formas.length)); k += 1) {
          campos.forEach((c, i) => {
            c.value = suyos[i]?.formas[k] ?? suyos[i]?.respuesta ?? '';
          });
          revisar.click();
          expect(resultado.getAttribute('data-estado'), `${id}: ${resultado.textContent}`).toBe(
            'bien',
          );
        }
        for (const c of campos) c.value = 'otra_cosa';
        revisar.click();
        expect(resultado.textContent).toContain(`✗ 0 de ${String(suyos.length)} correctas`);
      }

      // Nivel 3: la primera línea que cuenta, escrita sola, es correcta; y la solución.
      uno('[data-nivel="3"]').click();
      const panel = uno('[data-huecos-panel="3"]');
      // Como el navegador, el selector empieza en su primera opción: el archivo entero o,
      // si no cabe en el área, su primera función.
      const opciones = panel.querySelectorAll('option').map((o) => o.getAttribute('value') ?? '');
      const selector = panel.querySelector('select[data-que]');
      if (selector !== null) selector.value = opciones[0] ?? '';
      const tramos = (opciones.length === 0 ? [''] : opciones).map((valor): [number, number] => {
        const [desde = 1, hasta = reales.length] = valor === '' ? [] : valor.split('-').map(Number);
        return [desde, hasta];
      });
      for (const [desde, hasta] of tramos) {
        const tramo = reales.slice(desde - 1, hasta);
        expect(validarTextoPractica(tramo.join('\n'), TOPES_PRACTICA.memoria).ok, id).toBe(true);
      }
      const [desde, hasta] = tramos[0] ?? [1, reales.length];
      const cuentan = lineasEsperadas(reales.join('\n'))
        .slice(desde - 1, hasta)
        .filter((l) => l.aceptadas.length > 0);
      uno('textarea', panel).value = cuentan[0]?.texto ?? '';
      uno('[data-accion="revisar-memoria"]', panel).click();
      expect(uno('[data-resultado]', panel).textContent).toContain(
        `1 de ${String(cuentan.length)} líneas correctas`,
      );
      uno('[data-accion="solucion"]', panel).click();
      expect(uno('[data-solucion]', panel).hidden).toBe(false);
      expect(uno('[data-solucion] pre', panel).textContent).toBe(reales.join('\n'));
    }
  });

  // Hito 3.3 B: Problema de Parsons en la Unidad 0, antes de los huecos.
  it('la Unidad 0 tiene su Parsons: dos caras sin hidden, controles inactivos y solución', () => {
    const u0 = paginasDeUnidad.find((p) => p === 'materias/estructura-de-datos/0/index.html');
    expect(u0).toBeDefined();
    const html = u0 === undefined ? '' : leerTexto(DIST, u0);
    const todas = etiquetas(html);
    const con = (atributo: string) => todas.filter((e) => e.atributos.has(atributo));
    expect(con('data-parsons')).toHaveLength(1);
    for (const cara of ['data-parsons-estatico', 'data-parsons-vivo']) {
      expect(con(cara), cara).toHaveLength(1);
      expect(
        con(cara).every((e) => !e.atributos.has('hidden')),
        cara,
      ).toBe(true);
    }
    // Antes de los huecos, dentro de la Práctica.
    const posicion = (atributo: string) => con(atributo)[0]?.posicion ?? -1;
    const practica = todas.find((e) => e.atributos.get('id') === 'practica')?.posicion ?? -1;
    expect(practica).toBeGreaterThan(-1);
    expect(posicion('data-parsons')).toBeGreaterThan(practica);
    expect(posicion('data-parsons')).toBeLessThan(posicion('data-huecos'));
    // Seis bloques con su lugar y dos que no van, en un orden que no es el de la solución.
    const lugares = con('data-bloque').map((e) => e.atributos.get('data-lugar'));
    expect([...lugares].sort()).toEqual(['0', '1', '2', '3', '4', '5', 'no-va', 'no-va']);
    expect(lugares.filter((l) => l !== 'no-va')).not.toEqual(['0', '1', '2', '3', '4', '5']);
    // Hasta montar, todos los controles inactivos y fuera del orden de Tab.
    const inactivos = con('data-parsons-inactivo');
    // Por bloque: agarre, ↑, ↓ y «No va»; más Comprobar y Empezar de nuevo.
    expect(inactivos).toHaveLength(8 * 4 + 2);
    expect(con('data-agarre')).toHaveLength(8);
    expect(
      inactivos.every(
        (e) => e.atributos.get('aria-disabled') === 'true' && e.atributos.get('tabindex') === '-1',
      ),
    ).toBe(true);
    // Los distractores llevan su porqué; los bloques reales, no.
    expect(con('data-porque').map((e) => e.atributos.get('data-lugar'))).toEqual([
      'no-va',
      'no-va',
    ]);
    // La solución, plegada, con el porqué del orden.
    expect(html).toMatch(/<summary[^>]*>Ver la solución<\/summary>/);
    expect(html).toContain('En este curso copio siempre antes de liberar');
    // La etiqueta, con sus espacios (sin «2sobran» por un salto de línea en el componente).
    expect(html).toMatch(/>\s*Ordena el código · 8 líneas, 2 sobran\s*</);
  });

  // Hito 3.3 C: «Encuentra el bug» en la Unidad 0, tras las trazas y antes de los propuestos.
  it('la Unidad 0 tiene su «Encuentra el bug»: dos caras, líneas inactivas y una parada', () => {
    const u0 = paginasDeUnidad.find((p) => p === 'materias/estructura-de-datos/0/index.html');
    expect(u0).toBeDefined();
    const html = u0 === undefined ? '' : leerTexto(DIST, u0);
    const todas = etiquetas(html);
    const con = (atributo: string) => todas.filter((e) => e.atributos.has(atributo));
    const bloque = con('data-bug');
    expect(bloque).toHaveLength(1);
    expect(bloque[0]?.atributos.get('data-culpable')).toBe('61');
    for (const cara of ['data-bug-estatico', 'data-bug-vivo']) {
      expect(con(cara), cara).toHaveLength(1);
      expect(
        con(cara).every((e) => !e.atributos.has('hidden')),
        cara,
      ).toBe(true);
    }
    // Después de la última traza y antes de los propuestos.
    const posicion = (e: Etiqueta | undefined) => e?.posicion ?? -1;
    const trazas = con('data-traza');
    expect(posicion(bloque[0])).toBeGreaterThan(posicion(trazas.at(-1)));
    const propuestos = todas.find((e) => e.atributos.get('id')?.startsWith('propuestos') === true);
    expect(propuestos).toBeDefined();
    expect(posicion(bloque[0])).toBeLessThan(posicion(propuestos));
    // Ocho líneas elegibles (la llave de la 62 no), cada una con su explicación;
    // una sola marcada como primera parada de Tab; todo inactivo hasta montar.
    // data-linea también lo usan Estudio y el simulador: solo las del bloque.
    const elegibles = con('data-linea').filter(
      (e) => e.atributos.get('class')?.includes('bug__linea--elegible') === true,
    );
    expect(elegibles.map((e) => e.atributos.get('data-linea'))).toEqual([
      '57',
      '58',
      '59',
      '60',
      '61',
      '63',
      '64',
      '65',
    ]);
    expect(elegibles.every((e) => (e.atributos.get('data-explicacion') ?? '').length > 10)).toBe(
      true,
    );
    expect(con('data-primera').map((e) => e.atributos.get('data-linea'))).toEqual(['57']);
    expect(
      con('data-bug-inactivo').every(
        (e) => e.atributos.get('aria-disabled') === 'true' && e.atributos.get('tabindex') === '-1',
      ),
    ).toBe(true);
    expect(con('data-bug-inactivo')).toHaveLength(9);
    // La respuesta plegada, con la línea, la causa y la corrección.
    expect(html).toMatch(/<summary[^>]*>Ver la línea culpable<\/summary>/);
    expect(html).toContain('aux-&gt;getSig() lee memoria liberada');
  });

  // Hito 6 P8: cada «Encuentra el bug» publicado lleva la etiqueta que vale para
  // fallos de memoria y de lógica; la vieja ya no sale en ninguna página.
  it('cada «Encuentra el bug» publicado lleva la etiqueta «una línea falla»', () => {
    let bloques = 0;
    for (const pagina of paginasDeUnidad) {
      const html = leerTexto(DIST, pagina);
      const enPagina = etiquetas(html).filter((e) => e.atributos.has('data-bug')).length;
      const etiquetadas = html.match(
        /<p class="bug__etiqueta vivo__etiqueta"[^>]*>Encuentra el bug · una línea falla<\/p>/g,
      );
      expect(etiquetadas?.length ?? 0, pagina).toBe(enPagina);
      expect(html, pagina).not.toContain('Encuentra el bug · un fallo de memoria');
      bloques += enPagina;
    }
    // 13 al cerrar el Hito 5; lo que importa es la igualdad de cada página.
    expect(bloques).toBeGreaterThan(0);
  });
});

describe('archivos de descarga del código', () => {
  const descargas = listarArchivos(DIST).filter((a) => a.startsWith('descargas/'));

  // Corre siempre: los ejercicios de cpp/ existen desde el Hito 1.
  it('cada archivo de cada ejercicio está, idéntico al de cpp/ (y su vista con corchetes si cambia)', () => {
    const esperados = new Map<string, string>();
    for (const ejercicio of listarEjercicios()) {
      for (const archivo of leerMeta(ejercicio).archivos) {
        const texto = leerArchivo(ejercicio, archivo);
        esperados.set(rutaDescarga(ejercicio, 'punteros', archivo), texto);
        const corchetes = aCorchetes(texto);
        if (corchetes !== texto) {
          esperados.set(rutaDescarga(ejercicio, 'corchetes', archivo), corchetes);
        }
      }
    }
    expect(esperados.size).toBeGreaterThan(0);
    expect([...descargas].sort()).toEqual([...esperados.keys()].sort());
    for (const [ruta, texto] of esperados) {
      expect(readFileSync(join(DIST, ruta)), ruta).toEqual(Buffer.from(texto, 'utf8'));
    }
  });

  it('cada enlace de descarga de las páginas lleva a uno de esos archivos, con su nombre', () => {
    // Las páginas de Estadística enlazan a sus propias descargas (ejercicios de R);
    // las demás, a las de C++.
    const descargasEstadistica = listarArchivos(DIST).filter((a) =>
      a.startsWith('materias/estadistica/descargas/'),
    );
    for (const p of paginas) {
      const disponibles = normalizarRuta(p).startsWith('materias/estadistica/')
        ? descargasEstadistica
        : descargas;
      for (const enlace of etiquetas(leerTexto(DIST, p)).filter((e) =>
        e.atributos.has('download'),
      )) {
        const href = enlace.atributos.get('href') ?? '';
        const relativa = href.replace(/^\/Cuaderno-Vivo\//, '');
        expect(disponibles, `${p}: ${href}`).toContain(relativa);
        expect(relativa.endsWith(`/${enlace.atributos.get('download') ?? '?'}`), href).toBe(true);
      }
    }
  });
});

// Hito 3.5 B: escaneabilidad de la página de unidad, en el HTML publicado.
describe('escaneabilidad de la página de unidad', () => {
  it('cada unidad trae la línea de los tres modos dentro del selector', () => {
    for (const p of paginasDeUnidad) {
      const html = leerTexto(DIST, p);
      const modos = etiquetas(html)
        .filter((e) => e.atributos.has('data-modo-texto'))
        .map((e) => e.atributos.get('data-modo-texto'));
      expect(modos, p).toEqual(['completo', 'esencial', 'repaso']);
      expect(html, p).toMatch(/aria-describedby="modos-descripcion"/);
    }
  });

  it('las viñetas de «La idea» de la Unidad 0 llevan su rótulo en negrita', () => {
    const html = leerTexto(DIST, 'materias/estructura-de-datos/0/index.html');
    const idea = html.slice(html.indexOf('id="la-idea"'), html.indexOf('id="teoria"'));
    const rotulos = [...idea.matchAll(/<strong[^>]*>([^<]*)<\/strong>/g)].map((m) => m[1]);
    expect(rotulos.slice(0, 4)).toEqual([
      'Idea central:',
      'Cuándo usar el heap (new):',
      'Cuándo no:',
      'Costo:',
    ]);
  });
});

// Hito 4 P4 (DESIGN.md §5): la hoja del código núcleo va tras las tarjetas, solo
// en Repaso rápido (Completo, también sin JS, la oculta), con el código sacado del
// archivo real, sin comentarios, sin guardas ni #include, y sin controles.
describe('hoja del código núcleo', () => {
  it.each(paginasDeUnidadCpp)('%s: tras las tarjetas, solo en Repaso, sin comentarios', (p) => {
    const html = leerTexto(DIST, p);
    const todas = etiquetas(html);
    const secciones = todas.filter((e) => e.atributos.get('id') === 'hoja-nucleo');
    expect(secciones).toHaveLength(1);
    expect(secciones[0]?.nombre).toBe('section');
    expect(secciones[0]?.atributos.get('data-modos')).toBe('repaso');
    const inicio = html.indexOf('id="hoja-nucleo"');
    expect(inicio).toBeGreaterThan(html.indexOf('id="tarjetas"'));
    // La sección entera, hasta su propio cierre (lleva secciones dentro).
    let fin = inicio;
    for (let abiertas = 1; abiertas > 0;) {
      const m = /<(\/?)section\b/g;
      m.lastIndex = fin + 1;
      const r = m.exec(html);
      if (r === null) break;
      abiertas += r[1] === '/' ? -1 : 1;
      fin = r.index;
    }
    const hoja = html.slice(inicio, fin);
    expect(html.slice(fin, fin + 10)).toBe('</section>');
    expect(fin).toBeGreaterThan(html.lastIndexOf('hoja__fragmento'));
    expect(hoja).toContain('Hoja del código núcleo');
    expect(hoja.match(/class="hoja__ejercicio/g)?.length ?? 0).toBeGreaterThan(0);
    expect(hoja.match(/class="hoja__codigo/g)?.length ?? 0).toBeGreaterThan(0);
    // Solo código: sin comentarios (según el tokenizador), guardas ni #include; ni
    // botones, descargas o estilos en línea.
    const codigo = [...hoja.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)]
      .map((m) =>
        (m[1] ?? '')
          .replace(/<[^>]+>/g, '')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&amp;/g, '&'),
      )
      .join('\n');
    expect(tokenizar(codigo).filter((t) => t.tipo === 'comentario')).toEqual([]);
    expect(codigo).not.toMatch(/^\s*#/m);
    expect(hoja).not.toMatch(/<button|<a |download|style=/);
    const css = todas
      .filter((e) => e.nombre === 'link' && e.atributos.get('rel') === 'stylesheet')
      .map((e) =>
        leerTexto(DIST, (e.atributos.get('href') ?? '').replace(/^\/Cuaderno-Vivo\//, '')),
      )
      .join('\n');
    expect(css).toMatch(
      /:root:not\(\[data-modo\]\)[^{}]*:not\(\[data-modos~=["']?completo["']?\]\)[^{}]*\{\s*display:\s*none/,
    );
  });

  it('Unidad 0: intercambio, nodo-cadena y arreglo-copia, en ese orden', () => {
    const html = leerTexto(DIST, 'materias/estructura-de-datos/0/index.html');
    const hoja = html.slice(html.indexOf('id="hoja-nucleo"'));
    const nucleos = [...hoja.matchAll(/class="hoja__nucleo[^"]*"[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(nucleos).toEqual([
      'Núcleo: intercambiarValor(), intercambiarReferencia() e intercambiarPuntero().',
      'Núcleo: la clase Nodo.',
      'Núcleo: la clase Arreglo.',
    ]);
  });
});

// Hito 4 P3: cada página con la isla de modos precarga su módulo y todo lo que
// importa de forma estática, justo tras la meta de la CSP (LCP con ancla).
describe('precarga de la isla de modos', () => {
  it.each(paginasDeUnidad)('%s: modulepreload del módulo de modos y su cierre estático', (p) => {
    const html = leerTexto(DIST, p);
    const prefijo = '/Cuaderno-Vivo/_astro/';
    const leer = (n: string): string => readFileSync(join(DIST, '_astro', n), 'utf8');
    const entrada = modulosDePagina(html, prefijo).find((n) => leer(n).includes(MARCA_MODOS));
    expect(entrada, 'módulo de la isla de modos').toBeDefined();
    const esperado = cierreEstatico(entrada ?? '', leer).map((n) => prefijo + n);
    expect(esperado.length).toBeGreaterThan(1);
    const precargas = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(
      (m) => m[1],
    );
    expect(precargas).toEqual(esperado);
    // Comprobación independiente de la regex de la integración: todo "./x.js" que
    // cite cada chunk precargado, salvo los import() dinámicos, también se precarga.
    for (const h of precargas) {
      const codigo = leer((h ?? '').slice(prefijo.length));
      for (const m of codigo.matchAll(/(import\(\s*)?["']\.\/([^"']+\.js)["']/g)) {
        if (m[1] !== undefined) continue;
        expect(precargas, `${h ?? ''} cita ./${m[2] ?? ''}`).toContain(prefijo + (m[2] ?? ''));
      }
    }
    for (const h of precargas)
      expect(existsSync(join(DIST, (h ?? '').slice('/Cuaderno-Vivo/'.length)))).toBe(true);
    // Justo después de la meta de la CSP (quedan bajo su política) y antes de las hojas.
    expect(html).toMatch(
      /<meta http-equiv="content-security-policy"[^>]*><link rel="modulepreload"/,
    );
    expect(html.indexOf('rel="modulepreload"')).toBeLessThan(html.indexOf('rel="stylesheet"'));
  });

  it('las páginas sin la isla de modos no precargan nada', () => {
    for (const p of paginas.map(normalizarRuta).filter((x) => !PAGINA_UNIDAD.test(x)))
      expect(leerTexto(DIST, p), p).not.toContain('rel="modulepreload"');
  });
});

// Hito 8 A (DESIGN.md §4.5): preguntas en acordeón y tarjetas en tres cajas, con el
// contenido de las unidades publicadas.
describe('repaso de la materia', () => {
  const repasos = paginas.map(normalizarRuta).filter((p) => PAGINA_REPASO.test(p));
  const materiaDe = (p: string): string => p.split('/')[1] ?? '';
  const unidadesDe = (materia: string): string[] =>
    paginasDeUnidad.filter((p) => materiaDe(p) === materia);

  it('hay una página por materia con unidades publicadas, y ninguna más', () => {
    const conUnidades = new Set(paginasDeUnidad.map(materiaDe));
    expect(conUnidades.size).toBeGreaterThan(0);
    expect(repasos.map(materiaDe).sort()).toEqual([...conUnidades].sort());
  });

  it('el cuaderno abierto la enlaza, y ella enlaza de vuelta y a cada unidad', () => {
    for (const p of repasos) {
      const materia = materiaDe(p);
      const base = `${SITE.base}materias/${materia}/`;
      const enlaces = (pagina: string): (string | undefined)[] =>
        etiquetas(leerTexto(DIST, pagina))
          .filter((e) => e.nombre === 'a')
          .map((e) => e.atributos.get('href'));
      expect(enlaces(`materias/${materia}/abrir/index.html`)).toContain(`${base}repaso/`);
      expect(enlaces(p)).toContain(`${base}abrir/`);
      for (const u of unidadesDe(materia)) {
        expect(enlaces(p), u).toContain(`${SITE.base}${u.replace('index.html', '')}`);
      }
    }
  });

  it('trae todas las preguntas del quiz y todas las tarjetas de sus unidades', () => {
    const textos = (html: string, patron: RegExp): string[] =>
      [...html.matchAll(patron)].map((m) => decodificarEntidades(m[1] ?? '').trim());
    for (const p of repasos) {
      const html = leerTexto(DIST, p);
      const preguntas = unidadesDe(materiaDe(p)).flatMap((u) =>
        textos(leerTexto(DIST, u), /<legend class="quiz__enunciado"[^>]*>\d+\. ([^<]*)<\/legend>/g),
      );
      const enunciados = textos(html, /<summary class="pregunta__enunciado"[^>]*>([^<]*)</g);
      expect(preguntas.length).toBeGreaterThan(0);
      expect([...enunciados].sort()).toEqual([...preguntas].sort());
      // Ningún enunciado se escapa de la comparación (por llevar etiquetas dentro).
      const conAtributo = (nombre: string): number =>
        etiquetas(html).filter((e) => e.atributos.has(nombre)).length;
      expect(enunciados).toHaveLength(conAtributo('data-pregunta-examen'));

      const deUnidades = unidadesDe(materiaDe(p)).flatMap((u) =>
        textos(
          leerTexto(DIST, u),
          /<details class="tarjetas__item"[^>]*>\s*<summary[^>]*>([^<]*)<\/summary>/g,
        ),
      );
      const tarjetas = textos(html, /<summary data-pregunta[^>]*>([^<]*)<\/summary>/g);
      expect(deUnidades.length).toBeGreaterThan(0);
      expect([...tarjetas].sort()).toEqual([...deUnidades].sort());
      expect(tarjetas).toHaveLength(conAtributo('data-tarjeta'));
      // La Unidad 0, si la materia la tiene, entra en las tarjetas.
      const conCero = existsSync(join(DIST, 'materias', materiaDe(p), '0', 'index.html'));
      expect(html.includes('data-grupo="0"')).toBe(
        conCero || materiaDe(p) === 'estructura-de-datos',
      );
    }
  });

  it('cada tarjeta tiene un identificador válido y único, con su respuesta', () => {
    for (const p of repasos) {
      const html = leerTexto(DIST, p);
      const ids = etiquetas(html).flatMap((e) => e.atributos.get('data-tarjeta') ?? []);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every((id) => ID_TARJETA.test(id))).toBe(true);
      expect(html.match(/<p data-respuesta[^>]*>[^<]+<\/p>/g)).toHaveLength(ids.length);
    }
  });

  it('el mazo nace inactivo, con las piezas que pide la isla, y sin JS manda la lista', () => {
    for (const p of repasos) {
      const todas = etiquetas(leerTexto(DIST, p));
      const con = (atributo: string): Etiqueta[] => todas.filter((e) => e.atributos.has(atributo));
      expect(con('data-mazo').map((e) => e.atributos.get('data-materia'))).toEqual([materiaDe(p)]);
      for (const unica of [
        'unidad',
        'mesa',
        'naipe',
        'voltear',
        'fin',
        'otra',
        'estado',
        'lectura',
      ]) {
        expect(con(`data-mazo-${unica}`), unica).toHaveLength(1);
      }
      const botones = [...con('data-mazo-voltear'), ...con('data-mazo-responder')];
      expect(botones).toHaveLength(3);
      expect(botones.every((b) => b.atributos.get('aria-disabled') === 'true')).toBe(true);
      const css = todas
        .filter((e) => e.nombre === 'link' && e.atributos.get('rel') === 'stylesheet')
        .map((e) => leerTexto(DIST, (e.atributos.get('href') ?? '').replace(SITE.base, '')))
        .join('\n');
      // Solo con JavaScript se esconde la lista; si la isla falla (data-sin-isla), no.
      expect(css).toMatch(/\.mazo__vivo[^{}]*\{[^}]*display:\s*none/);
      expect(css).toMatch(
        /scripting:\s*enabled[^{]*\{(?:[^{}]*\{[^}]*\})*?[^{}]*:not\(\[data-sin-isla\]\)[^{}]*\.mazo__lista[^{}]*\{\s*display:\s*none/,
      );
    }
  });
});

// Hito 8 B (DESIGN.md §3): una hoja por parcial, para leer e imprimir.
describe('hojas de repaso por parcial', () => {
  const hojas = paginas.map(normalizarRuta).filter((p) => PAGINA_PARCIAL.test(p));
  // La segunda parte es el código núcleo, salvo en Estadística: fórmulas y funciones
  // de R (tests/dist/unidades-estadistica.test.ts).
  const esDeR = (p: string): boolean => p.startsWith('materias/estadistica/');
  const hojasDeCodigo = hojas.filter((p) => !esDeR(p));
  const partes = (p: string): { materia: string; parcial: string } => {
    const m = PAGINA_PARCIAL.exec(p);
    return { materia: m?.[1] ?? '', parcial: m?.[2] ?? '' };
  };
  /** Páginas de las unidades de un parcial: «1-1», «1-2»… (la 0 no es de ninguno). */
  const unidadesDe = (p: string): string[] => {
    const { materia, parcial } = partes(p);
    return paginasDeUnidad.filter((u) => u.startsWith(`materias/${materia}/${parcial}-`));
  };
  const enlaces = (pagina: string): (string | undefined)[] =>
    etiquetas(leerTexto(DIST, pagina))
      .filter((e) => e.nombre === 'a')
      .map((e) => e.atributos.get('href'));
  const sinEtiquetas = (html: string): string => decodificarEntidades(html.replace(/<[^>]*>/g, ''));

  it('hay una por cada parcial con unidades publicadas, y ninguna más', () => {
    const esperadas = new Set(
      paginasDeUnidad.flatMap((u) => {
        const [, materia = '', unidad = ''] = u.split('/');
        const parcial = unidad.split('-')[0] ?? '0';
        return parcial === '0' ? [] : [`materias/${materia}/repaso/parcial-${parcial}/index.html`];
      }),
    );
    expect(esperadas.size).toBeGreaterThan(1);
    expect([...hojas].sort()).toEqual([...esperadas].sort());
  });

  it.each(hojas)('%s: la enlazan el repaso y el cuaderno abierto, y sus enlaces existen', (p) => {
    const { materia } = partes(p);
    const propia = `${SITE.base}${p.replace('index.html', '')}`;
    expect(enlaces(`materias/${materia}/repaso/index.html`)).toContain(propia);
    expect(enlaces(`materias/${materia}/abrir/index.html`)).toContain(propia);
    const ids = new Set(etiquetas(leerTexto(DIST, p)).map((e) => e.atributos.get('id')));
    const internos = enlaces(p).filter((h) => h?.startsWith(SITE.base) === true);
    for (const h of enlaces(p)) {
      if (h?.startsWith('#') === true) expect(ids.has(h.slice(1)), h).toBe(true);
      if (h?.startsWith(SITE.base) === true && !h.includes('#')) {
        expect(existsSync(join(DIST, h.slice(SITE.base.length), 'index.html')), h).toBe(true);
      }
    }
    for (const u of unidadesDe(p)) {
      expect(internos, u).toContain(`${SITE.base}${u.replace('index.html', '')}`);
    }
  });

  it.each(hojas)('%s: trae lo que hay que recordar de cada unidad', (p) => {
    const html = leerTexto(DIST, p);
    const resumen = sinEtiquetas(
      html.slice(
        html.indexOf('id="resumen"'),
        html.indexOf(esDeR(p) ? 'id="formulas"' : 'id="codigo"'),
      ),
    );
    for (const u of unidadesDe(p)) {
      const unidad = leerTexto(DIST, u);
      const seccion = unidad.slice(unidad.indexOf('id="recordar"'));
      const puntos = [
        ...seccion.slice(0, seccion.indexOf('</section>')).matchAll(/<li[^>]*>([^]*?)<\/li>/g),
      ];
      expect(puntos.length, u).toBeGreaterThanOrEqual(5);
      for (const [, punto = ''] of puntos) expect(resumen).toContain(sinEtiquetas(punto));
      const frase = /<p class="frase__texto"[^>]*>([^]*?)<\/p>/.exec(unidad)?.[1] ?? 'sin frase';
      expect(resumen).toContain(sinEtiquetas(frase));
    }
  });

  it('la hoja del 3.er parcial lleva los ejercicios principales y los propuestos de la 3.1 y la 3.2, igual que cada unidad', () => {
    const titulos = [
      'Cambio de monedas por cinco caminos',
      'Ordenación por mezcla',
      'La mochila 0/1',
      'Una sala para muchas actividades',
      'Las n reinas',
    ];
    const enHoja = (html: string) =>
      [...html.matchAll(/<h\d[^>]*class="hoja__nombre"[^>]*>([^]*?)<\/h\d>/g)].map((m) =>
        sinEtiquetas(m[1] ?? '').trim(),
      );
    const base = 'materias/estructura-de-datos';
    expect(enHoja(leerTexto(DIST, `${base}/3-1/index.html`))).toEqual(titulos);
    // En la 3.2, el conteo de ciclos y el propuesto; las recurrencias no van.
    const deAnalisis = [
      'Contar las vueltas de un ciclo',
      'Potencia rápida: de e multiplicaciones a unas 2 log2 de e',
    ];
    expect(enHoja(leerTexto(DIST, `${base}/3-2/index.html`))).toEqual(deAnalisis);
    expect(enHoja(leerTexto(DIST, `${base}/repaso/parcial-3/index.html`))).toEqual([
      ...titulos,
      ...deAnalisis,
    ]);
  });

  it('las tres hojas de Estructura de Datos llevan código', () => {
    expect(hojasDeCodigo).toHaveLength(3);
  });

  it.each(hojasDeCodigo)('%s: su código es el núcleo real y trae las líneas con a[i]', (p) => {
    const html = leerTexto(DIST, p);
    const codigos = [
      ...html.matchAll(/<pre class="hoja__codigo[^>]*><code[^>]*>([^]*?)<\/code><\/pre>/g),
    ].map((m) => sinEtiquetas(m[1] ?? ''));
    const { materia, parcial } = partes(p);
    const ids = new Set(etiquetas(html).map((e) => e.atributos.get('id')));
    for (const u of unidadesDe(p)) expect(ids.has(`codigo-${u.split('/')[2] ?? ''}`), u).toBe(true);
    const reales = listarEjercicios()
      .filter((ruta) => ruta.startsWith(`${materia}/${parcial}-`))
      .flatMap((ruta) => hojaDeEjercicios([ruta]))
      .flatMap((e) => e.fragmentos)
      .map((f) => {
        const vista = f.vistas.find((v) => v.vista !== 'corchetes');
        return (vista?.lineas ?? [])
          .map((l) => (l.fragmentos.length === 0 ? ' ' : l.fragmentos.map((t) => t.texto).join('')))
          .join('');
      });
    expect(codigos.length).toBeGreaterThan(0);
    for (const codigo of codigos) expect(reales).toContain(codigo);
    // Un par por línea que cambia: la segunda es la primera con corchetes.
    const pares = [...html.matchAll(/<li class="pares__par[^>]*>([^]*?)<\/li>/g)].map((m) =>
      [...(m[1] ?? '').matchAll(/<code[^>]*>([^]*?)<\/code>/g)].map((c) =>
        sinEtiquetas(c[1] ?? ''),
      ),
    );
    // Los tres parciales usan arreglos: sus hojas traen pares y la nota de la notación.
    expect(pares.length, p).toBeGreaterThan(0);
    expect(sinEtiquetas(html), p).toContain('donde cambia algo');
    for (const [punteros = '', corchetes = ''] of pares) {
      expect(punteros).not.toBe(corchetes);
      expect(aCorchetes(punteros)).toBe(corchetes);
    }
  });

  it.each(hojas)('%s: se lee entera sin JavaScript y se imprime sin fondos ni sombras', (p) => {
    const todas = etiquetas(leerTexto(DIST, p));
    const contenido = todas.slice(
      todas.findIndex((e) => e.atributos.get('class')?.startsWith('parcial') === true),
      todas.findIndex((e) => e.nombre === 'footer'),
    );
    expect(contenido.length).toBeGreaterThan(50);
    expect(contenido.filter((e) => e.atributos.has('hidden') || e.nombre === 'details')).toEqual(
      [],
    );
    expect(contenido.filter((e) => e.nombre === 'script')).toEqual([]);
    expect(contenido.filter((e) => e.atributos.get('data-vista') === 'corchetes')).toEqual([]);
    expect(todas.filter((e) => e.nombre === 'h1')).toHaveLength(1);

    // El CSS pequeño va en <style>; el resto, en hojas enlazadas.
    const enlazado = todas
      .filter((e) => e.nombre === 'link' && e.atributos.get('rel') === 'stylesheet')
      .map((e) => leerTexto(DIST, (e.atributos.get('href') ?? '').replace(SITE.base, '')))
      .join('\n');
    const propio = [...leerTexto(DIST, p).matchAll(/<style[^>]*>([^]*?)<\/style>/g)].map(
      (m) => m[1] ?? '',
    );
    const css = [enlazado, ...propio].join('\n');
    const impresion = [...css.matchAll(/@media print\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)]
      .map((m) => m[1] ?? '')
      .join('\n');
    expect(impresion).toMatch(/\*\s*\{\s*box-shadow:\s*none\s*!important/);
    expect(impresion).toMatch(/\.ambiente-papel[^{}]*\{[^}]*background:\s*(?:none|0 0)/);
    expect(impresion).toMatch(/\.hoja__codigo[^{}]*\{[^}]*background:\s*(?:none|0 0)/);
    expect(impresion).toMatch(/\.parcial__codigo[^{}]*\{[^}]*break-before:\s*page/);
    if (esDeR(p)) {
      expect(impresion).toMatch(/\.parcial__formulas[^{}]*\{[^}]*break-before:\s*page/);
    }
    expect(impresion).toMatch(/\.pie[^{}]*\{\s*display:\s*none/);
  });
});

// Hito 8 E (DESIGN.md §4.6): la galería y una ficha por archivo de contenido.
describe('trabajos', () => {
  const GALERIA = 'trabajos/index.html';
  const html = leerTexto(DIST, GALERIA);
  const carpeta = 'src/content/trabajos';
  const slugs = existsSync(carpeta)
    ? listarArchivos(carpeta)
        .filter((a) => a.endsWith('.md'))
        .map((a) => a.replace('.md', ''))
    : [];

  it('la portada y el pie de cada página la enlazan', () => {
    const enlazan = (p: string): number =>
      etiquetas(leerTexto(DIST, p)).filter(
        (e) => e.nombre === 'a' && e.atributos.get('href') === `${SITE.base}trabajos/`,
      ).length;
    expect(enlazan('index.html')).toBeGreaterThanOrEqual(2);
    for (const p of paginas) expect(enlazan(p), p).toBeGreaterThanOrEqual(1);
  });

  it('una ficha por trabajo real y ninguna más; sin trabajos, lo dice', () => {
    const fichas = paginas.map(normalizarRuta).filter((p) => /^trabajos\/.+\/index\.html$/.test(p));
    expect(fichas.sort()).toEqual(slugs.map((s) => `trabajos/${s}/index.html`).sort());
    const tarjetas = etiquetas(html).filter((e) => e.atributos.has('data-trabajo'));
    expect(tarjetas).toHaveLength(slugs.length);
    expect(html.includes('Todavía no hay trabajos publicados')).toBe(slugs.length === 0);
  });
});

// Hito 8 C (DESIGN.md §3): un examen de práctica por parcial, con su corrección.
describe('simulacros por parcial', () => {
  const simulacros = paginas.map(normalizarRuta).filter((p) => PAGINA_SIMULACRO.test(p));
  const enlaces = (pagina: string): (string | undefined)[] =>
    etiquetas(leerTexto(DIST, pagina))
      .filter((e) => e.nombre === 'a')
      .map((e) => e.atributos.get('href'));

  it('Estructura de Datos tiene uno por cada parcial con hoja, y ninguno más', () => {
    const hojas = paginas
      .map(normalizarRuta)
      .filter((p) => PAGINA_PARCIAL.test(p) && p.startsWith('materias/estructura-de-datos/'));
    expect([...simulacros].sort()).toEqual(
      hojas.map((p) => p.replace('/parcial-', '/simulacro-')).sort(),
    );
    expect(simulacros).toHaveLength(3);
  });

  it.each(simulacros)(
    '%s: lo enlazan el repaso y el cuaderno abierto, y sus enlaces existen',
    (p) => {
      const [, materia = '', parcial = ''] = PAGINA_SIMULACRO.exec(p) ?? [];
      const propia = `${SITE.base}${p.replace('index.html', '')}`;
      expect(enlaces(`materias/${materia}/repaso/index.html`)).toContain(propia);
      expect(enlaces(`materias/${materia}/abrir/index.html`)).toContain(propia);
      const propios = enlaces(p);
      expect(propios).toContain(`${SITE.base}materias/${materia}/repaso/parcial-${parcial}/`);
      // Cada unidad del parcial tiene preguntas y su enlace; ninguna otra, tampoco la 0.
      const unidades = paginasDeUnidad
        .filter((u) => u.startsWith(`materias/${materia}/${parcial}-`))
        .map((u) => `${SITE.base}${u.replace('index.html', '')}`);
      const deUnidad = propios.filter((h) => /\/(0|\d+-\d+)\/$/.test(h ?? ''));
      expect([...new Set(deUnidad)].sort()).toEqual([...unidades].sort());
    },
  );

  it.each(simulacros)('%s: 10 de teoría, 4 trazas y 2 códigos, cada una con su respuesta', (p) => {
    const html = leerTexto(DIST, p);
    const items = html.split(/<li class="item"/).slice(1);
    const tipos = items.map((i) => /data-tipo="([a-z]+)"/.exec(i)?.[1]);
    expect(tipos).toEqual([
      ...Array<string>(10).fill('teoria'),
      ...Array<string>(4).fill('traza'),
      ...Array<string>(2).fill('codigo'),
    ]);
    const ids = items.map((i) => /data-item="([0-9a-f]{8})"/.exec(i)?.[1]);
    expect(new Set(ids).size).toBe(16);
    expect(ids).not.toContain(undefined);
    items.forEach((item, i) => {
      expect(item).toContain(`id="pregunta-${String(i + 1)}"`);
      const respuesta = /<details class="item__respuesta"([^>]*)>/.exec(item);
      expect(respuesta, `pregunta ${String(i + 1)}`).not.toBeNull();
      // Nace cerrada: sin JS, la respuesta no salta a la vista.
      expect(respuesta?.[1]).not.toMatch(/\sopen/);
    });
  });

  it.each(simulacros)('%s: los huecos se ven vacíos y el código de arriba no los regala', (p) => {
    const codigos = leerTexto(DIST, p)
      .split(/<li class="item"/)
      .filter((i) => i.includes('data-tipo="codigo"'));
    for (const item of codigos) {
      const visible = item.slice(0, item.indexOf('<details class="item__respuesta"'));
      const campos = etiquetas(visible).filter((e) => e.nombre === 'input');
      expect(campos.length).toBeGreaterThanOrEqual(5);
      for (const c of campos) {
        expect(c.atributos.has('value')).toBe(false);
        expect(c.atributos.get('autocomplete')).toBe('off');
        expect(c.atributos.get('data-aceptadas')).not.toBe('');
        expect(c.atributos.get('aria-label')).toMatch(/^Hueco \d+ de \d+, línea \d+$/);
      }
    }
  });

  it.each(simulacros)(
    '%s: sin JS manda lo estático; con él, la respuesta espera a corregir',
    (p) => {
      const html = leerTexto(DIST, p);
      const todas = etiquetas(html);
      expect(todas.find((e) => e.atributos.has('data-panel'))?.atributos.has('hidden')).toBe(true);
      for (const boton of ['data-corregir', 'data-reloj-accion']) {
        expect(todas.find((e) => e.atributos.has(boton))?.atributos.get('aria-disabled')).toBe(
          'true',
        );
      }
      const css = listarArchivos(DIST)
        .filter((a) => a.endsWith('.css'))
        .map((a) => leerTexto(DIST, a))
        .find((texto) => texto.includes('.simulacro__vivo'));
      // La hoja, partida en lo que va dentro de `@media (scripting: enabled)` y lo demás.
      const inicio = css?.search(/@media\s*\(scripting:\s*enabled\)\s*\{/) ?? -1;
      expect(inicio).toBeGreaterThanOrEqual(0);
      let fin = css?.indexOf('{', inicio) ?? 0;
      for (let nivel = 1; nivel > 0 && fin < (css?.length ?? 0);) {
        fin += 1;
        nivel += css?.[fin] === '{' ? 1 : css?.[fin] === '}' ? -1 : 0;
      }
      const conJs = css?.slice(inicio, fin) ?? '';
      const impresion = css?.search(/@media\s*print/) ?? -1;
      const siempre = `${css?.slice(0, inicio) ?? ''}${css?.slice(fin, impresion) ?? ''}`;
      const oculta = /\.item__respuesta[^{},]*\{[^}]*display:\s*none/;
      expect(impresion).toBeGreaterThan(fin);
      expect(siempre).toMatch(/\.simulacro__vivo[^{}]*\{[^}]*display:\s*none/);
      expect(siempre).not.toMatch(oculta);
      expect(conJs).toMatch(oculta);
      expect(conJs).toMatch(/:not\(\[data-sin-isla\],\s*\[data-corregido\]\)/);
      expect(conJs).toMatch(/\.simulacro__final[^{}]*\{[^}]*display:\s*grid/);
      expect(conJs).toMatch(/\.reloj[^{}]*\{[^}]*display:\s*flex/);
    },
  );
});
