// Integración del build (Hito 4 P3): precarga el módulo de la isla de modos y
// sus importaciones estáticas en cada página que lo usa.
//
// Por qué: el cuerpo de la unidad espera oculto a que la isla de modos aplique
// el modo guardado (<html data-modo-listo>). Sus dependencias (`storage`,
// `validation`) solo se piden cuando llega el chunk de la página, y con red
// lenta compiten con las fuentes: al entrar por un ancla, el LCP esperaba a esa
// cadena (≈ 3,5 s con Slow 4G y CPU 4×). Con `<link rel="modulepreload">` en la
// cabecera se piden desde el principio, en paralelo (≈ 2,2 s).
//
// Astro no emite `modulepreload` para los scripts de los componentes y sus
// nombres llevan hash: al terminar el build se leen las páginas de `dist/`, se
// localiza el chunk que marca `modoListo` entre sus <script type="module"> y se
// añaden, justo tras la meta de la CSP, las precargas de ese chunk y de todo lo
// que importa de forma estática. No cambia la CSP: `modulepreload` se rige por
// `script-src 'self'`. Solo nombres de la carpeta del build que cumplan la
// lista blanca; si algo no cuadra, el build se detiene.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

/** Nombre de un chunk del build: letras, números, «.», «_» y «-», terminado en .js. */
const NOMBRE_CHUNK = /^[A-Za-z0-9._-]+\.js$/;

/** Lo que identifica el chunk de la isla de modos (`raiz.dataset['modoListo']`). */
export const MARCA_MODOS = 'modoListo';

/** Lo que delata la isla de modos en el HTML: el selector de modo de la página de unidad. */
const SELECTOR_MODOS_HTML = 'data-modos-control';

/** Un href de precarga: ruta absoluta del sitio con letras, números, «.», «_», «-» y «/». */
const HREF_SEGURO = /^\/[A-Za-z0-9._/-]+\.js$/;

/** Meta de la CSP: las precargas van después, para quedar bajo su política. */
const META_CSP = /<meta http-equiv="content-security-policy"[^>]*>/;

/**
 * Dependencias estáticas de un chunk minificado (`import{a}from"./x.js"`,
 * `import"./x.js"`, `import*as m from"./x.js"`, `export{a}from"./x.js"`,
 * `export*from"./x.js"`), en orden y sin repetir. Las dinámicas
 * (`import("./x.js")`) no cuentan: se piden solo si se usan.
 */
export function importsEstaticos(codigo: string): string[] {
  const vistos = new Set<string>();
  const patron =
    /(?:\bimport(?![\w$])\s*(?:[^'"();]*?\bfrom\s*)?|\bexport(?![\w$])\s*[^'"();]*?\bfrom\s*)(["'])\.\/([^'"]+)\1/g;
  for (const m of codigo.matchAll(patron)) {
    const nombre = m[2] ?? '';
    if (!NOMBRE_CHUNK.test(nombre))
      throw new Error(`precarga-modos: import inesperado «${nombre}».`);
    vistos.add(nombre);
  }
  return [...vistos];
}

/** El chunk y todo lo que importa de forma estática, en orden de descubrimiento. */
export function cierreEstatico(entrada: string, leer: (nombre: string) => string): string[] {
  const orden: string[] = [];
  const pendientes = [entrada];
  while (pendientes.length > 0) {
    const nombre = pendientes.shift() ?? '';
    if (orden.includes(nombre)) continue;
    if (!NOMBRE_CHUNK.test(nombre)) throw new Error(`precarga-modos: chunk inválido «${nombre}».`);
    orden.push(nombre);
    pendientes.push(...importsEstaticos(leer(nombre)));
  }
  return orden;
}

/** Nombres de los <script type="module" src> de una página que viven en `prefijo`. */
export function modulosDePagina(html: string, prefijo: string): string[] {
  const nombres: string[] = [];
  for (const m of html.matchAll(/<script type="module" src="([^"]+)"/g)) {
    const src = m[1] ?? '';
    if (!src.startsWith(prefijo)) continue;
    const nombre = src.slice(prefijo.length);
    if (NOMBRE_CHUNK.test(nombre)) nombres.push(nombre);
  }
  return nombres;
}

/** Pone las precargas justo después de la meta de la CSP (una sola vez). */
export function insertarPrecargas(html: string, hrefs: readonly string[]): string {
  for (const h of hrefs)
    if (!HREF_SEGURO.test(h)) throw new Error(`precarga-modos: href inesperado «${h}».`);
  const meta = META_CSP.exec(html);
  if (meta === null) throw new Error('precarga-modos: la página no tiene la meta de la CSP.');
  const enlaces = hrefs
    .filter((h) => !html.includes(`<link rel="modulepreload" href="${h}">`))
    .map((h) => `<link rel="modulepreload" href="${h}">`)
    .join('');
  const fin = meta.index + meta[0].length;
  return html.slice(0, fin) + enlaces + html.slice(fin);
}

function paginasHtml(carpeta: string): string[] {
  return readdirSync(carpeta, { recursive: true, encoding: 'utf8' })
    .filter((r) => r.endsWith('.html'))
    .map((r) => join(carpeta, r));
}

export function precargaModos(): AstroIntegration {
  let base = '/';
  return {
    name: 'precarga-modos',
    hooks: {
      'astro:config:done': ({ config }) => {
        base = config.base.endsWith('/') ? config.base : `${config.base}/`;
      },
      'astro:build:done': ({ dir, logger }) => {
        const raiz = fileURLToPath(dir);
        const carpetaChunks = join(raiz, '_astro');
        const prefijo = `${base}_astro/`;
        const cache = new Map<string, string>();
        const leer = (nombre: string): string => {
          let codigo = cache.get(nombre);
          if (codigo === undefined) {
            codigo = readFileSync(join(carpetaChunks, nombre), 'utf8');
            cache.set(nombre, codigo);
          }
          return codigo;
        };
        let paginas = 0;
        for (const ruta of paginasHtml(raiz)) {
          const html = readFileSync(ruta, 'utf8');
          const entrada = modulosDePagina(html, prefijo).find((n) => leer(n).includes(MARCA_MODOS));
          if (entrada === undefined) {
            // Una página con el selector de modos y sin su módulo: algo cambió en el build.
            if (html.includes(SELECTOR_MODOS_HTML))
              throw new Error(`precarga-modos: ${ruta} tiene el selector de modos sin su módulo.`);
            continue;
          }
          const hrefs = cierreEstatico(entrada, leer).map((n) => prefijo + n);
          writeFileSync(ruta, insertarPrecargas(html, hrefs));
          paginas++;
        }
        logger.info(`modulepreload de la isla de modos en ${String(paginas)} página(s).`);
      },
    },
  };
}
