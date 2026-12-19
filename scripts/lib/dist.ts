// Análisis del sitio construido (dist/): lo usan check-publish y los tests de
// dist/. Solo lee archivos; no ejecuta nada de lo que encuentra.

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { SITE } from '../../src/config/site.ts';

export interface Etiqueta {
  readonly nombre: string;
  /** Atributos con nombre en minúsculas y valor con las entidades decodificadas. */
  readonly atributos: ReadonlyMap<string, string>;
  /** Posición del inicio de la etiqueta en el HTML. */
  readonly posicion: number;
}

export interface DocumentoHtml {
  readonly etiquetas: readonly Etiqueta[];
  /** Contenido de cada <script> sin src. */
  readonly scripts: readonly string[];
  /** Contenido de cada <style>. */
  readonly estilos: readonly string[];
}

export interface Hallazgo {
  readonly archivo: string;
  readonly motivo: string;
}

/** Lista recursiva de archivos (rutas relativas con «/»), ordenada. */
export function listarArchivos(raiz: string): string[] {
  const salida: string[] = [];
  const recorrer = (dir: string): void => {
    for (const entrada of readdirSync(dir, { withFileTypes: true })) {
      const ruta = join(dir, entrada.name);
      if (entrada.isDirectory()) {
        recorrer(ruta);
      } else if (entrada.isFile()) {
        salida.push(relative(raiz, ruta).split(sep).join('/'));
      }
    }
  };
  recorrer(raiz);
  return salida.sort();
}

export function leerTexto(raiz: string, archivo: string): string {
  return readFileSync(join(raiz, archivo), 'utf8');
}

// ---------------------------------------------------------------------------
// Entidades

const ENTIDADES_NOMBRADAS: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  colon: ':',
  sol: '/',
  bsol: '\\',
  tab: '\t',
  newline: '\n',
  period: '.',
  lpar: '(',
  rpar: ')',
  nbsp: String.fromCharCode(0xa0),
};

/** Decodifica entidades numéricas y las nombradas que importan en URL. */
export function decodificarEntidades(texto: string): string {
  return texto.replace(
    /&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]{2,10});?/g,
    (original, ent: string) => {
      if (ent.startsWith('#')) {
        const hex = ent[1] === 'x' || ent[1] === 'X';
        const codigo = Number.parseInt(ent.slice(hex ? 2 : 1), hex ? 16 : 10);
        return codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : original;
      }
      return ENTIDADES_NOMBRADAS[ent.toLowerCase()] ?? original;
    },
  );
}

// ---------------------------------------------------------------------------
// Tokenizador de HTML (lineal; sigue las reglas del navegador para etiquetas
// y atributos: separador de espacio o «/», atributos pegados tras una comilla)

const ESPACIO = new Set(['\t', '\n', '\f', '\r', ' ']);
const esEspacio = (c: string | undefined): boolean => c !== undefined && ESPACIO.has(c);
const esLetraAscii = (c: string | undefined): boolean => c !== undefined && /^[a-zA-Z]$/.test(c);

const TEXTO_CRUDO: Readonly<Record<string, RegExp>> = {
  script: /<\/script[\t\n\f\r />]/gi,
  style: /<\/style[\t\n\f\r />]/gi,
  textarea: /<\/textarea[\t\n\f\r />]/gi,
  title: /<\/title[\t\n\f\r />]/gi,
};

/**
 * Dónde sigue el HTML tras el comentario que empieza en `inicio`, como lo cierra
 * el navegador: `<!-->` y `<!--->` ya terminan; si no, el primero de `-->` o
 * `--!>`. Cerrarlo más tarde que el navegador escondería etiquetas reales.
 */
function finDeComentario(html: string, inicio: number): number {
  if (html.startsWith('<!-->', inicio)) return inicio + 5;
  if (html.startsWith('<!--->', inicio)) return inicio + 6;
  const normal = html.indexOf('-->', inicio + 4);
  const conExclamacion = html.indexOf('--!>', inicio + 4);
  if (normal === -1 && conExclamacion === -1) return html.length;
  if (conExclamacion !== -1 && (normal === -1 || conExclamacion < normal)) {
    return conExclamacion + 4;
  }
  return normal + 3;
}

/** Analiza un HTML en etiquetas de apertura y contenido de <script> y <style>. */
export function analizarHtml(html: string): DocumentoHtml {
  const etiquetas: Etiqueta[] = [];
  const scripts: string[] = [];
  const estilos: string[] = [];
  const n = html.length;
  let i = 0;

  while (i < n) {
    const inicio = html.indexOf('<', i);
    if (inicio === -1) {
      break;
    }
    if (html.startsWith('<!--', inicio)) {
      i = finDeComentario(html, inicio);
      continue;
    }
    if (!esLetraAscii(html[inicio + 1])) {
      i = inicio + 1;
      continue;
    }

    let j = inicio + 1;
    while (j < n && !esEspacio(html[j]) && html[j] !== '/' && html[j] !== '>') {
      j++;
    }
    const nombre = html.slice(inicio + 1, j).toLowerCase();
    const atributos = new Map<string, string>();

    while (j < n) {
      while (j < n && (esEspacio(html[j]) || html[j] === '/')) {
        j++;
      }
      if (j >= n || html[j] === '>') {
        j++;
        break;
      }
      let k = j + 1;
      while (
        k < n &&
        !esEspacio(html[k]) &&
        html[k] !== '/' &&
        html[k] !== '>' &&
        html[k] !== '='
      ) {
        k++;
      }
      const nombreAtributo = html.slice(j, k).toLowerCase();
      j = k;
      while (j < n && esEspacio(html[j])) {
        j++;
      }
      let valor = '';
      if (html[j] === '=') {
        j++;
        while (j < n && esEspacio(html[j])) {
          j++;
        }
        const comilla = html[j];
        if (comilla === '"' || comilla === "'") {
          const cierre = html.indexOf(comilla, j + 1);
          const fin = cierre === -1 ? n : cierre;
          valor = html.slice(j + 1, fin);
          j = fin + 1;
        } else {
          let fin = j;
          while (fin < n && !esEspacio(html[fin]) && html[fin] !== '>') {
            fin++;
          }
          valor = html.slice(j, fin);
          j = fin;
        }
      }
      // Como el navegador: si un atributo se repite, vale el primero.
      if (!atributos.has(nombreAtributo)) {
        atributos.set(nombreAtributo, decodificarEntidades(valor));
      }
    }

    etiquetas.push({ nombre, atributos, posicion: inicio });
    i = j;

    const cierreCrudo = TEXTO_CRUDO[nombre];
    if (cierreCrudo !== undefined) {
      cierreCrudo.lastIndex = i;
      const m = cierreCrudo.exec(html);
      const fin = m === null ? n : m.index;
      const contenido = html.slice(i, fin);
      if (nombre === 'script' && !atributos.has('src')) {
        scripts.push(contenido);
      } else if (nombre === 'style') {
        estilos.push(contenido);
      }
      i = fin;
    }
  }
  return { etiquetas, scripts, estilos };
}

/** Etiquetas de apertura con sus atributos. */
export function etiquetas(html: string): readonly Etiqueta[] {
  return analizarHtml(html).etiquetas;
}

/** Elementos HTML sin cierre. */
const VACIOS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);

/**
 * Hijos directos (sus etiquetas de apertura, en orden) del elemento que abre
 * `padre`. Sigue la profundidad con los cierres; pensado para el HTML del build,
 * donde todo elemento no vacío se cierra (y los de SVG sin hijos, con «/>»).
 * Falla si el elemento no se cierra.
 */
export function hijosDirectos(html: string, padre: Etiqueta): Etiqueta[] {
  const porPosicion = new Map(analizarHtml(html).etiquetas.map((e) => [e.posicion, e]));
  const hijos: Etiqueta[] = [];
  const n = html.length;
  let profundidad = 0;
  let i = padre.posicion;
  while (i < n) {
    const inicio = html.indexOf('<', i);
    if (inicio === -1) break;
    if (html.startsWith('<!--', inicio)) {
      i = finDeComentario(html, inicio);
      continue;
    }
    const cierre = html[inicio + 1] === '/';
    if (!esLetraAscii(html[inicio + (cierre ? 2 : 1)])) {
      i = inicio + 1;
      continue;
    }
    // Fin de la etiqueta, saltando los valores entre comillas (pueden llevar «>»).
    let j = inicio + 1;
    let comilla: string | undefined;
    while (j < n && (comilla !== undefined || html[j] !== '>')) {
      const c = html[j];
      if (comilla !== undefined) {
        if (c === comilla) comilla = undefined;
      } else if (c === '"' || c === "'") {
        comilla = c;
      }
      j++;
    }
    const m = /^<\/?([A-Za-z][^\s/>]*)/.exec(html.slice(inicio, j + 1));
    const nombre = (m?.[1] ?? '').toLowerCase();
    i = j + 1;
    if (cierre) {
      profundidad--;
      if (profundidad === 0) return hijos;
      continue;
    }
    const etiqueta = porPosicion.get(inicio);
    if (profundidad === 1 && etiqueta !== undefined) hijos.push(etiqueta);
    if (VACIOS.has(nombre) || html[j - 1] === '/') continue;
    profundidad++;
    const cierreCrudo = TEXTO_CRUDO[nombre];
    if (cierreCrudo !== undefined) {
      cierreCrudo.lastIndex = i;
      const fin = cierreCrudo.exec(html);
      i = fin === null ? n : fin.index;
    }
  }
  throw new Error(`hijosDirectos: <${padre.nombre}> no se cierra.`);
}

// ---------------------------------------------------------------------------
// URL

const BASE_SITIO = new URL(SITE.base, SITE.origin);

/**
 * ¿La URL sale del sitio? Se resuelve como lo haría el navegador desde una
 * página del sitio: cuenta como externa cualquier otro origen y también otra
 * ruta del mismo origen fuera de la base (otros repos de la cuenta). data: y
 * javascript: se revisan aparte; otros esquemas cuentan como externos.
 */
export function esUrlExterna(valor: string): boolean {
  const limpio = valor.replace(/[\t\n\r]/g, '').trim();
  if (limpio === '') {
    return false;
  }
  let url: URL;
  try {
    url = new URL(limpio, BASE_SITIO);
  } catch {
    return false;
  }
  // protocol incluye los dos puntos finales («data:»).
  const esquema = url.protocol.slice(0, -1);
  if (esquema === 'data' || esquema === 'javascript') {
    return false;
  }
  if (url.protocol === 'http:' || url.protocol === 'https:') {
    return url.origin !== BASE_SITIO.origin || !url.pathname.startsWith(BASE_SITIO.pathname);
  }
  return true;
}

/** URL de un atributo srcset o imagesrcset. */
export function urlsDeSrcset(valor: string): string[] {
  return valor
    .split(',')
    .map((parte) => parte.trim().split(/\s+/)[0] ?? '')
    .filter((url) => url !== '');
}

// ---------------------------------------------------------------------------
// Cargas externas

/** rel de <link> que hacen que el navegador cargue o contacte el recurso. */
const REL_QUE_CARGAN = new Set([
  'stylesheet',
  'preload',
  'modulepreload',
  'prefetch',
  'preconnect',
  'dns-prefetch',
  'icon',
  'apple-touch-icon',
  'manifest',
  'prerender',
]);

const ATRIBUTOS_QUE_CARGAN = [
  'src',
  'poster',
  'data',
  'background',
  'action',
  'formaction',
  'ping',
];
const ATRIBUTOS_SRCSET = ['srcset', 'imagesrcset'];
/** Elementos (sobre todo de SVG) que cargan lo que indica su href. */
const ELEMENTOS_CON_HREF_QUE_CARGA = new Set(['image', 'use', 'feimage', 'script']);

function cargasDeEtiqueta(etq: Etiqueta): string[] {
  const motivos: string[] = [];
  const valor = (atributo: string): string | undefined => etq.atributos.get(atributo);

  for (const atributo of ATRIBUTOS_QUE_CARGAN) {
    const v = valor(atributo);
    if (v !== undefined && esUrlExterna(v)) {
      motivos.push(`<${etq.nombre} ${atributo}> carga ${v}`);
    }
  }
  for (const atributo of ATRIBUTOS_SRCSET) {
    for (const url of urlsDeSrcset(valor(atributo) ?? '')) {
      if (esUrlExterna(url)) {
        motivos.push(`<${etq.nombre} ${atributo}> carga ${url}`);
      }
    }
  }
  if (ELEMENTOS_CON_HREF_QUE_CARGA.has(etq.nombre)) {
    for (const atributo of ['href', 'xlink:href']) {
      const v = valor(atributo);
      if (v !== undefined && esUrlExterna(v)) {
        motivos.push(`<${etq.nombre} ${atributo}> carga ${v}`);
      }
    }
  }
  if (etq.nombre === 'link') {
    const rels = (valor('rel') ?? '').toLowerCase().split(/\s+/);
    const href = valor('href') ?? '';
    if (rels.some((r) => REL_QUE_CARGAN.has(r)) && esUrlExterna(href)) {
      motivos.push(`<link rel="${rels.join(' ')}"> carga ${href}`);
    }
  }
  if (etq.nombre === 'base') {
    motivos.push('<base> cambia la resolución de todas las rutas');
  }
  if (etq.nombre === 'meta' && (valor('http-equiv') ?? '').toLowerCase() === 'refresh') {
    motivos.push('<meta http-equiv="refresh"> redirige');
  }
  const estilo = valor('style');
  if (estilo !== undefined) {
    motivos.push(...cargasExternasCss(estilo));
  }
  // <iframe srcdoc>: el valor (ya sin entidades) es otro documento HTML.
  const documento = valor('srcdoc');
  if (documento !== undefined) {
    motivos.push(...cargasExternasHtml(documento).map((m) => `<${etq.nombre} srcdoc> ${m}`));
  }
  return motivos;
}

/** Cargas externas en un HTML: etiquetas, CSS y JS en línea. */
export function cargasExternasHtml(html: string): string[] {
  const doc = analizarHtml(html);
  return [
    ...doc.etiquetas.flatMap(cargasDeEtiqueta),
    ...doc.estilos.flatMap(cargasExternasCss),
    ...doc.scripts.flatMap(cargasExternasJs),
  ];
}

function quitarComentariosCss(css: string): string {
  let salida = '';
  let i = 0;
  while (i < css.length) {
    const inicio = css.indexOf('/*', i);
    if (inicio === -1) {
      salida += css.slice(i);
      break;
    }
    salida += css.slice(i, inicio);
    const fin = css.indexOf('*/', inicio + 2);
    i = fin === -1 ? css.length : fin + 2;
  }
  return salida;
}

function normalizarCss(css: string): string {
  return quitarComentariosCss(css)
    .replace(/\\([0-9a-fA-F]{1,6})[ \t\n\r\f]?/g, (original, hex: string) => {
      const codigo = Number.parseInt(hex, 16);
      return codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : original;
    })
    .replace(/\\(.)/g, '$1');
}

/**
 * Cargas externas en CSS. Falla cerrado: revisa el contenido de cada url(),
 * cada texto entre comillas (image-set, @import) y cada @import sin comillas.
 */
export function cargasExternasCss(css: string): string[] {
  const texto = normalizarCss(css);
  const candidatos = new Set<string>();
  for (const m of texto.matchAll(/url\(([^)]*)\)/gi)) {
    candidatos.add((m[1] ?? '').trim().replace(/^["']|["']$/g, ''));
  }
  for (const m of texto.matchAll(/"([^"\n]*)"|'([^'\n]*)'/g)) {
    candidatos.add(m[1] ?? m[2] ?? '');
  }
  for (const m of texto.matchAll(/@import\s+([^\s;"'()]+)/gi)) {
    candidatos.add(m[1] ?? '');
  }
  return [...candidatos].filter(esUrlExterna).map((url) => `CSS carga ${url}`);
}

/** Cargas externas en JS: import estático o dinámico e importScripts desde otra URL. */
export function cargasExternasJs(js: string): string[] {
  const motivos: string[] = [];
  const patrones = [
    /\bimport\s*\(\s*["'`]([^"'`]*)/g,
    /\b(?:from|import)\s*["']([^"']*)/g,
    /\bimportScripts\s*\(\s*["'`]([^"'`]*)/g,
  ];
  for (const patron of patrones) {
    for (const m of js.matchAll(patron)) {
      const url = m[1] ?? '';
      if (esUrlExterna(url) && !url.startsWith('.')) {
        motivos.push(`import carga ${url}`);
      }
    }
  }
  return motivos;
}

/** Revisa todos los archivos de dist/ y devuelve cada carga externa. */
export function cargasExternasDist(raiz: string): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  for (const archivo of listarArchivos(raiz)) {
    const extension = archivo.slice(archivo.lastIndexOf('.') + 1).toLowerCase();
    let motivos: string[] = [];
    if (extension === 'html' || extension === 'svg') {
      motivos = cargasExternasHtml(leerTexto(raiz, archivo));
    } else if (extension === 'css') {
      motivos = cargasExternasCss(leerTexto(raiz, archivo));
    } else if (extension === 'js' || extension === 'mjs') {
      motivos = cargasExternasJs(leerTexto(raiz, archivo));
    }
    for (const motivo of motivos) {
      hallazgos.push({ archivo, motivo });
    }
  }
  return hallazgos;
}

// ---------------------------------------------------------------------------
// Datos pendientes

/** Marcador de dato pendiente. Se arma en tiempo de ejecución para no contener el texto literal. */
export const MARCADOR_PENDIENTE = ['[', 'COMPLETAR'].join('');

/** Archivos de texto con el marcador de dato pendiente. */
export function marcadoresPendientes(raiz: string, archivos: readonly string[]): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  for (const archivo of archivos) {
    leerTexto(raiz, archivo)
      .split('\n')
      .forEach((linea, i) => {
        if (linea.includes(MARCADOR_PENDIENTE)) {
          hallazgos.push({
            archivo,
            motivo: `línea ${String(i + 1)}: dato pendiente sin completar`,
          });
        }
      });
  }
  return hallazgos;
}

const EXTENSIONES_TEXTO = new Set([
  'html',
  'css',
  'js',
  'mjs',
  'json',
  'svg',
  'txt',
  'xml',
  'md',
  'webmanifest',
  // Código descargable de los ejercicios.
  'cpp',
  'h',
]);

export function esArchivoDeTexto(archivo: string): boolean {
  return EXTENSIONES_TEXTO.has(archivo.slice(archivo.lastIndexOf('.') + 1).toLowerCase());
}
