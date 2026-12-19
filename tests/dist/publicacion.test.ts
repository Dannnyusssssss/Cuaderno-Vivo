// Lo que el sitio construido necesita para publicarse: páginas legales, datos
// para buscadores y vista previa, y la página 404.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  decodificarEntidades,
  etiquetas,
  leerTexto,
  listarArchivos,
  type Etiqueta,
} from '../../scripts/lib/dist.ts';
import { CLAVES_GUARDADAS } from '../../src/config/claves-guardadas.ts';
import { FUENTES, HERRAMIENTAS } from '../../src/config/creditos.ts';
import { IMAGEN_COMPARTIR } from '../../src/config/imagen-compartir.ts';
import { SITE } from '../../src/config/site.ts';
import { URL_MENSAJES, vigencia } from '../../src/lib/legales.ts';
import { CLAVE_PRUEBA } from '../../src/lib/storage.ts';

const DIST = join(process.cwd(), 'dist');
const archivos = listarArchivos(DIST);
const paginas = archivos.filter((a) => a.endsWith('.html'));
const indexables = paginas.filter((p) => p !== '404.html');
const LEGALES = ['privacidad/index.html', 'terminos/index.html', 'creditos/index.html'] as const;

/** Formas de guardar o enviar datos que la página de Privacidad descarta. */
const ENVIOS_Y_ALMACENES =
  /document\.cookie|cookieStore|sessionStorage|indexedDB|sendBeacon|XMLHttpRequest|WebSocket|EventSource|\bfetch\s*(?:\?\.)?\s*\(|\.fetch\b/;

/** Contenido de los <meta> con ese name o property (todos, para ver repetidos). */
function metas(todas: readonly Etiqueta[], nombre: string): (string | undefined)[] {
  return todas
    .filter(
      (e) =>
        e.nombre === 'meta' &&
        (e.atributos.get('name') === nombre || e.atributos.get('property') === nombre),
    )
    .map((e) => e.atributos.get('content'));
}

const titulo = (html: string): string =>
  decodificarEntidades(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '');

/** Texto visible de una página, sin etiquetas y con los espacios juntos. */
const textoDe = (html: string): string =>
  decodificarEntidades(
    html
      .slice(html.indexOf('<main'), html.indexOf('</main>'))
      .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');

describe('páginas legales', () => {
  it('existen las tres', () => {
    for (const p of LEGALES) expect(paginas).toContain(p);
  });

  it.each(paginas)('%s las enlaza desde el pie', (p) => {
    const html = leerTexto(DIST, p);
    const pie = etiquetas(html.slice(html.indexOf('<footer class="pie"')));
    const destinos = pie.filter((e) => e.nombre === 'a').map((e) => e.atributos.get('href'));
    for (const legal of LEGALES) {
      expect(destinos).toContain(`${SITE.base}${legal.replace('index.html', '')}`);
    }
  });

  it('Privacidad y Términos dicen desde cuándo valen', () => {
    for (const p of ['privacidad/index.html', 'terminos/index.html']) {
      expect(textoDe(leerTexto(DIST, p)), p).toContain(vigencia());
    }
  });

  it('Privacidad lista exactamente las claves que se guardan', () => {
    const texto = textoDe(leerTexto(DIST, 'privacidad/index.html'));
    const claves = [...texto.matchAll(/cuaderno:v\d+:[a-z<>:-]+/g)].map((m) => m[0]);
    expect(claves).toEqual(CLAVES_GUARDADAS.map((c) => c.clave));
  });

  it('Privacidad explica la marca de prueba que cada página escribe y borra', () => {
    const texto = textoDe(leerTexto(DIST, 'privacidad/index.html'));
    expect(texto).toContain('Queda guardado solo esto, y solo si usas la función');
    expect(texto).toMatch(
      new RegExp(`cada página escribe una marca de prueba.*${CLAVE_PRUEBA}.*la borra al instante`),
    );
  });

  it('Privacidad nombra al responsable, a GitHub y su registro de la IP, y a la Superintendencia', () => {
    const texto = textoDe(leerTexto(DIST, 'privacidad/index.html'));
    for (const dato of [
      SITE.responsable.nombre,
      'GitHub registra tu dirección IP',
      'Ley Orgánica de Protección de Datos Personales',
      'Superintendencia de Protección de Datos Personales',
      'Borrar datos guardados en este navegador',
    ]) {
      expect(texto).toContain(dato);
    }
  });

  it.each(['privacidad/index.html', 'terminos/index.html'])(
    '%s: el contacto avisa que los mensajes son públicos',
    (p) => {
      const html = leerTexto(DIST, p);
      expect(etiquetas(html).some((e) => e.atributos.get('href') === URL_MENSAJES)).toBe(true);
      expect(textoDe(html)).toMatch(/mensajes son públicos.*no escribas datos personales/);
    },
  );

  it('Créditos nombra cada fuente con su aviso de derechos y cada herramienta con su licencia', () => {
    const texto = textoDe(leerTexto(DIST, 'creditos/index.html'));
    for (const f of FUENTES) {
      expect(texto).toContain(f.nombre);
      expect(texto).toContain(f.derechos);
    }
    for (const h of HERRAMIENTAS) expect(texto).toContain(h.paquete);
  });

  // La política dice que no hay cookies ni envíos: ningún script del sitio los usa.
  it('ningún script usa cookies, otros almacenes ni envía datos', () => {
    const scripts = archivos.filter((a) => /\.(js|html)$/.test(a));
    expect(scripts.some((a) => a.endsWith('.js'))).toBe(true);
    for (const a of scripts) expect(leerTexto(DIST, a), a).not.toMatch(ENVIOS_Y_ALMACENES);
  });

  it('esa búsqueda reconoce cada forma de guardar o enviar', () => {
    for (const codigo of [
      'document.cookie="a=1"',
      'sessionStorage.setItem("a","1")',
      'indexedDB.open("a")',
      'navigator.sendBeacon("/a")',
      'new XMLHttpRequest',
      'new WebSocket(u)',
      'new EventSource(u)',
      'fetch(u)',
      'await fetch (u,{method:"POST"})',
      'globalThis.fetch?.(u)',
      'const f=window.fetch;f(u)',
    ]) {
      expect(codigo).toMatch(ENVIOS_Y_ALMACENES);
    }
    for (const codigo of ['fetchpriority="high"', 'prefetch(u)', 'const fetched=1']) {
      expect(codigo).not.toMatch(ENVIOS_Y_ALMACENES);
    }
  });
});

describe.each(indexables)('metadatos de %s', (p) => {
  const html = leerTexto(DIST, p);
  const todas = etiquetas(html);
  const url = `${SITE.origin}${SITE.base}${p.replace(/index\.html$/, '')}`;
  const descripcion = metas(todas, 'description')[0] ?? '';

  it('una sola canónica, con la dirección publicada', () => {
    const canonicas = todas.filter(
      (e) => e.nombre === 'link' && e.atributos.get('rel') === 'canonical',
    );
    expect(canonicas.map((e) => e.atributos.get('href'))).toEqual([url]);
  });

  it('se puede indexar', () => {
    expect(metas(todas, 'robots')).toEqual([]);
  });

  it('vista previa completa y sin repetir', () => {
    const esperados: Readonly<Record<string, string>> = {
      'og:type': 'website',
      'og:site_name': SITE.name,
      'og:locale': 'es_EC',
      'og:description': descripcion,
      'og:url': url,
      'og:image': `${SITE.origin}${SITE.base}${IMAGEN_COMPARTIR.archivo}`,
      'og:image:type': IMAGEN_COMPARTIR.tipo,
      'og:image:width': String(IMAGEN_COMPARTIR.ancho),
      'og:image:height': String(IMAGEN_COMPARTIR.alto),
      'og:image:alt': IMAGEN_COMPARTIR.alternativo,
      'twitter:card': 'summary_large_image',
    };
    for (const [nombre, valor] of Object.entries(esperados)) {
      expect(metas(todas, nombre), nombre).toEqual([valor]);
    }
    const ogTitulo = metas(todas, 'og:title');
    expect(ogTitulo).toHaveLength(1);
    expect(ogTitulo[0]).not.toBe('');
    expect(titulo(html).startsWith(ogTitulo[0] ?? '?')).toBe(true);
  });

  it('descripción de largo razonable', () => {
    expect(metas(todas, 'description')).toHaveLength(1);
    expect(descripcion.length).toBeGreaterThanOrEqual(40);
    expect(descripcion.length).toBeLessThanOrEqual(200);
  });
});

describe('metadatos del sitio', () => {
  it('cada página tiene su título y su descripción', () => {
    const htmls = indexables.map((p) => leerTexto(DIST, p));
    const titulos = htmls.map(titulo);
    const descripciones = htmls.map((h) => metas(etiquetas(h), 'description')[0]);
    expect(new Set(titulos).size).toBe(indexables.length);
    expect(new Set(descripciones).size).toBe(indexables.length);
  });

  it('la imagen de vista previa es un JPEG con las medidas declaradas, liviano y sin EXIF', () => {
    const bytes = readFileSync(join(DIST, IMAGEN_COMPARTIR.archivo));
    expect(bytes.subarray(0, 3).toString('hex')).toBe('ffd8ff');
    expect(bytes.length).toBeLessThanOrEqual(300 * 1024);
    // Recorre los segmentos hasta el que trae las medidas (SOF0–SOF2).
    let i = 2;
    let medidas: [number, number] | undefined;
    while (medidas === undefined && i + 9 < bytes.length) {
      const marca = bytes.readUInt16BE(i);
      expect(marca, 'EXIF').not.toBe(0xffe1);
      if (marca >= 0xffc0 && marca <= 0xffc2) {
        medidas = [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
      }
      i += 2 + bytes.readUInt16BE(i + 2);
    }
    expect(medidas).toEqual([IMAGEN_COMPARTIR.ancho, IMAGEN_COMPARTIR.alto]);
  });
});

describe('página 404', () => {
  const todas = etiquetas(leerTexto(DIST, '404.html'));

  it('está en la raíz, fuera de los buscadores, sin canónica ni vista previa', () => {
    expect(metas(todas, 'robots')).toEqual(['noindex']);
    expect(todas.filter((e) => e.atributos.get('rel') === 'canonical')).toEqual([]);
    expect(metas(todas, 'og:url')).toEqual([]);
  });

  it('sus recursos y enlaces no dependen de la dirección en la que se sirve', () => {
    for (const e of todas) {
      for (const atributo of ['href', 'src']) {
        const valor = e.atributos.get(atributo);
        if (valor !== undefined) expect(valor).toMatch(/^(?:\/Cuaderno-Vivo\/|#|https:\/\/)/);
      }
    }
  });
});
