// Portadas ilustradas de las materias: src/assets/portadas/<slug>.<ext>. Astro
// las optimiza a WebP en el build. Una materia sin archivo usa la portada
// tipográfica (color de la tapa y nombre), así que agregar materias no exige
// imagen.
import type { ImageMetadata } from 'astro';

const archivos = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/portadas/*.{jpg,jpeg,png,webp}',
  { eager: true },
);

/** Nombre del archivo sin carpeta ni extensión («../assets/portadas/x.jpg» → «x»). */
function slugDeRuta(ruta: string): string {
  return (ruta.split('/').pop() ?? '').replace(/\.[^.]+$/, '');
}

const PORTADAS = new Map<string, ImageMetadata>(
  Object.entries(archivos).map(([ruta, modulo]) => [slugDeRuta(ruta), modulo.default]),
);

/** Portada de una materia, o undefined si todavía no tiene imagen. */
export function portadaDe(slug: string): ImageMetadata | undefined {
  return PORTADAS.get(slug);
}

/** Slugs que tienen archivo de portada (para comprobar que ninguno sobra). */
export function slugsConPortada(): string[] {
  return [...PORTADAS.keys()].sort();
}
