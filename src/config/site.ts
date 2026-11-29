// Fuente única de la configuración pública del sitio. Aquí no hay secretos:
// todo lo que está en este archivo termina en el HTML publicado.

/** Slugs de las materias que se muestran en la portada y el menú. */
export type SlugMateria =
  'estructura-de-datos' | 'estadistica' | 'usabilidad' | 'modelos-de-procesos';

interface ConfiguracionSitio {
  readonly name: string;
  readonly lang: 'es';
  /** Origen donde se publica (sin barra final). */
  readonly origin: string;
  /** Ruta base del sitio dentro del origen (con barras inicial y final). */
  readonly base: string;
  readonly responsable: { readonly nombre: string; readonly ciudad: string };
  readonly license: string;
  /** Prefijo reservado para todo lo que el sitio guarda en el navegador. */
  readonly storagePrefix: 'cuaderno';
  readonly materiasVisibles: readonly SlugMateria[];
  // Opcionales: se muestran solo cuando el responsable aporte el dato real.
  readonly tagline?: string;
  readonly description?: string;
  readonly contacto?: string;
}

export const SITE: ConfiguracionSitio = {
  name: 'Cuaderno Vivo',
  lang: 'es',
  origin: 'https://dannnyusssssss.github.io',
  base: '/Cuaderno-Vivo/',
  responsable: { nombre: 'Danny Sivinta', ciudad: 'Quito' },
  license: 'Todos los derechos reservados. Titular: Danny Sivinta.',
  storagePrefix: 'cuaderno',
  materiasVisibles: ['estructura-de-datos', 'estadistica', 'usabilidad', 'modelos-de-procesos'],
};
