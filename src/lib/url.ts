// Enlaces internos con la base del sitio (/Cuaderno-Vivo/) y comprobación de
// enlaces externos. Una ruta mal formada detiene el build con un mensaje claro.

import { SITE } from '../config/site.ts';

const RUTA_INTERNA = /^[a-z0-9][a-z0-9._~/-]*$|^$/i;

/**
 * Une la base con una ruta interna relativa («materias/estructura-de-datos/»).
 * Rechaza esquemas, rutas absolutas, `//`, `..`, `\` y caracteres raros.
 */
export function unirRuta(base: string, ruta: string): string {
  const limpia = ruta.replace(/^\/+/, '');
  if (
    !RUTA_INTERNA.test(limpia) ||
    limpia.includes('..') ||
    limpia.includes('//') ||
    ruta.startsWith('//')
  ) {
    throw new Error(`Ruta interna inválida: «${ruta}»`);
  }
  const baseNormalizada = base.endsWith('/') ? base : `${base}/`;
  return `${baseNormalizada}${limpia}`;
}

/** Ruta interna con la base configurada en Astro. */
export function ruta(rutaInterna = ''): string {
  return unirRuta(import.meta.env.BASE_URL, rutaInterna);
}

/**
 * URL completa de una ruta que ya lleva la base, en el origen publicado. Solo
 * para datos que otros sitios leen (canónica, vista previa al compartir): los
 * enlaces y los recursos van siempre con `ruta`.
 */
export function urlAbsoluta(rutaConBase: string): string {
  const url = new URL(rutaConBase, SITE.origin);
  if (url.origin !== SITE.origin || !url.pathname.startsWith(SITE.base)) {
    throw new Error(`Ruta fuera del sitio: «${rutaConBase}»`);
  }
  return url.href;
}

/** Solo enlaces externos https con un host válido. */
export function esEnlaceExternoSeguro(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname !== '' && u.username === '' && u.password === '';
  } catch {
    return false;
  }
}
